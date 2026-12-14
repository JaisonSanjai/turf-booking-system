import { getNowIST, formatTime12h, secondsToTime, timeToSeconds } from '../utils/helpers.js';

function createInitialStore() {
  const { date: today } = getNowIST();
  const dtNow = `${today} 09:00:00`;
  const tomorrow = new Date(`${today}T00:00:00`);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().slice(0, 10);

  const twoDaysAgo = new Date(`${today}T00:00:00`);
  twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
  const twoDaysAgoStr = twoDaysAgo.toISOString().slice(0, 10);

  const admins = [
    {
      id: 1,
      full_name: 'System Administrator',
      username: 'admin',
      email: 'admin@turfbooking.com',
      password_hash: '$2y$10$5qPLg73aR5fnSLa4flro2ud/RKI/uwMWVpjrXzk5eGL2dRID.7/8K',
      role: 'Super Admin',
      last_login: null,
      created_at: dtNow,
    },
  ];

  const users = [
    {
      id: 1,
      full_name: 'Arjun Kumar',
      email: 'arjun@example.com',
      phone: '9876543210',
      password_hash: '$2y$10$D9X4jQTlPCrLkpm47Pc/cuepJwj3bRcyjWDNJeTC8qPD0Oxcq.QS2',
      city: 'Tiruchirappalli',
      status: 'active',
      created_at: dtNow,
    },
    {
      id: 2,
      full_name: 'Karthik Raja',
      email: 'karthik@example.com',
      phone: '9842156789',
      password_hash: '$2y$10$D9X4jQTlPCrLkpm47Pc/cuepJwj3bRcyjWDNJeTC8qPD0Oxcq.QS2',
      city: 'Tiruchirappalli',
      status: 'active',
      created_at: dtNow,
    },
    {
      id: 3,
      full_name: 'Priya Dharshini',
      email: 'priya@example.com',
      phone: '9789012345',
      password_hash: '$2y$10$D9X4jQTlPCrLkpm47Pc/cuepJwj3bRcyjWDNJeTC8qPD0Oxcq.QS2',
      city: 'Tiruchirappalli',
      status: 'active',
      created_at: dtNow,
    },
  ];

  const turfs = [
    {
      id: 1,
      turf_name: 'Trichy Strikers 7s Arena',
      sport_type: '7-a-Side Football / Futsal',
      location: 'Chathiram Bus Stand, Tiruchirappalli',
      address: 'No. 24, Near Chathiram Bus Stand, Teppakulam Road, Tiruchirappalli - 620002',
      description: 'Premier FIFA-quality 7-a-side artificial grass turf equipped with high-lumen anti-glare LED floodlights, shock-absorbing rubber infill, and shaded player dugouts for evening leagues and friendly matches.',
      facilities: 'LED Floodlights, Drinking Water, Changing Room, Parking, First Aid Kit, Washrooms, Bibs & Football Provided',
      surface_type: 'FIFA Quality Pro 50mm Grass',
      dimensions: '120 ft x 75 ft',
      price_per_hour: 1200.0,
      image_path: 'assets/images/turf-1.jpg',
      open_time: '06:00:00',
      close_time: '23:00:00',
      status: 'available',
      created_at: dtNow,
    },
    {
      id: 2,
      turf_name: 'Thillai Nagar Box Cricket & Turf Hub',
      sport_type: 'Box Cricket / Multi-Sport',
      location: 'Thillai Nagar, Tiruchirappalli',
      address: '11th Cross East, Thillai Nagar Main Road, Tiruchirappalli - 620018',
      description: 'All-weather netted box cricket and multi-sport arena featuring high-tension overhead safety nets, crisp pitch markings, digital scoreboard screen, and cool hydration lounge.',
      facilities: 'Overhead Floodlights, Cricket Kit & Stumps, Drinking Water, CCTV Security, Parking, Spectator Seating',
      surface_type: 'High-Density 40mm Multi-Sport Turf',
      dimensions: '100 ft x 55 ft',
      price_per_hour: 950.0,
      image_path: 'assets/images/turf-2.jpg',
      open_time: '06:00:00',
      close_time: '23:00:00',
      status: 'available',
      created_at: dtNow,
    },
    {
      id: 3,
      turf_name: 'K.K. Nagar Premier Football Ground',
      sport_type: '9-a-Side Football / Tournaments',
      location: 'K.K. Nagar, Tiruchirappalli',
      address: 'Plot 8, Airport Road Junction, K.K. Nagar, Tiruchirappalli - 620021',
      description: 'Expansive tournament-grade turf built for 7v7 and 9v9 matches, corporate cups, and college championships. Includes dedicated warm-up zone, referee podium, and locker showers.',
      facilities: 'Stadium Floodlights, Locker & Showers, Free Wi-Fi, Parking, First Aid & Ice Box, Cafeteria Refreshments',
      surface_type: 'Dual-Fiber Shock-Pad Synthetic Turf',
      dimensions: '150 ft x 90 ft',
      price_per_hour: 1500.0,
      image_path: 'assets/images/turf-3.jpg',
      open_time: '06:00:00',
      close_time: '23:00:00',
      status: 'available',
      created_at: dtNow,
    },
    {
      id: 4,
      turf_name: 'Cantonment Night Turf Zone',
      sport_type: '5-a-Side Futsal / Box Cricket',
      location: 'Cantonment, Tiruchirappalli',
      address: 'No. 14, Williams Road, Cantonment, Tiruchirappalli - 620001',
      description: 'Sleek urban 5-a-side turf in the heart of Cantonment designed for fast-paced evening futsal and corporate box cricket with cushioned sidelines and instant online slot check-in.',
      facilities: 'Anti-Glare Floodlights, Turf Shoes Rental, RO Drinking Water, Restrooms, Two & Four-Wheeler Parking',
      surface_type: '50mm Monofilament Eco Grass',
      dimensions: '90 ft x 50 ft',
      price_per_hour: 1000.0,
      image_path: 'assets/images/turf-4.jpg',
      open_time: '06:00:00',
      close_time: '23:00:00',
      status: 'available',
      created_at: dtNow,
    },
  ];

  const turf_slots = [];
  let slotSeq = 1;
  for (const t of turfs) {
    const startSec = timeToSeconds(t.open_time);
    const endSec = timeToSeconds(t.close_time);
    for (let cur = startSec; cur + 3600 <= endSec; cur += 3600) {
      const sTime = secondsToTime(cur);
      const eTime = secondsToTime(cur + 3600);
      turf_slots.push({
        id: slotSeq++,
        turf_id: t.id,
        start_time: sTime,
        end_time: eTime,
        slot_label: `${formatTime12h(sTime)} - ${formatTime12h(eTime)}`,
        is_active: 1,
      });
    }
  }

  const findSlot = (tid, st) => turf_slots.find((s) => s.turf_id === tid && s.start_time === st)?.id || 1;

  const bookings = [
    {
      id: 1,
      booking_code: 'TBS-1001',
      user_id: 1,
      turf_id: 1,
      slot_id: findSlot(1, '18:00:00'),
      booking_date: today,
      start_time: '18:00:00',
      end_time: '19:00:00',
      duration_hours: 1,
      customer_name: 'Arjun Kumar',
      customer_phone: '9876543210',
      customer_email: 'arjun@example.com',
      team_name: 'Josephite FC',
      notes: 'Evening 7s practice match',
      price_per_hour: 1200.0,
      total_amount: 1200.0,
      booking_status: 'Confirmed',
      payment_status: 'Paid',
      active_flag: 1,
      created_at: dtNow,
    },
    {
      id: 2,
      booking_code: 'TBS-1002',
      user_id: 2,
      turf_id: 2,
      slot_id: findSlot(2, '19:00:00'),
      booking_date: today,
      start_time: '19:00:00',
      end_time: '20:00:00',
      duration_hours: 1,
      customer_name: 'Karthik Raja',
      customer_phone: '9842156789',
      customer_email: 'karthik@example.com',
      team_name: 'Thillai Titans',
      notes: 'Box cricket friendly - Cash at venue',
      price_per_hour: 950.0,
      total_amount: 950.0,
      booking_status: 'Pending',
      payment_status: 'Pending',
      active_flag: 1,
      created_at: dtNow,
    },
    {
      id: 3,
      booking_code: 'TBS-1003',
      user_id: 3,
      turf_id: 3,
      slot_id: findSlot(3, '20:00:00'),
      booking_date: tomorrowStr,
      start_time: '20:00:00',
      end_time: '22:00:00',
      duration_hours: 2,
      customer_name: 'Priya Dharshini',
      customer_phone: '9789012345',
      customer_email: 'priya@example.com',
      team_name: 'Trichy Blazers',
      notes: '2-hour tournament warm-up',
      price_per_hour: 1500.0,
      total_amount: 3000.0,
      booking_status: 'Confirmed',
      payment_status: 'Paid',
      active_flag: 1,
      created_at: dtNow,
    },
    {
      id: 4,
      booking_code: 'TBS-1004',
      user_id: 1,
      turf_id: 4,
      slot_id: findSlot(4, '07:00:00'),
      booking_date: twoDaysAgoStr,
      start_time: '07:00:00',
      end_time: '08:00:00',
      duration_hours: 1,
      customer_name: 'Arjun Kumar',
      customer_phone: '9876543210',
      customer_email: 'arjun@example.com',
      team_name: 'Josephite FC',
      notes: 'Cancelled due to schedule change',
      price_per_hour: 1000.0,
      total_amount: 1000.0,
      booking_status: 'Cancelled',
      payment_status: 'Refunded',
      active_flag: null,
      created_at: dtNow,
    },
  ];

  const payments = [
    {
      id: 1,
      booking_id: 1,
      user_id: 1,
      amount: 1200.0,
      payment_method: 'UPI',
      upi_id: 'arjun@oksbi',
      transaction_ref: 'TXN-UPI-20261001',
      payment_status: 'Paid',
      paid_at: dtNow,
      remarks: 'Simulated UPI payment confirmed',
      created_at: dtNow,
    },
    {
      id: 2,
      booking_id: 2,
      user_id: 2,
      amount: 950.0,
      payment_method: 'Cash',
      upi_id: null,
      transaction_ref: 'CASH-REF-20261002',
      payment_status: 'Pending',
      paid_at: null,
      remarks: 'Pay cash at turf reception before match',
      created_at: dtNow,
    },
    {
      id: 3,
      booking_id: 3,
      user_id: 3,
      amount: 3000.0,
      payment_method: 'Online Simulation',
      upi_id: null,
      transaction_ref: 'TXN-ONL-20261003',
      payment_status: 'Paid',
      paid_at: dtNow,
      remarks: 'Simulated Online NetBanking/Card payment confirmed',
      created_at: dtNow,
    },
    {
      id: 4,
      booking_id: 4,
      user_id: 1,
      amount: 1000.0,
      payment_method: 'UPI',
      upi_id: 'arjun@oksbi',
      transaction_ref: 'TXN-UPI-20261004',
      payment_status: 'Refunded',
      paid_at: dtNow,
      remarks: 'Simulated refund issued upon cancellation',
      created_at: dtNow,
    },
  ];

  return {
    admins,
    users,
    turfs,
    turf_slots,
    bookings,
    payments,
    seq: {
      users: 4,
      turfs: 5,
      turf_slots: slotSeq,
      bookings: 5,
      payments: 5,
    },
  };
}

const store = createInitialStore();

function likeMatch(haystack, needle) {
  const clean = String(needle || '').replace(/^%|%$/g, '').toLowerCase();
  return String(haystack || '').toLowerCase().includes(clean);
}

function nowString() {
  const { date, time } = getNowIST();
  return `${date} ${time}`;
}

async function execQuery(rawSql, params = []) {
  const sql = rawSql.replace(/\s+/g, ' ').trim();
  const { date: today } = getNowIST();

  if (sql === 'SELECT 1') return [[{ 1: 1 }]];

  // Auth & Users
  if (sql.startsWith('SELECT id, full_name, email, phone, city, status, created_at FROM users WHERE id = ?')) {
    return [store.users.filter((u) => u.id === Number(params[0])).map(({ password_hash, ...rest }) => rest)];
  }
  if (sql.startsWith('SELECT id FROM users WHERE email = ?')) {
    return [store.users.filter((u) => u.email === params[0]).map((u) => ({ id: u.id }))];
  }
  if (sql.startsWith('INSERT INTO users')) {
    const id = store.seq.users++;
    store.users.push({
      id,
      full_name: params[0],
      email: params[1],
      phone: params[2],
      password_hash: params[3],
      city: params[4],
      status: 'active',
      created_at: nowString(),
    });
    return [{ insertId: id, affectedRows: 1 }];
  }
  if (sql.startsWith('SELECT id, full_name, email, phone, city, password_hash, status FROM users WHERE email = ?')) {
    return [store.users.filter((u) => u.email === params[0])];
  }
  if (sql.startsWith('UPDATE users SET full_name = ?, phone = ?, city = ? WHERE id = ?')) {
    const u = store.users.find((x) => x.id === Number(params[3]));
    if (u) {
      u.full_name = params[0];
      u.phone = params[1];
      u.city = params[2];
    }
    return [{ affectedRows: u ? 1 : 0 }];
  }
  if (sql.startsWith("UPDATE users SET status = IF(status = 'active', 'blocked', 'active') WHERE id = ?")) {
    const u = store.users.find((x) => x.id === Number(params[0]));
    if (u) u.status = u.status === 'active' ? 'blocked' : 'active';
    return [{ affectedRows: u ? 1 : 0 }];
  }
  if (sql.startsWith('DELETE FROM users WHERE email = ?')) {
    const target = store.users.find((u) => u.email === params[0]);
    if (target) {
      store.payments = store.payments.filter((p) => p.user_id !== target.id);
      store.bookings = store.bookings.filter((b) => b.user_id !== target.id);
      store.users = store.users.filter((u) => u.id !== target.id);
    }
    return [{ affectedRows: target ? 1 : 0 }];
  }

  // Admins
  if (sql.startsWith('SELECT id, full_name, username, email, role, last_login, created_at FROM admins WHERE id = ?')) {
    return [store.admins.filter((a) => a.id === Number(params[0])).map(({ password_hash, ...rest }) => rest)];
  }
  if (sql.startsWith('SELECT id, full_name, username, email, password_hash, role FROM admins WHERE username = ? OR email = ?')) {
    return [store.admins.filter((a) => a.username === params[0] || a.email === params[1])];
  }
  if (sql.startsWith('UPDATE admins SET last_login = NOW() WHERE id = ?')) {
    const a = store.admins.find((x) => x.id === Number(params[0]));
    if (a) a.last_login = nowString();
    return [{ affectedRows: a ? 1 : 0 }];
  }

  // Turfs
  if (sql.startsWith('SELECT DISTINCT location FROM turfs')) {
    const locs = [...new Set(store.turfs.map((t) => t.location))].sort();
    return [locs.map((location) => ({ location }))];
  }
  if (sql.includes('AS total_turfs') && sql.includes('AS total_slots') && !sql.includes('total_users')) {
    return [[{
      total_turfs: store.turfs.filter((t) => t.status === 'available').length,
      total_slots: store.turf_slots.filter((s) => Number(s.is_active) === 1).length,
      confirmed_bookings: store.bookings.filter((b) => b.booking_status === 'Confirmed').length,
      total_players: store.users.filter((u) => u.status === 'active').length,
    }]];
  }
  if (sql.startsWith('SELECT * FROM turfs WHERE 1=1')) {
    let list = [...store.turfs];
    let pIdx = 0;
    if (sql.includes("AND status = 'available'")) {
      list = list.filter((t) => t.status === 'available');
    }
    if (sql.includes('turf_name LIKE ?')) {
      const needle = params[pIdx];
      pIdx += 4;
      list = list.filter((t) =>
        likeMatch(t.turf_name, needle) || likeMatch(t.location, needle) || likeMatch(t.sport_type, needle) || likeMatch(t.facilities, needle)
      );
    }
    if (sql.includes('AND location = ?')) {
      const loc = params[pIdx++];
      list = list.filter((t) => t.location === loc);
    }
    if (sql.includes('AND price_per_hour <= ?')) {
      const maxP = Number(params[pIdx++]);
      list = list.filter((t) => Number(t.price_per_hour) <= maxP);
    }
    list.sort((a, b) => a.status.localeCompare(b.status) || a.id - b.id);
    return [list];
  }
  if (sql.startsWith('SELECT * FROM turfs WHERE id = ?') || sql.startsWith('SELECT id, turf_name, price_per_hour, open_time, close_time, status FROM turfs WHERE id = ?') || sql.startsWith('SELECT id, turf_name, price_per_hour, status FROM turfs WHERE id = ?') || sql.startsWith('SELECT image_path FROM turfs WHERE id = ?') || sql.startsWith('SELECT open_time, close_time FROM turfs WHERE id = ?')) {
    return [store.turfs.filter((t) => t.id === Number(params[0]))];
  }
  if (sql.startsWith('SELECT t.*,') && sql.includes('FROM turfs t')) {
    const rows = [...store.turfs]
      .sort((a, b) => b.id - a.id)
      .map((t) => ({
        ...t,
        active_slots: store.turf_slots.filter((s) => s.turf_id === t.id && Number(s.is_active) === 1).length,
        total_bookings: store.bookings.filter((b) => b.turf_id === t.id).length,
      }));
    return [rows];
  }
  if (sql.startsWith('INSERT INTO turfs')) {
    const id = store.seq.turfs++;
    store.turfs.push({
      id,
      turf_name: params[0],
      sport_type: params[1],
      location: params[2],
      address: params[3],
      description: params[4],
      facilities: params[5],
      surface_type: params[6],
      dimensions: params[7],
      price_per_hour: Number(params[8]),
      image_path: params[9],
      open_time: params[10],
      close_time: params[11],
      status: params[12],
      created_at: nowString(),
    });
    return [{ insertId: id, affectedRows: 1 }];
  }
  if (sql.startsWith('UPDATE turfs SET')) {
    const id = Number(params[13]);
    const t = store.turfs.find((x) => x.id === id);
    if (t) {
      t.turf_name = params[0];
      t.sport_type = params[1];
      t.location = params[2];
      t.address = params[3];
      t.description = params[4];
      t.facilities = params[5];
      t.surface_type = params[6];
      t.dimensions = params[7];
      t.price_per_hour = Number(params[8]);
      t.image_path = params[9];
      t.open_time = params[10];
      t.close_time = params[11];
      t.status = params[12];
    }
    return [{ affectedRows: t ? 1 : 0 }];
  }
  if (sql.startsWith('DELETE FROM turfs WHERE id = ?')) {
    const id = Number(params[0]);
    const bIds = store.bookings.filter((b) => b.turf_id === id).map((b) => b.id);
    store.payments = store.payments.filter((p) => !bIds.includes(p.booking_id));
    store.bookings = store.bookings.filter((b) => b.turf_id !== id);
    store.turf_slots = store.turf_slots.filter((s) => s.turf_id !== id);
    store.turfs = store.turfs.filter((t) => t.id !== id);
    return [{ affectedRows: 1 }];
  }

  // Slots
  if (sql.startsWith('INSERT IGNORE INTO turf_slots')) {
    const turfId = Number(params[0]);
    const start = params[1];
    const end = params[2];
    const label = params[3];
    const exists = store.turf_slots.some((s) => s.turf_id === turfId && s.start_time === start && s.end_time === end);
    if (exists) return [{ affectedRows: 0 }];
    const id = store.seq.turf_slots++;
    store.turf_slots.push({ id, turf_id: turfId, start_time: start, end_time: end, slot_label: label, is_active: 1 });
    return [{ insertId: id, affectedRows: 1 }];
  }
  if (sql.startsWith('SELECT id, start_time, end_time, slot_label, is_active FROM turf_slots WHERE turf_id = ?')) {
    return [store.turf_slots.filter((s) => s.turf_id === Number(params[0])).sort((a, b) => a.start_time.localeCompare(b.start_time))];
  }
  if (sql.startsWith('SELECT s.*,') && sql.includes('FROM turf_slots s')) {
    const tid = Number(params[0]);
    const rows = store.turf_slots
      .filter((s) => s.turf_id === tid)
      .sort((a, b) => a.start_time.localeCompare(b.start_time))
      .map((s) => ({
        ...s,
        active_bookings: store.bookings.filter((b) => b.slot_id === s.id && ['Pending', 'Confirmed'].includes(b.booking_status)).length,
      }));
    return [rows];
  }
  if (sql.startsWith('SELECT id, start_time, end_time, is_active FROM turf_slots WHERE id = ? AND turf_id = ?')) {
    return [store.turf_slots.filter((s) => s.id === Number(params[0]) && s.turf_id === Number(params[1]))];
  }
  if (sql.startsWith('SELECT id FROM turf_slots WHERE turf_id = ? AND start_time = ? AND is_active = 1')) {
    return [store.turf_slots.filter((s) => s.turf_id === Number(params[0]) && s.start_time === params[1] && Number(s.is_active) === 1)];
  }
  if (sql.startsWith('UPDATE turf_slots SET is_active = IF(is_active = 1, 0, 1) WHERE id = ?')) {
    const s = store.turf_slots.find((x) => x.id === Number(params[0]));
    if (s) s.is_active = Number(s.is_active) === 1 ? 0 : 1;
    return [{ affectedRows: s ? 1 : 0 }];
  }
  if (sql.startsWith('SELECT COUNT(*) AS cnt FROM bookings WHERE slot_id = ?')) {
    const cnt = store.bookings.filter((b) => b.slot_id === Number(params[0]) && ['Pending', 'Confirmed'].includes(b.booking_status)).length;
    return [[{ cnt }]];
  }
  if (sql.startsWith('DELETE FROM turf_slots WHERE id = ?')) {
    store.turf_slots = store.turf_slots.filter((s) => s.id !== Number(params[0]));
    return [{ affectedRows: 1 }];
  }

  // Bookings
  if (sql.startsWith('SELECT id FROM bookings WHERE booking_code = ?')) {
    return [store.bookings.filter((b) => b.booking_code === params[0]).map((b) => ({ id: b.id }))];
  }
  if (sql.startsWith('SELECT start_time, end_time, booking_status FROM bookings WHERE turf_id = ? AND booking_date = ?')) {
    return [
      store.bookings
        .filter((b) => b.turf_id === Number(params[0]) && b.booking_date === params[1] && ['Pending', 'Confirmed'].includes(b.booking_status))
        .map((b) => ({ start_time: b.start_time, end_time: b.end_time, booking_status: b.booking_status })),
    ];
  }
  if (sql.startsWith('SELECT id, booking_code FROM bookings WHERE turf_id = ? AND booking_date = ?')) {
    const [tid, bDate, endT, startT] = params;
    return [
      store.bookings.filter(
        (b) =>
          b.turf_id === Number(tid) &&
          b.booking_date === bDate &&
          ['Pending', 'Confirmed'].includes(b.booking_status) &&
          b.start_time < endT &&
          b.end_time > startT
      ),
    ];
  }
  if (sql.startsWith('INSERT INTO bookings')) {
    const [
      booking_code, user_id, turf_id, slot_id, booking_date, start_time, end_time,
      duration_hours, customer_name, customer_phone, customer_email, team_name, notes,
      price_per_hour, total_amount,
    ] = params;
    const dup = store.bookings.some(
      (b) => b.turf_id === Number(turf_id) && b.booking_date === booking_date && b.slot_id === Number(slot_id) && b.active_flag === 1
    );
    if (dup) {
      const err = new Error('Duplicate slot booking');
      err.code = 'ER_DUP_ENTRY';
      throw err;
    }
    const id = store.seq.bookings++;
    store.bookings.push({
      id,
      booking_code,
      user_id: Number(user_id),
      turf_id: Number(turf_id),
      slot_id: Number(slot_id),
      booking_date,
      start_time,
      end_time,
      duration_hours: Number(duration_hours),
      customer_name,
      customer_phone,
      customer_email,
      team_name,
      notes,
      price_per_hour: Number(price_per_hour),
      total_amount: Number(total_amount),
      booking_status: 'Pending',
      payment_status: 'Pending',
      active_flag: 1,
      created_at: nowString(),
    });
    return [{ insertId: id, affectedRows: 1 }];
  }
  if (sql.includes('AS total_bookings') && sql.includes('AS total_spent')) {
    const uid = Number(params[0]);
    const mine = store.bookings.filter((b) => b.user_id === uid);
    return [[{
      total_bookings: mine.length,
      confirmed_bookings: mine.filter((b) => b.booking_status === 'Confirmed').length,
      pending_bookings: mine.filter((b) => b.booking_status === 'Pending').length,
      total_spent: mine.filter((b) => b.payment_status === 'Paid').reduce((acc, b) => acc + Number(b.total_amount), 0),
    }]];
  }
  if (sql.includes('FROM bookings b INNER JOIN turfs t') && sql.includes('WHERE b.user_id = ?')) {
    const uid = Number(params[0]);
    let list = store.bookings.filter((b) => b.user_id === uid);
    if (sql.includes('AND b.booking_status = ?')) {
      list = list.filter((b) => b.booking_status === params[1]);
    }
    list = list
      .sort((a, b) => b.id - a.id)
      .map((b) => {
        const t = store.turfs.find((x) => x.id === b.turf_id) || {};
        const s = store.turf_slots.find((x) => x.id === b.slot_id) || {};
        const p = [...store.payments].reverse().find((x) => x.booking_id === b.id);
        return {
          ...b,
          turf_name: t.turf_name,
          location: t.location,
          image_path: t.image_path,
          slot_label: s.slot_label,
          payment_method: p?.payment_method || null,
          transaction_ref: p?.transaction_ref || null,
        };
      });
    if (sql.includes('LIMIT 6')) list = list.slice(0, 6);
    return [list];
  }
  if (sql.includes('FROM bookings b INNER JOIN turfs t ON t.id = b.turf_id INNER JOIN turf_slots s') && sql.includes('WHERE b.id = ?')) {
    const bid = Number(params[0]);
    const uid = params.length > 1 ? Number(params[1]) : null;
    const rows = store.bookings
      .filter((b) => b.id === bid && (uid === null || b.user_id === uid))
      .map((b) => {
        const t = store.turfs.find((x) => x.id === b.turf_id) || {};
        const s = store.turf_slots.find((x) => x.id === b.slot_id) || {};
        return {
          ...b,
          turf_name: t.turf_name,
          location: t.location,
          address: t.address,
          sport_type: t.sport_type,
          image_path: t.image_path,
          slot_label: s.slot_label,
        };
      });
    return [rows];
  }
  if (sql.startsWith('SELECT id, booking_code, booking_status, payment_status FROM bookings WHERE id = ? AND user_id = ?')) {
    return [store.bookings.filter((b) => b.id === Number(params[0]) && b.user_id === Number(params[1]))];
  }
  if (sql.startsWith('SELECT id, booking_code, total_amount, booking_status, payment_status FROM bookings WHERE id = ? AND user_id = ?')) {
    return [store.bookings.filter((b) => b.id === Number(params[0]) && b.user_id === Number(params[1]))];
  }
  if (sql.startsWith('SELECT id, booking_code, booking_status FROM bookings WHERE id = ?') || sql.startsWith('SELECT id, booking_code, payment_status FROM bookings WHERE id = ?')) {
    return [store.bookings.filter((b) => b.id === Number(params[0]))];
  }
  if (sql.startsWith("UPDATE bookings SET booking_status = 'Cancelled', payment_status = ?, active_flag = NULL WHERE id = ?")) {
    const b = store.bookings.find((x) => x.id === Number(params[1]));
    if (b) {
      b.booking_status = 'Cancelled';
      b.payment_status = params[0];
      b.active_flag = null;
    }
    return [{ affectedRows: b ? 1 : 0 }];
  }
  if (sql.startsWith("UPDATE bookings SET booking_status = 'Confirmed', active_flag = 1 WHERE id = ?")) {
    const b = store.bookings.find((x) => x.id === Number(params[0]));
    if (b) {
      b.booking_status = 'Confirmed';
      b.active_flag = 1;
    }
    return [{ affectedRows: b ? 1 : 0 }];
  }
  if (sql.startsWith('UPDATE bookings SET booking_status = ?, payment_status = ? WHERE id = ?')) {
    const b = store.bookings.find((x) => x.id === Number(params[2]));
    if (b) {
      b.booking_status = params[0];
      b.payment_status = params[1];
    }
    return [{ affectedRows: b ? 1 : 0 }];
  }
  if (sql.startsWith("UPDATE bookings SET payment_status = 'Paid'")) {
    const b = store.bookings.find((x) => x.id === Number(params[0]));
    if (b) {
      b.payment_status = 'Paid';
      if (b.booking_status === 'Pending') b.booking_status = 'Confirmed';
    }
    return [{ affectedRows: b ? 1 : 0 }];
  }
  if (sql.startsWith("UPDATE bookings SET payment_status = 'Refunded', booking_status = 'Cancelled', active_flag = NULL")) {
    const b = store.bookings.find((x) => x.id === Number(params[0]));
    if (b) {
      b.payment_status = 'Refunded';
      b.booking_status = 'Cancelled';
      b.active_flag = null;
    }
    return [{ affectedRows: b ? 1 : 0 }];
  }
  if (sql.startsWith('UPDATE bookings SET payment_status = ? WHERE id = ?')) {
    const b = store.bookings.find((x) => x.id === Number(params[1]));
    if (b) b.payment_status = params[0];
    return [{ affectedRows: b ? 1 : 0 }];
  }

  // Payments
  if (sql.startsWith('SELECT id FROM payments WHERE transaction_ref = ?')) {
    return [store.payments.filter((p) => p.transaction_ref === params[0]).map((p) => ({ id: p.id }))];
  }
  if (sql.startsWith('SELECT * FROM payments WHERE booking_id = ? ORDER BY id DESC LIMIT 1')) {
    const list = [...store.payments].reverse().filter((p) => p.booking_id === Number(params[0]));
    return [list.slice(0, 1)];
  }
  if (sql.startsWith('INSERT INTO payments')) {
    const id = store.seq.payments++;
    store.payments.push({
      id,
      booking_id: Number(params[0]),
      user_id: Number(params[1]),
      amount: Number(params[2]),
      payment_method: params[3],
      upi_id: params[4],
      transaction_ref: params[5],
      payment_status: params[6],
      paid_at: params[7],
      remarks: params[8],
      created_at: nowString(),
    });
    return [{ insertId: id, affectedRows: 1 }];
  }
  if (sql.startsWith('UPDATE payments SET payment_status = ?, remarks = CONCAT')) {
    for (const p of store.payments.filter((x) => x.booking_id === Number(params[1]))) {
      p.payment_status = params[0];
      p.remarks = `${p.remarks || ''} [Cancelled]`;
    }
    return [{ affectedRows: 1 }];
  }
  if (sql.startsWith('SELECT id, booking_id FROM payments WHERE id = ?')) {
    return [store.payments.filter((p) => p.id === Number(params[0]))];
  }
  if (sql.startsWith('UPDATE payments SET payment_status = ?, paid_at = COALESCE(?, paid_at) WHERE id = ?')) {
    const p = store.payments.find((x) => x.id === Number(params[2]));
    if (p) {
      p.payment_status = params[0];
      if (params[1]) p.paid_at = params[1];
    }
    return [{ affectedRows: p ? 1 : 0 }];
  }

  // Admin Dashboard & Lists
  if (sql.includes('AS total_users') && sql.includes('AS todays_bookings')) {
    return [[{
      total_users: store.users.length,
      total_turfs: store.turfs.length,
      total_bookings: store.bookings.length,
      todays_bookings: store.bookings.filter((b) => b.booking_date === today).length,
      total_revenue: store.payments.filter((p) => p.payment_status === 'Paid').reduce((acc, p) => acc + Number(p.amount), 0),
      pending_bookings: store.bookings.filter((b) => b.booking_status === 'Pending').length,
      confirmed_bookings: store.bookings.filter((b) => b.booking_status === 'Confirmed').length,
    }]];
  }
  if (sql.includes('WHERE b.booking_date = CURDATE()')) {
    const rows = store.bookings
      .filter((b) => b.booking_date === today)
      .sort((a, b) => a.start_time.localeCompare(b.start_time))
      .map((b) => ({
        ...b,
        turf_name: store.turfs.find((t) => t.id === b.turf_id)?.turf_name || '',
        user_name: store.users.find((u) => u.id === b.user_id)?.full_name || '',
      }));
    return [rows];
  }
  if (sql.includes('FROM bookings b INNER JOIN turfs t ON t.id = b.turf_id ORDER BY b.created_at DESC LIMIT 8')) {
    const rows = [...store.bookings]
      .sort((a, b) => b.id - a.id)
      .slice(0, 8)
      .map((b) => ({
        ...b,
        turf_name: store.turfs.find((t) => t.id === b.turf_id)?.turf_name || '',
      }));
    return [rows];
  }
  if (sql.includes('FROM bookings b INNER JOIN turfs t ON t.id = b.turf_id INNER JOIN users u ON u.id = b.user_id WHERE 1=1')) {
    let list = [...store.bookings];
    let idx = 0;
    if (sql.includes('AND b.booking_status = ?')) {
      const st = params[idx++];
      list = list.filter((b) => b.booking_status === st);
    }
    if (sql.includes('AND b.booking_date = ?')) {
      const dt = params[idx++];
      list = list.filter((b) => b.booking_date === dt);
    }
    if (sql.includes('b.booking_code LIKE ?')) {
      const needle = params[idx];
      list = list.filter((b) => {
        const tName = store.turfs.find((t) => t.id === b.turf_id)?.turf_name || '';
        return likeMatch(b.booking_code, needle) || likeMatch(b.customer_name, needle) || likeMatch(b.customer_phone, needle) || likeMatch(tName, needle);
      });
    }
    const rows = list
      .sort((a, b) => b.id - a.id)
      .map((b) => ({
        ...b,
        turf_name: store.turfs.find((t) => t.id === b.turf_id)?.turf_name || '',
        user_name: store.users.find((u) => u.id === b.user_id)?.full_name || '',
        payment_method: [...store.payments].reverse().find((p) => p.booking_id === b.id)?.payment_method || null,
      }));
    return [rows];
  }
  if (sql.includes('FROM users u LEFT JOIN bookings b')) {
    let list = [...store.users];
    if (sql.includes('u.full_name LIKE ?')) {
      const needle = params[0];
      list = list.filter((u) => likeMatch(u.full_name, needle) || likeMatch(u.email, needle) || likeMatch(u.phone, needle) || likeMatch(u.city, needle));
    }
    const rows = list
      .sort((a, b) => b.id - a.id)
      .map((u) => {
        const uBookings = store.bookings.filter((b) => b.user_id === u.id);
        return {
          ...u,
          booking_count: uBookings.length,
          total_spent: uBookings.filter((b) => b.payment_status === 'Paid').reduce((acc, b) => acc + Number(b.total_amount), 0),
        };
      });
    return [rows];
  }
  if (sql.includes('FROM payments p INNER JOIN bookings b')) {
    let list = [...store.payments];
    let idx = 0;
    if (sql.includes('AND p.payment_method = ?')) {
      const m = params[idx++];
      list = list.filter((p) => p.payment_method === m);
    }
    if (sql.includes('AND p.payment_status = ?')) {
      const st = params[idx++];
      list = list.filter((p) => p.payment_status === st);
    }
    const rows = list
      .sort((a, b) => b.id - a.id)
      .map((p) => {
        const b = store.bookings.find((x) => x.id === p.booking_id) || {};
        const t = store.turfs.find((x) => x.id === b.turf_id) || {};
        const u = store.users.find((x) => x.id === p.user_id) || {};
        return {
          ...p,
          booking_code: b.booking_code,
          booking_date: b.booking_date,
          booking_status: b.booking_status,
          turf_name: t.turf_name,
          customer_name: u.full_name,
        };
      });
    return [rows];
  }
  if (sql.includes('AS paid_total') && sql.includes('FROM payments')) {
    return [[{
      paid_total: store.payments.filter((p) => p.payment_status === 'Paid').reduce((acc, p) => acc + Number(p.amount), 0),
      pending_total: store.payments.filter((p) => p.payment_status === 'Pending').reduce((acc, p) => acc + Number(p.amount), 0),
      refunded_total: store.payments.filter((p) => p.payment_status === 'Refunded').reduce((acc, p) => acc + Number(p.amount), 0),
    }]];
  }
  if (sql.includes('WHERE b.booking_date BETWEEN ? AND ?')) {
    const fromD = params[0];
    const toD = params[1];
    let idx = 2;
    let list = store.bookings.filter((b) => b.booking_date >= fromD && b.booking_date <= toD);
    if (sql.includes('AND b.turf_id = ?')) {
      const tid = Number(params[idx++]);
      list = list.filter((b) => b.turf_id === tid);
    }
    if (sql.includes('AND b.booking_status = ?')) {
      const st = params[idx++];
      list = list.filter((b) => b.booking_status === st);
    }
    const rows = list
      .sort((a, b) => b.booking_date.localeCompare(a.booking_date) || a.start_time.localeCompare(b.start_time))
      .map((b) => {
        const t = store.turfs.find((x) => x.id === b.turf_id) || {};
        const p = [...store.payments].reverse().find((x) => x.booking_id === b.id);
        return {
          ...b,
          turf_name: t.turf_name,
          payment_method: p?.payment_method || null,
          transaction_ref: p?.transaction_ref || null,
        };
      });
    return [rows];
  }

  return [[]];
}

export function createMemoryPool() {
  return {
    isMemoryFallback: true,
    query: (sql, params) => execQuery(sql, params),
    getConnection: async () => ({
      query: (sql, params) => execQuery(sql, params),
      beginTransaction: async () => {},
      commit: async () => {},
      rollback: async () => {},
      release: () => {},
    }),
    end: async () => {},
  };
}
