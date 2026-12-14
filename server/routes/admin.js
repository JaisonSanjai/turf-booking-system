import { Router } from 'express';
import bcrypt from 'bcryptjs';
import pool from '../config/db.js';
import { requireAdmin, signToken } from '../middleware/auth.js';
import { formatTime12h, generateDefaultSlotsForTurf, getNowIST } from '../utils/helpers.js';
import { uploadTurfImage } from '../utils/upload.js';

const router = Router();

router.post('/login', async (req, res, next) => {
  try {
    const identifier = String(req.body.identifier || '').trim();
    const password = String(req.body.password || '');

    if (!identifier || !password) {
      return res.status(400).json({ ok: false, error: 'Please enter admin username/email and password.' });
    }

    const [rows] = await pool.query(
      'SELECT id, full_name, username, email, password_hash, role FROM admins WHERE username = ? OR email = ? LIMIT 1',
      [identifier, identifier]
    );
    const admin = rows[0];
    if (!admin || !(await bcrypt.compare(password, admin.password_hash))) {
      return res.status(401).json({ ok: false, error: 'Invalid administrator credentials.' });
    }

    await pool.query('UPDATE admins SET last_login = NOW() WHERE id = ?', [admin.id]);
    const token = signToken({ id: admin.id, role: 'admin', username: admin.username });

    res.json({
      ok: true,
      token,
      admin: {
        id: admin.id,
        full_name: admin.full_name,
        username: admin.username,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/dashboard', requireAdmin, async (_req, res, next) => {
  try {
    const [[kpis]] = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM users) AS total_users,
        (SELECT COUNT(*) FROM turfs) AS total_turfs,
        (SELECT COUNT(*) FROM bookings) AS total_bookings,
        (SELECT COUNT(*) FROM bookings WHERE booking_date = CURDATE()) AS todays_bookings,
        (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE payment_status = 'Paid') AS total_revenue,
        (SELECT COUNT(*) FROM bookings WHERE booking_status = 'Pending') AS pending_bookings,
        (SELECT COUNT(*) FROM bookings WHERE booking_status = 'Confirmed') AS confirmed_bookings
    `);

    const [todaysList] = await pool.query(`
      SELECT b.*, t.turf_name, u.full_name AS user_name
      FROM bookings b
      INNER JOIN turfs t ON t.id = b.turf_id
      INNER JOIN users u ON u.id = b.user_id
      WHERE b.booking_date = CURDATE()
      ORDER BY b.start_time ASC
    `);

    const [recentBookings] = await pool.query(`
      SELECT b.*, t.turf_name
      FROM bookings b
      INNER JOIN turfs t ON t.id = b.turf_id
      ORDER BY b.created_at DESC
      LIMIT 8
    `);

    res.json({ ok: true, kpis, todaysList, recentBookings });
  } catch (err) {
    next(err);
  }
});

// ---------------- Turfs CRUD ----------------
router.get('/turfs', requireAdmin, async (_req, res, next) => {
  try {
    const [turfs] = await pool.query(`
      SELECT t.*,
             (SELECT COUNT(*) FROM turf_slots s WHERE s.turf_id = t.id AND s.is_active = 1) AS active_slots,
             (SELECT COUNT(*) FROM bookings b WHERE b.turf_id = t.id) AS total_bookings
      FROM turfs t
      ORDER BY t.id DESC
    `);
    res.json({ ok: true, turfs });
  } catch (err) {
    next(err);
  }
});

router.post('/turfs', requireAdmin, uploadTurfImage.single('turf_image'), async (req, res, next) => {
  try {
    const turfName = String(req.body.turf_name || '').trim();
    const sportType = String(req.body.sport_type || 'Football / Box Cricket').trim();
    const location = String(req.body.location || '').trim();
    const address = String(req.body.address || '').trim();
    const description = String(req.body.description || '').trim();
    const facilities = String(req.body.facilities || '').trim();
    const surfaceType = String(req.body.surface_type || 'FIFA Grade Artificial Grass').trim();
    const dimensions = String(req.body.dimensions || '100 ft x 60 ft').trim();
    const pricePerHour = Number(req.body.price_per_hour || 0);
    const openTime = `${String(req.body.open_time || '06:00').slice(0, 5)}:00`;
    const closeTime = `${String(req.body.close_time || '23:00').slice(0, 5)}:00`;
    const status = req.body.status === 'maintenance' ? 'maintenance' : 'available';

    if (!turfName || !location || pricePerHour <= 0) {
      return res.status(400).json({ ok: false, error: 'Turf name, location, and valid hourly price are required.' });
    }
    if (closeTime <= openTime) {
      return res.status(400).json({ ok: false, error: 'Closing time must be later than opening time.' });
    }

    const imagePath = req.file ? `assets/images/uploads/${req.file.filename}` : 'assets/images/turf-1.jpg';

    const [insRes] = await pool.query(
      `INSERT INTO turfs (
        turf_name, sport_type, location, address, description,
        facilities, surface_type, dimensions, price_per_hour,
        image_path, open_time, close_time, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        turfName,
        sportType,
        location,
        address,
        description,
        facilities,
        surfaceType,
        dimensions,
        pricePerHour,
        imagePath,
        openTime,
        closeTime,
        status,
      ]
    );

    const slotCount = await generateDefaultSlotsForTurf(pool, insRes.insertId, openTime, closeTime);
    res.status(201).json({
      ok: true,
      id: insRes.insertId,
      message: `Added new turf "${turfName}" with ${slotCount} hourly time slots.`,
    });
  } catch (err) {
    next(err);
  }
});

router.put('/turfs/:id', requireAdmin, uploadTurfImage.single('turf_image'), async (req, res, next) => {
  try {
    const turfId = Number(req.params.id);
    const [existingRows] = await pool.query('SELECT image_path FROM turfs WHERE id = ? LIMIT 1', [turfId]);
    if (existingRows.length === 0) {
      return res.status(404).json({ ok: false, error: 'Turf not found.' });
    }

    const turfName = String(req.body.turf_name || '').trim();
    const sportType = String(req.body.sport_type || 'Football / Box Cricket').trim();
    const location = String(req.body.location || '').trim();
    const address = String(req.body.address || '').trim();
    const description = String(req.body.description || '').trim();
    const facilities = String(req.body.facilities || '').trim();
    const surfaceType = String(req.body.surface_type || 'FIFA Grade Artificial Grass').trim();
    const dimensions = String(req.body.dimensions || '100 ft x 60 ft').trim();
    const pricePerHour = Number(req.body.price_per_hour || 0);
    const openTime = `${String(req.body.open_time || '06:00').slice(0, 5)}:00`;
    const closeTime = `${String(req.body.close_time || '23:00').slice(0, 5)}:00`;
    const status = req.body.status === 'maintenance' ? 'maintenance' : 'available';

    if (!turfName || !location || pricePerHour <= 0) {
      return res.status(400).json({ ok: false, error: 'Turf name, location, and valid hourly price are required.' });
    }
    if (closeTime <= openTime) {
      return res.status(400).json({ ok: false, error: 'Closing time must be later than opening time.' });
    }

    const imagePath = req.file ? `assets/images/uploads/${req.file.filename}` : existingRows[0].image_path;

    await pool.query(
      `UPDATE turfs
       SET turf_name = ?, sport_type = ?, location = ?, address = ?, description = ?,
           facilities = ?, surface_type = ?, dimensions = ?, price_per_hour = ?,
           image_path = ?, open_time = ?, close_time = ?, status = ?
       WHERE id = ?`,
      [
        turfName,
        sportType,
        location,
        address,
        description,
        facilities,
        surfaceType,
        dimensions,
        pricePerHour,
        imagePath,
        openTime,
        closeTime,
        status,
        turfId,
      ]
    );

    res.json({ ok: true, message: `Updated turf "${turfName}" successfully.` });
  } catch (err) {
    next(err);
  }
});

router.delete('/turfs/:id', requireAdmin, async (req, res, next) => {
  try {
    const turfId = Number(req.params.id);
    await pool.query('DELETE FROM turfs WHERE id = ?', [turfId]);
    res.json({ ok: true, message: 'Turf and its associated slots/bookings deleted.' });
  } catch (err) {
    next(err);
  }
});

// ---------------- Slots Management ----------------
router.get('/turfs/:id/slots', requireAdmin, async (req, res, next) => {
  try {
    const turfId = Number(req.params.id);
    const [slots] = await pool.query(
      `SELECT s.*,
              (SELECT COUNT(*) FROM bookings b WHERE b.slot_id = s.id AND b.booking_status IN ('Pending','Confirmed')) AS active_bookings
       FROM turf_slots s
       WHERE s.turf_id = ?
       ORDER BY s.start_time ASC`,
      [turfId]
    );
    res.json({ ok: true, slots });
  } catch (err) {
    next(err);
  }
});

router.post('/turfs/:id/slots', requireAdmin, async (req, res, next) => {
  try {
    const turfId = Number(req.params.id);
    const startTime = `${String(req.body.start_time || '').slice(0, 5)}:00`;
    const endTime = `${String(req.body.end_time || '').slice(0, 5)}:00`;
    if (startTime.length !== 8 || endTime.length !== 8 || endTime <= startTime) {
      return res.status(400).json({ ok: false, error: 'End time must be after start time.' });
    }
    const label = `${formatTime12h(startTime)} - ${formatTime12h(endTime)}`;
    const [resIns] = await pool.query(
      'INSERT IGNORE INTO turf_slots (turf_id, start_time, end_time, slot_label, is_active) VALUES (?, ?, ?, ?, 1)',
      [turfId, startTime, endTime, label]
    );
    if (resIns.affectedRows === 0) {
      return res.status(409).json({ ok: false, error: 'That time slot already exists for this turf.' });
    }
    res.status(201).json({ ok: true, message: `Added slot ${label}.` });
  } catch (err) {
    next(err);
  }
});

router.post('/turfs/:id/slots/generate', requireAdmin, async (req, res, next) => {
  try {
    const turfId = Number(req.params.id);
    const [rows] = await pool.query('SELECT open_time, close_time FROM turfs WHERE id = ? LIMIT 1', [turfId]);
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, error: 'Turf not found.' });
    }
    const count = await generateDefaultSlotsForTurf(pool, turfId, rows[0].open_time, rows[0].close_time);
    res.json({ ok: true, message: `Generated ${count} missing hourly slots.` });
  } catch (err) {
    next(err);
  }
});

router.patch('/slots/:id/toggle', requireAdmin, async (req, res, next) => {
  try {
    const slotId = Number(req.params.id);
    await pool.query('UPDATE turf_slots SET is_active = IF(is_active = 1, 0, 1) WHERE id = ?', [slotId]);
    res.json({ ok: true, message: 'Slot availability updated.' });
  } catch (err) {
    next(err);
  }
});

router.delete('/slots/:id', requireAdmin, async (req, res, next) => {
  try {
    const slotId = Number(req.params.id);
    const [[chk]] = await pool.query(
      "SELECT COUNT(*) AS cnt FROM bookings WHERE slot_id = ? AND booking_status IN ('Pending','Confirmed')",
      [slotId]
    );
    if (Number(chk.cnt) > 0) {
      return res.status(400).json({ ok: false, error: 'Cannot delete a slot that has active bookings. Disable it instead.' });
    }
    await pool.query('DELETE FROM turf_slots WHERE id = ?', [slotId]);
    res.json({ ok: true, message: 'Time slot deleted.' });
  } catch (err) {
    next(err);
  }
});

// ---------------- Bookings Management ----------------
router.get('/bookings', requireAdmin, async (req, res, next) => {
  try {
    const status = String(req.query.status || '').trim();
    const q = String(req.query.q || '').trim();
    const date = String(req.query.date || '').trim();

    let sql = `
      SELECT b.*, t.turf_name, u.full_name AS user_name,
             (SELECT p.payment_method FROM payments p WHERE p.booking_id = b.id ORDER BY p.id DESC LIMIT 1) AS payment_method
      FROM bookings b
      INNER JOIN turfs t ON t.id = b.turf_id
      INNER JOIN users u ON u.id = b.user_id
      WHERE 1=1
    `;
    const params = [];
    if (['Pending', 'Confirmed', 'Cancelled'].includes(status)) {
      sql += ' AND b.booking_status = ?';
      params.push(status);
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      sql += ' AND b.booking_date = ?';
      params.push(date);
    }
    if (q) {
      sql += ' AND (b.booking_code LIKE ? OR b.customer_name LIKE ? OR b.customer_phone LIKE ? OR t.turf_name LIKE ?)';
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }
    sql += ' ORDER BY b.created_at DESC';

    const [bookings] = await pool.query(sql, params);
    res.json({ ok: true, bookings });
  } catch (err) {
    next(err);
  }
});

router.patch('/bookings/:id/confirm', requireAdmin, async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const bookingId = Number(req.params.id);
    await conn.beginTransaction();
    const [rows] = await conn.query('SELECT id, booking_code, booking_status FROM bookings WHERE id = ? FOR UPDATE', [bookingId]);
    const b = rows[0];
    if (!b) {
      await conn.rollback();
      return res.status(404).json({ ok: false, error: 'Booking not found.' });
    }
    if (b.booking_status === 'Cancelled') {
      await conn.rollback();
      return res.status(400).json({ ok: false, error: 'Cancelled bookings cannot be re-confirmed.' });
    }
    await conn.query("UPDATE bookings SET booking_status = 'Confirmed', active_flag = 1 WHERE id = ?", [bookingId]);
    await conn.commit();
    res.json({ ok: true, message: `Booking ${b.booking_code} confirmed.` });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

router.patch('/bookings/:id/cancel', requireAdmin, async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const bookingId = Number(req.params.id);
    await conn.beginTransaction();
    const [rows] = await conn.query('SELECT id, booking_code, payment_status FROM bookings WHERE id = ? FOR UPDATE', [bookingId]);
    const b = rows[0];
    if (!b) {
      await conn.rollback();
      return res.status(404).json({ ok: false, error: 'Booking not found.' });
    }
    const newPay = b.payment_status === 'Paid' ? 'Refunded' : 'Failed';
    await conn.query("UPDATE bookings SET booking_status = 'Cancelled', payment_status = ?, active_flag = NULL WHERE id = ?", [
      newPay,
      bookingId,
    ]);
    await conn.query(
      "UPDATE payments SET payment_status = ?, remarks = CONCAT(COALESCE(remarks, ''), ' [Cancelled by admin]') WHERE booking_id = ?",
      [newPay, bookingId]
    );
    await conn.commit();
    res.json({ ok: true, message: `Booking ${b.booking_code} cancelled and time slot freed.` });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

// ---------------- Users Management ----------------
router.get('/users', requireAdmin, async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    let sql = `
      SELECT u.id, u.full_name, u.email, u.phone, u.city, u.status, u.created_at,
             COUNT(b.id) AS booking_count,
             COALESCE(SUM(CASE WHEN b.payment_status = 'Paid' THEN b.total_amount ELSE 0 END), 0) AS total_spent
      FROM users u
      LEFT JOIN bookings b ON b.user_id = u.id
      WHERE 1=1
    `;
    const params = [];
    if (q) {
      sql += ' AND (u.full_name LIKE ? OR u.email LIKE ? OR u.phone LIKE ? OR u.city LIKE ?)';
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }
    sql += ' GROUP BY u.id ORDER BY u.created_at DESC';
    const [users] = await pool.query(sql, params);
    res.json({ ok: true, users });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id/toggle', requireAdmin, async (req, res, next) => {
  try {
    const userId = Number(req.params.id);
    await pool.query("UPDATE users SET status = IF(status = 'active', 'blocked', 'active') WHERE id = ?", [userId]);
    res.json({ ok: true, message: 'Customer account status updated.' });
  } catch (err) {
    next(err);
  }
});

// ---------------- Payments Management ----------------
router.get('/payments', requireAdmin, async (req, res, next) => {
  try {
    const method = String(req.query.method || '').trim();
    const status = String(req.query.status || '').trim();

    let sql = `
      SELECT p.*, b.booking_code, b.booking_date, b.booking_status, t.turf_name, u.full_name AS customer_name
      FROM payments p
      INNER JOIN bookings b ON b.id = p.booking_id
      INNER JOIN turfs t ON t.id = b.turf_id
      INNER JOIN users u ON u.id = p.user_id
      WHERE 1=1
    `;
    const params = [];
    if (['UPI', 'Cash', 'Online Simulation'].includes(method)) {
      sql += ' AND p.payment_method = ?';
      params.push(method);
    }
    if (['Paid', 'Pending', 'Failed', 'Refunded'].includes(status)) {
      sql += ' AND p.payment_status = ?';
      params.push(status);
    }
    sql += ' ORDER BY p.created_at DESC';

    const [payments] = await pool.query(sql, params);
    const [[totals]] = await pool.query(`
      SELECT
        COALESCE(SUM(CASE WHEN payment_status = 'Paid' THEN amount ELSE 0 END), 0) AS paid_total,
        COALESCE(SUM(CASE WHEN payment_status = 'Pending' THEN amount ELSE 0 END), 0) AS pending_total,
        COALESCE(SUM(CASE WHEN payment_status = 'Refunded' THEN amount ELSE 0 END), 0) AS refunded_total
      FROM payments
    `);

    res.json({ ok: true, payments, totals });
  } catch (err) {
    next(err);
  }
});

router.patch('/payments/:id', requireAdmin, async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const paymentId = Number(req.params.id);
    const newStatus = String(req.body.payment_status || '');
    if (!['Paid', 'Pending', 'Failed', 'Refunded'].includes(newStatus)) {
      return res.status(400).json({ ok: false, error: 'Invalid payment status.' });
    }

    await conn.beginTransaction();
    const [rows] = await conn.query('SELECT id, booking_id FROM payments WHERE id = ? FOR UPDATE', [paymentId]);
    const pay = rows[0];
    if (!pay) {
      await conn.rollback();
      return res.status(404).json({ ok: false, error: 'Payment record not found.' });
    }

    const nowIST = getNowIST();
    const paidAt = newStatus === 'Paid' ? `${nowIST.date} ${nowIST.time}` : null;
    await conn.query('UPDATE payments SET payment_status = ?, paid_at = COALESCE(?, paid_at) WHERE id = ?', [
      newStatus,
      paidAt,
      paymentId,
    ]);

    if (newStatus === 'Paid') {
      await conn.query(
        "UPDATE bookings SET payment_status = 'Paid', booking_status = IF(booking_status = 'Pending', 'Confirmed', booking_status) WHERE id = ?",
        [pay.booking_id]
      );
    } else if (newStatus === 'Refunded') {
      await conn.query(
        "UPDATE bookings SET payment_status = 'Refunded', booking_status = 'Cancelled', active_flag = NULL WHERE id = ?",
        [pay.booking_id]
      );
    } else {
      await conn.query('UPDATE bookings SET payment_status = ? WHERE id = ?', [newStatus, pay.booking_id]);
    }

    await conn.commit();
    res.json({ ok: true, message: `Payment #${paymentId} marked as ${newStatus}.` });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

// ---------------- Reports & CSV ----------------
router.get('/reports', requireAdmin, async (req, res, next) => {
  try {
    const nowIST = getNowIST();
    const defaultFrom = `${nowIST.date.slice(0, 8)}01`;
    const plus30 = new Date(`${nowIST.date}T00:00:00`);
    plus30.setDate(plus30.getDate() + 30);
    const defaultTo = plus30.toISOString().slice(0, 10);

    let fromDate = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.from || '')) ? String(req.query.from) : defaultFrom;
    let toDate = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.to || '')) ? String(req.query.to) : defaultTo;
    if (fromDate > toDate) [fromDate, toDate] = [toDate, fromDate];

    const turfId = Number(req.query.turf_id || 0);
    const status = String(req.query.status || '').trim();

    let sql = `
      SELECT b.booking_code, b.booking_date, b.start_time, b.end_time, b.duration_hours,
             b.customer_name, b.customer_phone, b.total_amount, b.booking_status, b.payment_status,
             t.turf_name,
             (SELECT p.payment_method FROM payments p WHERE p.booking_id = b.id ORDER BY p.id DESC LIMIT 1) AS payment_method,
             (SELECT p.transaction_ref FROM payments p WHERE p.booking_id = b.id ORDER BY p.id DESC LIMIT 1) AS transaction_ref
      FROM bookings b
      INNER JOIN turfs t ON t.id = b.turf_id
      WHERE b.booking_date BETWEEN ? AND ?
    `;
    const params = [fromDate, toDate];
    if (turfId > 0) {
      sql += ' AND b.turf_id = ?';
      params.push(turfId);
    }
    if (['Pending', 'Confirmed', 'Cancelled'].includes(status)) {
      sql += ' AND b.booking_status = ?';
      params.push(status);
    }
    sql += ' ORDER BY b.booking_date DESC, b.start_time ASC';

    const [rows] = await pool.query(sql, params);

    if (req.query.export === 'csv') {
      const headers = [
        'Booking Code', 'Turf Name', 'Date', 'Start Time', 'End Time', 'Hours',
        'Customer Name', 'Phone', 'Amount', 'Booking Status', 'Payment Status', 'Method', 'Transaction Ref'
      ];
      const csvEscape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const lines = [headers.map(csvEscape).join(',')];
      for (const r of rows) {
        lines.push(
          [
            r.booking_code, r.turf_name, r.booking_date, r.start_time, r.end_time, r.duration_hours,
            r.customer_name, r.customer_phone, r.total_amount, r.booking_status, r.payment_status,
            r.payment_method || '-', r.transaction_ref || '-',
          ].map(csvEscape).join(',')
        );
      }
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="turf-bookings-report-${nowIST.date}.csv"`);
      return res.send(lines.join('\r\n'));
    }

    const summary = { total: rows.length, confirmed: 0, pending: 0, cancelled: 0, revenue: 0 };
    const byTurfMap = {};
    for (const r of rows) {
      if (r.booking_status === 'Confirmed') summary.confirmed++;
      else if (r.booking_status === 'Pending') summary.pending++;
      else summary.cancelled++;

      if (r.payment_status === 'Paid') summary.revenue += Number(r.total_amount);

      if (!byTurfMap[r.turf_name]) {
        byTurfMap[r.turf_name] = { turf_name: r.turf_name, count: 0, hours: 0, revenue: 0 };
      }
      byTurfMap[r.turf_name].count++;
      if (r.booking_status !== 'Cancelled') byTurfMap[r.turf_name].hours += Number(r.duration_hours);
      if (r.payment_status === 'Paid') byTurfMap[r.turf_name].revenue += Number(r.total_amount);
    }

    res.json({
      ok: true,
      from: fromDate,
      to: toDate,
      summary,
      byTurf: Object.values(byTurfMap),
      rows,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
