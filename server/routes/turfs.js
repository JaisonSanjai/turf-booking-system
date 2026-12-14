import { Router } from 'express';
import pool from '../config/db.js';
import { getNowIST, getRealTimeSlots } from '../utils/helpers.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const location = String(req.query.location || '').trim();
    const maxPrice = Number(req.query.max_price || 0);
    const includeAll = req.query.all === '1';

    let sql = 'SELECT * FROM turfs WHERE 1=1';
    const params = [];

    if (!includeAll) {
      sql += " AND status = 'available'";
    }
    if (q) {
      sql += ' AND (turf_name LIKE ? OR location LIKE ? OR sport_type LIKE ? OR facilities LIKE ?)';
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }
    if (location) {
      sql += ' AND location = ?';
      params.push(location);
    }
    if (maxPrice > 0) {
      sql += ' AND price_per_hour <= ?';
      params.push(maxPrice);
    }
    sql += ' ORDER BY status ASC, id ASC';

    const [turfs] = await pool.query(sql, params);
    const [locRows] = await pool.query('SELECT DISTINCT location FROM turfs ORDER BY location ASC');
    const [[siteStats]] = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM turfs WHERE status = 'available') AS total_turfs,
        (SELECT COUNT(*) FROM turf_slots WHERE is_active = 1) AS total_slots,
        (SELECT COUNT(*) FROM bookings WHERE booking_status = 'Confirmed') AS confirmed_bookings,
        (SELECT COUNT(*) FROM users WHERE status = 'active') AS total_players
    `);

    res.json({
      ok: true,
      turfs,
      locations: locRows.map((r) => r.location),
      stats: siteStats,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const turfId = Number(req.params.id);
    const [rows] = await pool.query('SELECT * FROM turfs WHERE id = ? LIMIT 1', [turfId]);
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, error: 'Turf not found.' });
    }
    res.json({ ok: true, turf: rows[0] });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/slots', async (req, res, next) => {
  try {
    const turfId = Number(req.params.id);
    const nowIST = getNowIST();
    const date = String(req.query.date || nowIST.date).trim();
    const duration = Math.max(1, Math.min(4, Number(req.query.duration || 1)));

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ ok: false, error: 'Invalid date format (expected YYYY-MM-DD).' });
    }
    if (date < nowIST.date) {
      return res.json({
        ok: true,
        past_date: true,
        maintenance: false,
        turf: null,
        slots: [],
        message: 'Past dates cannot be booked. Please select today or an upcoming date.',
      });
    }

    const data = await getRealTimeSlots(pool, turfId, date, duration);
    if (!data.turf) {
      return res.status(404).json({ ok: false, error: 'Selected turf was not found.' });
    }

    const pricePerHour = Number(data.turf.price_per_hour);
    res.json({
      ok: true,
      past_date: false,
      maintenance: data.maintenance,
      turf: {
        id: Number(data.turf.id),
        turf_name: data.turf.turf_name,
        price_per_hour: pricePerHour,
        status: data.turf.status,
      },
      date,
      duration,
      total_amount: pricePerHour * duration,
      slots: data.slots,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
