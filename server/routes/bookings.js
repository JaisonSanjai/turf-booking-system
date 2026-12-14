import { Router } from 'express';
import pool from '../config/db.js';
import { requireUser, requireUserOrAdmin } from '../middleware/auth.js';
import {
  formatTime12h,
  generateBookingCode,
  getNowIST,
  secondsToTime,
  timeToSeconds,
} from '../utils/helpers.js';

const router = Router();

router.post('/', requireUser, async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const turfId = Number(req.body.turf_id || 0);
    const bookingDate = String(req.body.booking_date || '').trim();
    const slotId = Number(req.body.slot_id || 0);
    const duration = Math.max(1, Math.min(4, Number(req.body.duration_hours || 1)));
    const customerName = String(req.body.customer_name || req.user.full_name).trim();
    const customerPhone = String(req.body.customer_phone || req.user.phone).replace(/\s+/g, '').trim();
    const customerEmail = String(req.body.customer_email || req.user.email).trim().toLowerCase();
    const teamName = String(req.body.team_name || '').trim() || null;
    const notes = String(req.body.notes || '').trim() || null;

    const nowIST = getNowIST();
    const maxDateObj = new Date(`${nowIST.date}T00:00:00`);
    maxDateObj.setDate(maxDateObj.getDate() + 60);
    const maxDate = maxDateObj.toISOString().slice(0, 10);

    if (turfId <= 0) {
      return res.status(400).json({ ok: false, error: 'Please select an available turf.' });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(bookingDate) || bookingDate < nowIST.date) {
      return res.status(400).json({ ok: false, error: 'Please choose today or a valid upcoming date.' });
    }
    if (bookingDate > maxDate) {
      return res.status(400).json({ ok: false, error: 'Bookings can be made up to 60 days in advance.' });
    }
    if (slotId <= 0) {
      return res.status(400).json({ ok: false, error: 'Please select an available time slot.' });
    }
    if (customerName.length < 2) {
      return res.status(400).json({ ok: false, error: 'Customer name must be at least 2 characters.' });
    }
    if (!/^[0-9+\-]{10,15}$/.test(customerPhone)) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid 10-digit customer phone number.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid customer email address.' });
    }

    await conn.beginTransaction();

    // Lock turf row to prevent concurrent modifications and race conditions
    const [turfRows] = await conn.query(
      'SELECT id, turf_name, price_per_hour, status FROM turfs WHERE id = ? FOR UPDATE',
      [turfId]
    );
    const turf = turfRows[0];
    if (!turf || turf.status !== 'available') {
      await conn.rollback();
      return res.status(400).json({ ok: false, error: 'Selected turf is currently unavailable or under maintenance.' });
    }

    // Lock base slot
    const [slotRows] = await conn.query(
      'SELECT id, start_time, end_time, is_active FROM turf_slots WHERE id = ? AND turf_id = ? FOR UPDATE',
      [slotId, turfId]
    );
    const slot = slotRows[0];
    if (!slot || Number(slot.is_active) !== 1) {
      await conn.rollback();
      return res.status(400).json({ ok: false, error: 'Selected time slot is inactive or does not belong to this turf.' });
    }

    if (bookingDate === nowIST.date && slot.start_time <= nowIST.time) {
      await conn.rollback();
      return res.status(400).json({ ok: false, error: 'That time slot has already passed for today.' });
    }

    const startSec = timeToSeconds(slot.start_time);
    const endSec = startSec + duration * 3600;
    if (endSec > 86400) {
      await conn.rollback();
      return res.status(400).json({ ok: false, error: 'Booking duration exceeds daily operating hours.' });
    }
    const endTime = secondsToTime(endSec);

    if (duration > 1) {
      for (let h = 0; h < duration; h++) {
        const stepTime = secondsToTime(startSec + h * 3600);
        const [stepRows] = await conn.query(
          'SELECT id FROM turf_slots WHERE turf_id = ? AND start_time = ? AND is_active = 1 LIMIT 1',
          [turfId, stepTime]
        );
        if (stepRows.length === 0) {
          await conn.rollback();
          return res.status(400).json({
            ok: false,
            error: `Not enough consecutive open slots for a ${duration}-hour booking starting at ${formatTime12h(slot.start_time)}.`,
          });
        }
      }
    }

    // Lock & detect overlapping active bookings
    const [overlaps] = await conn.query(
      `SELECT id, booking_code FROM bookings
       WHERE turf_id = ? AND booking_date = ?
         AND booking_status IN ('Pending', 'Confirmed')
         AND start_time < ? AND end_time > ?
       FOR UPDATE`,
      [turfId, bookingDate, endTime, slot.start_time]
    );
    if (overlaps.length > 0) {
      await conn.rollback();
      return res.status(409).json({
        ok: false,
        error: `Double-booking blocked: Time slot already reserved (${overlaps[0].booking_code}). Please choose another slot.`,
      });
    }

    const pricePerHour = Number(turf.price_per_hour);
    const totalAmount = pricePerHour * duration;
    const bookingCode = await generateBookingCode(conn);

    const [insRes] = await conn.query(
      `INSERT INTO bookings (
        booking_code, user_id, turf_id, slot_id, booking_date,
        start_time, end_time, duration_hours, customer_name,
        customer_phone, customer_email, team_name, notes,
        price_per_hour, total_amount, booking_status, payment_status, active_flag
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', 'Pending', 1)`,
      [
        bookingCode,
        req.user.id,
        turfId,
        slotId,
        bookingDate,
        slot.start_time,
        endTime,
        duration,
        customerName,
        customerPhone,
        customerEmail,
        teamName,
        notes,
        pricePerHour,
        totalAmount,
      ]
    );

    await conn.commit();
    res.status(201).json({
      ok: true,
      booking_id: insRes.insertId,
      booking_code: bookingCode,
      total_amount: totalAmount,
      message: `Slot reserved (${bookingCode})! Complete your payment to confirm.`,
    });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ ok: false, error: 'This slot was just booked by another player.' });
    }
    next(err);
  } finally {
    conn.release();
  }
});

router.get('/my', requireUser, async (req, res, next) => {
  try {
    const status = String(req.query.status || '').trim();
    let sql = `
      SELECT b.*, t.turf_name, t.location, t.image_path,
             (SELECT p.payment_method FROM payments p WHERE p.booking_id = b.id ORDER BY p.id DESC LIMIT 1) AS payment_method,
             (SELECT p.transaction_ref FROM payments p WHERE p.booking_id = b.id ORDER BY p.id DESC LIMIT 1) AS transaction_ref
      FROM bookings b
      INNER JOIN turfs t ON t.id = b.turf_id
      WHERE b.user_id = ?
    `;
    const params = [req.user.id];

    if (['Pending', 'Confirmed', 'Cancelled'].includes(status)) {
      sql += ' AND b.booking_status = ?';
      params.push(status);
    }
    sql += ' ORDER BY b.created_at DESC';

    const [bookings] = await pool.query(sql, params);
    res.json({ ok: true, bookings });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', requireUserOrAdmin, async (req, res, next) => {
  try {
    const bookingId = Number(req.params.id);
    const isAdmin = Boolean(req.admin);

    const sql = `
      SELECT b.*, t.turf_name, t.location, t.address, t.sport_type, t.image_path, s.slot_label
      FROM bookings b
      INNER JOIN turfs t ON t.id = b.turf_id
      INNER JOIN turf_slots s ON s.id = b.slot_id
      WHERE b.id = ? ${isAdmin ? '' : 'AND b.user_id = ?'}
      LIMIT 1
    `;
    const params = isAdmin ? [bookingId] : [bookingId, req.user.id];
    const [rows] = await pool.query(sql, params);
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, error: 'Booking record not found.' });
    }

    const [payRows] = await pool.query(
      'SELECT * FROM payments WHERE booking_id = ? ORDER BY id DESC LIMIT 1',
      [bookingId]
    );

    res.json({ ok: true, booking: rows[0], payment: payRows[0] || null });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/cancel', requireUser, async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const bookingId = Number(req.params.id);
    await conn.beginTransaction();

    const [rows] = await conn.query(
      'SELECT id, booking_code, booking_status, payment_status FROM bookings WHERE id = ? AND user_id = ? FOR UPDATE',
      [bookingId, req.user.id]
    );
    const booking = rows[0];
    if (!booking) {
      await conn.rollback();
      return res.status(404).json({ ok: false, error: 'Booking not found.' });
    }
    if (booking.booking_status === 'Cancelled') {
      await conn.rollback();
      return res.status(400).json({ ok: false, error: 'Booking is already cancelled.' });
    }

    const newPayStatus = booking.payment_status === 'Paid' ? 'Refunded' : 'Failed';
    await conn.query(
      "UPDATE bookings SET booking_status = 'Cancelled', payment_status = ?, active_flag = NULL WHERE id = ?",
      [newPayStatus, bookingId]
    );
    await conn.query(
      "UPDATE payments SET payment_status = ?, remarks = CONCAT(COALESCE(remarks, ''), ' [Cancelled by user]') WHERE booking_id = ?",
      [newPayStatus, bookingId]
    );

    await conn.commit();
    res.json({
      ok: true,
      message: `Booking ${booking.booking_code} cancelled. The time slot is now open for other players.`,
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

export default router;
