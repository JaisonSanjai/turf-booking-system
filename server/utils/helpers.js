import crypto from 'crypto';

/**
 * Returns current date (YYYY-MM-DD) and time (HH:MM:SS) in Asia/Kolkata (+05:30).
 */
export function getNowIST() {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts = Object.fromEntries(fmt.formatToParts(now).map((p) => [p.type, p.value]));
  const hour = parts.hour === '24' ? '00' : parts.hour;
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${hour}:${parts.minute}:${parts.second}`,
  };
}

export function timeToSeconds(timeStr) {
  const [h = 0, m = 0, s = 0] = String(timeStr).split(':').map(Number);
  return h * 3600 + m * 60 + s;
}

export function secondsToTime(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

export function formatTime12h(timeStr) {
  const [hRaw = 0, mRaw = 0] = String(timeStr).split(':').map(Number);
  const period = hRaw >= 12 ? 'PM' : 'AM';
  const h12 = hRaw % 12 === 0 ? 12 : hRaw % 12;
  return `${String(h12).padStart(2, '0')}:${String(mRaw).padStart(2, '0')} ${period}`;
}

export async function generateBookingCode(conn) {
  const { date } = getNowIST();
  const yymmdd = date.replace(/-/g, '').slice(2);
  while (true) {
    const rand = crypto.randomInt(1000, 9999);
    const code = `TBS-${yymmdd}-${rand}`;
    const [rows] = await conn.query('SELECT id FROM bookings WHERE booking_code = ? LIMIT 1', [code]);
    if (rows.length === 0) return code;
  }
}

export async function generateTransactionRef(conn, method) {
  const prefix = method === 'UPI' ? 'TXN-UPI-' : method === 'Cash' ? 'CASH-REF-' : 'TXN-ONL-';
  const { date } = getNowIST();
  const yyyymmdd = date.replace(/-/g, '');
  while (true) {
    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    const ref = `${prefix}${yyyymmdd}-${suffix}`;
    const [rows] = await conn.query('SELECT id FROM payments WHERE transaction_ref = ? LIMIT 1', [ref]);
    if (rows.length === 0) return ref;
  }
}

export async function generateDefaultSlotsForTurf(conn, turfId, openTime = '06:00:00', closeTime = '23:00:00') {
  const startSec = timeToSeconds(openTime);
  const endSec = timeToSeconds(closeTime);
  if (endSec <= startSec) return 0;

  let inserted = 0;
  for (let cur = startSec; cur + 3600 <= endSec; cur += 3600) {
    const sTime = secondsToTime(cur);
    const eTime = secondsToTime(cur + 3600);
    const label = `${formatTime12h(sTime)} - ${formatTime12h(eTime)}`;
    const [result] = await conn.query(
      'INSERT IGNORE INTO turf_slots (turf_id, start_time, end_time, slot_label, is_active) VALUES (?, ?, ?, ?, 1)',
      [turfId, sTime, eTime, label]
    );
    if (result.affectedRows > 0) inserted++;
  }
  return inserted;
}

/**
 * Computes real-time slot availability for a turf, date, and duration in hours.
 */
export async function getRealTimeSlots(conn, turfId, bookingDate, durationHours = 1) {
  const duration = Math.max(1, Math.min(4, Number(durationHours) || 1));

  const [turfRows] = await conn.query(
    'SELECT id, turf_name, price_per_hour, open_time, close_time, status FROM turfs WHERE id = ? LIMIT 1',
    [turfId]
  );
  const turf = turfRows[0] || null;
  if (!turf) {
    return { turf: null, slots: [], maintenance: false };
  }
  if (turf.status !== 'available') {
    return { turf, slots: [], maintenance: true };
  }

  const [rawSlots] = await conn.query(
    'SELECT id, start_time, end_time, slot_label, is_active FROM turf_slots WHERE turf_id = ? ORDER BY start_time ASC',
    [turfId]
  );

  const [activeBookings] = await conn.query(
    "SELECT start_time, end_time, booking_status FROM bookings WHERE turf_id = ? AND booking_date = ? AND booking_status IN ('Pending', 'Confirmed')",
    [turfId, bookingDate]
  );

  const nowIST = getNowIST();
  const isToday = bookingDate === nowIST.date;
  const isPastDate = bookingDate < nowIST.date;

  const hourlyMap = new Map();
  for (const s of rawSlots) {
    const isBooked = activeBookings.some((b) => b.start_time < s.end_time && b.end_time > s.start_time);
    const isPast = isPastDate || (isToday && s.start_time <= nowIST.time);
    hourlyMap.set(s.start_time, {
      is_active: Number(s.is_active) === 1,
      is_booked: isBooked,
      is_past: isPast,
    });
  }

  const slots = rawSlots.map((s) => {
    const baseState = hourlyMap.get(s.start_time);
    let availability = 'available';
    let reason = 'Available for booking';

    if (!baseState.is_active) {
      availability = 'disabled';
      reason = 'Disabled by admin';
    } else if (baseState.is_booked) {
      availability = 'booked';
      reason = 'Already booked';
    } else if (baseState.is_past) {
      availability = 'past';
      reason = 'Time slot passed';
    } else if (duration > 1) {
      const startSec = timeToSeconds(s.start_time);
      let fits = true;
      for (let h = 0; h < duration; h++) {
        const stepSec = startSec + h * 3600;
        if (stepSec >= 86400) {
          fits = false;
          break;
        }
        const stepState = hourlyMap.get(secondsToTime(stepSec));
        if (!stepState || !stepState.is_active || stepState.is_booked || stepState.is_past) {
          fits = false;
          break;
        }
      }
      if (!fits) {
        availability = 'insufficient';
        reason = `Not enough consecutive free hours for ${duration} hr`;
      }
    }

    const effEndSec = timeToSeconds(s.start_time) + duration * 3600;
    const effEndTime = effEndSec <= 86400 ? secondsToTime(effEndSec) : '24:00:00';
    const rangeLabel = `${formatTime12h(s.start_time)} - ${formatTime12h(effEndTime)}`;

    return {
      id: Number(s.id),
      start_time: s.start_time,
      end_time: s.end_time,
      slot_label: s.slot_label,
      range_label: rangeLabel,
      effective_end_time: effEndTime,
      availability,
      is_bookable: availability === 'available',
      reason,
    };
  });

  return { turf, slots, maintenance: false };
}
