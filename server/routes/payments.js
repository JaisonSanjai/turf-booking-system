import { Router } from 'express';
import pool from '../config/db.js';
import { requireUser } from '../middleware/auth.js';
import { generateTransactionRef, getNowIST } from '../utils/helpers.js';

const router = Router();

router.post('/checkout', requireUser, async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const bookingId = Number(req.body.booking_id || 0);
    const method = String(req.body.payment_method || '').trim();
    const upiId = method === 'UPI' ? String(req.body.upi_id || '').trim() : null;
    const simOutcome = String(req.body.sim_outcome || 'success');
    const cardHolder = String(req.body.card_holder || '').trim();
    const cardLast4 = String(req.body.card_last4 || '').replace(/\D/g, '');

    if (!['UPI', 'Cash', 'Online Simulation'].includes(method)) {
      return res.status(400).json({ ok: false, error: 'Please select a valid payment method.' });
    }
    if (method === 'UPI' && !/^[a-zA-Z0-9.\-_]{2,}@[a-zA-Z0-9]{2,}$/.test(upiId || '')) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid UPI ID (e.g. player@oksbi).' });
    }
    if (method === 'Online Simulation') {
      if (cardHolder.length < 2) {
        return res.status(400).json({ ok: false, error: 'Please enter cardholder name for simulation.' });
      }
      if (cardLast4.length !== 4) {
        return res.status(400).json({ ok: false, error: 'Please enter any 4 simulated card digits (e.g. 4242).' });
      }
    }

    await conn.beginTransaction();

    const [rows] = await conn.query(
      'SELECT id, booking_code, total_amount, booking_status, payment_status FROM bookings WHERE id = ? AND user_id = ? FOR UPDATE',
      [bookingId, req.user.id]
    );
    const booking = rows[0];
    if (!booking) {
      await conn.rollback();
      return res.status(404).json({ ok: false, error: 'Booking not found.' });
    }
    if (booking.booking_status === 'Cancelled') {
      await conn.rollback();
      return res.status(400).json({ ok: false, error: 'This booking has been cancelled.' });
    }
    if (booking.payment_status === 'Paid') {
      await conn.commit();
      return res.json({ ok: true, already_paid: true, booking_id: bookingId });
    }

    const amount = Number(booking.total_amount);
    const txnRef = await generateTransactionRef(conn, method);
    const nowIST = getNowIST();

    let payStatus = 'Paid';
    let bookingStatus = 'Confirmed';
    let paidAt = `${nowIST.date} ${nowIST.time}`;
    let remarks = `Simulated ${method} payment completed successfully.`;

    if (method === 'Cash') {
      payStatus = 'Pending';
      bookingStatus = 'Pending';
      paidAt = null;
      remarks = 'Cash payment selected — pay at turf reception before kickoff.';
    } else if (simOutcome === 'failed') {
      payStatus = 'Failed';
      bookingStatus = 'Pending';
      paidAt = null;
      remarks = `Simulated ${method} payment declined for academic test.`;
    }

    await conn.query(
      `INSERT INTO payments (booking_id, user_id, amount, payment_method, upi_id, transaction_ref, payment_status, paid_at, remarks)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [bookingId, req.user.id, amount, method, upiId, txnRef, payStatus, paidAt, remarks]
    );

    await conn.query(
      'UPDATE bookings SET booking_status = ?, payment_status = ? WHERE id = ?',
      [bookingStatus, payStatus, bookingId]
    );

    await conn.commit();

    if (payStatus === 'Failed') {
      return res.status(402).json({
        ok: false,
        payment_status: 'Failed',
        transaction_ref: txnRef,
        error: `Simulated payment failed (Ref: ${txnRef}). You may retry with another method.`,
      });
    }

    res.json({
      ok: true,
      booking_id: bookingId,
      transaction_ref: txnRef,
      payment_status: payStatus,
      booking_status: bookingStatus,
      message:
        method === 'Cash'
          ? `Cash at Venue recorded (Ref: ${txnRef}). Present your receipt at the turf desk.`
          : `Payment successful (Ref: ${txnRef})! Your turf slot is confirmed.`,
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

export default router;
