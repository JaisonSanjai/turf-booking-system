import jwt from 'jsonwebtoken';
import pool from '../config/db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'turf_booking_system_academic_secret_2026';

export function signToken(payload, expiresIn = '1d') {
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
}

function extractBearer(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  if (req.query && typeof req.query.token === 'string') {
    return req.query.token.trim();
  }
  return '';
}

export async function requireUser(req, res, next) {
  try {
    const token = extractBearer(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'Please log in to continue.' });
    }
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role !== 'user' || !decoded.id) {
      return res.status(403).json({ ok: false, error: 'Player account access required.' });
    }

    const [rows] = await pool.query(
      'SELECT id, full_name, email, phone, city, status, created_at FROM users WHERE id = ? LIMIT 1',
      [decoded.id]
    );
    const user = rows[0];
    if (!user) {
      return res.status(401).json({ ok: false, error: 'Account not found.' });
    }
    if (user.status !== 'active') {
      return res.status(403).json({ ok: false, error: 'Your account has been suspended by the administrator.' });
    }

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ ok: false, error: 'Invalid or expired login session. Please log in again.' });
  }
}

export async function requireAdmin(req, res, next) {
  try {
    const token = extractBearer(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'Administrator login required.' });
    }
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role !== 'admin' || !decoded.id) {
      return res.status(403).json({ ok: false, error: 'Administrator privileges required.' });
    }

    const [rows] = await pool.query(
      'SELECT id, full_name, username, email, role, last_login, created_at FROM admins WHERE id = ? LIMIT 1',
      [decoded.id]
    );
    const admin = rows[0];
    if (!admin) {
      return res.status(401).json({ ok: false, error: 'Admin account not found.' });
    }

    req.admin = admin;
    next();
  } catch {
    return res.status(401).json({ ok: false, error: 'Admin session expired. Please sign in again.' });
  }
}

export async function requireUserOrAdmin(req, res, next) {
  const token = extractBearer(req);
  if (!token) {
    return res.status(401).json({ ok: false, error: 'Authentication required.' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role === 'admin') {
      return requireAdmin(req, res, next);
    }
    return requireUser(req, res, next);
  } catch {
    return res.status(401).json({ ok: false, error: 'Invalid or expired session.' });
  }
}
