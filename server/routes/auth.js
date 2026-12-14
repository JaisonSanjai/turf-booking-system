import { Router } from 'express';
import bcrypt from 'bcryptjs';
import pool from '../config/db.js';
import { requireUser, signToken } from '../middleware/auth.js';

const router = Router();

router.post('/register', async (req, res, next) => {
  try {
    const fullName = String(req.body.full_name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const phone = String(req.body.phone || '').replace(/\s+/g, '').trim();
    const city = String(req.body.city || 'Tiruchirappalli').trim() || 'Tiruchirappalli';
    const password = String(req.body.password || '');

    if (fullName.length < 2 || fullName.length > 100) {
      return res.status(400).json({ ok: false, error: 'Full name must be 2 to 100 characters.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ ok: false, error: 'Please provide a valid email address.' });
    }
    if (!/^[0-9+\-]{10,15}$/.test(phone)) {
      return res.status(400).json({ ok: false, error: 'Please provide a valid 10-digit phone number.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ ok: false, error: 'Password must be at least 6 characters long.' });
    }

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ ok: false, error: 'An account with this email already exists.' });
    }

    const hash = await bcrypt.hash(password, 10);
    await pool.query(
      "INSERT INTO users (full_name, email, phone, password_hash, city, status) VALUES (?, ?, ?, ?, ?, 'active')",
      [fullName, email, phone, hash, city]
    );

    res.status(201).json({
      ok: true,
      message: 'Registration successful! Please sign in with your email and password.',
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).json({ ok: false, error: 'Email and password are required.' });
    }

    const [rows] = await pool.query(
      'SELECT id, full_name, email, phone, city, password_hash, status FROM users WHERE email = ? LIMIT 1',
      [email]
    );
    const user = rows[0];

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ ok: false, error: 'Invalid email or password.' });
    }
    if (user.status !== 'active') {
      return res.status(403).json({ ok: false, error: 'Your account has been suspended by the administrator.' });
    }

    const token = signToken({ id: user.id, role: 'user', email: user.email });
    res.json({
      ok: true,
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        phone: user.phone,
        city: user.city,
        status: user.status,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireUser, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const [[stats]] = await pool.query(
      `SELECT
        COUNT(*) AS total_bookings,
        COALESCE(SUM(CASE WHEN booking_status = 'Confirmed' THEN 1 ELSE 0 END), 0) AS confirmed_bookings,
        COALESCE(SUM(CASE WHEN booking_status = 'Pending' THEN 1 ELSE 0 END), 0) AS pending_bookings,
        COALESCE(SUM(CASE WHEN payment_status = 'Paid' THEN total_amount ELSE 0 END), 0) AS total_spent
       FROM bookings WHERE user_id = ?`,
      [userId]
    );

    const [recentBookings] = await pool.query(
      `SELECT b.*, t.turf_name, t.location, t.image_path, s.slot_label
       FROM bookings b
       INNER JOIN turfs t ON t.id = b.turf_id
       INNER JOIN turf_slots s ON s.id = b.slot_id
       WHERE b.user_id = ?
       ORDER BY b.created_at DESC
       LIMIT 6`,
      [userId]
    );

    res.json({ ok: true, user: req.user, stats, recentBookings });
  } catch (err) {
    next(err);
  }
});

router.put('/profile', requireUser, async (req, res, next) => {
  try {
    const fullName = String(req.body.full_name || '').trim();
    const phone = String(req.body.phone || '').replace(/\s+/g, '').trim();
    const city = String(req.body.city || '').trim();

    if (fullName.length < 2 || !/^[0-9+\-]{10,15}$/.test(phone) || !city) {
      return res.status(400).json({ ok: false, error: 'Please enter valid name, phone, and city.' });
    }

    await pool.query('UPDATE users SET full_name = ?, phone = ?, city = ? WHERE id = ?', [
      fullName,
      phone,
      city,
      req.user.id,
    ]);

    const [rows] = await pool.query(
      'SELECT id, full_name, email, phone, city, status, created_at FROM users WHERE id = ? LIMIT 1',
      [req.user.id]
    );
    res.json({ ok: true, message: 'Profile updated successfully.', user: rows[0] });
  } catch (err) {
    next(err);
  }
});

export default router;
