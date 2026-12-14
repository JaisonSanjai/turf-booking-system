import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { BookingStatusBadge, PaymentStatusBadge } from '../components/StatusBadge';
import { formatCurrency, formatDateDisplay, formatTime12h, getTodayIST } from '../utils/format';

export default function DashboardPage() {
  const { user, updateUser, showFlash } = useAuth();
  const navigate = useNavigate();
  const today = getTodayIST();

  const [stats, setStats] = useState({ total_bookings: 0, confirmed_bookings: 0, pending_bookings: 0, total_spent: 0 });
  const [recentBookings, setRecentBookings] = useState([]);
  const [turfs, setTurfs] = useState([]);
  const [loading, setLoading] = useState(true);

  const [quickTurf, setQuickTurf] = useState('');
  const [quickDate, setQuickDate] = useState(today);
  const [quickDuration, setQuickDuration] = useState('1');

  const [profile, setProfile] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    city: user?.city || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    Promise.all([
      apiRequest('/api/auth/me', { auth: 'user' }),
      apiRequest('/api/turfs'),
    ])
      .then(([meRes, turfRes]) => {
        if (meRes.stats) setStats(meRes.stats);
        setRecentBookings(meRes.recentBookings || []);
        if (meRes.user) {
          updateUser(meRes.user);
          setProfile({
            full_name: meRes.user.full_name,
            phone: meRes.user.phone,
            city: meRes.user.city,
          });
        }
        const list = turfRes.turfs || [];
        setTurfs(list);
        if (list.length > 0) setQuickTurf(String(list[0].id));
      })
      .catch((err) => showFlash('danger', err.message))
      .finally(() => setLoading(false));
  }, [showFlash, updateUser]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await apiRequest('/api/auth/profile', {
        method: 'PUT',
        auth: 'user',
        body: profile,
      });
      updateUser(res.user);
      showFlash('success', res.message);
    } catch (err) {
      showFlash('danger', err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleQuickReserve = (e) => {
    e.preventDefault();
    navigate(`/booking?turf_id=${quickTurf}&date=${quickDate}&duration=${quickDuration}`);
  };

  return (
    <>
      <section className="page-banner">
        <div className="container banner-flex">
          <div>
            <span className="eyebrow">Player Portal</span>
            <h1>Welcome, {user?.full_name}</h1>
            <p>Manage your turf bookings, check payment statuses, and reserve your next match.</p>
          </div>
          <div className="banner-actions">
            <Link to="/booking" className="btn btn-primary">+ Book New Slot</Link>
            <Link to="/my-bookings" className="btn btn-outline">Full Booking History</Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="kpi-grid">
            <div className="kpi-card">
              <span className="kpi-label">Total Bookings</span>
              <strong className="kpi-value">{Number(stats.total_bookings || 0)}</strong>
            </div>
            <div className="kpi-card kpi-success">
              <span className="kpi-label">Confirmed Matches</span>
              <strong className="kpi-value">{Number(stats.confirmed_bookings || 0)}</strong>
            </div>
            <div className="kpi-card kpi-warning">
              <span className="kpi-label">Pending Bookings</span>
              <strong className="kpi-value">{Number(stats.pending_bookings || 0)}</strong>
            </div>
            <div className="kpi-card kpi-info">
              <span className="kpi-label">Total Amount Paid</span>
              <strong className="kpi-value">{formatCurrency(stats.total_spent || 0)}</strong>
            </div>
          </div>

          <div className="dashboard-split">
            <div className="card">
              <div className="card-header-inline">
                <h2>Recent Bookings</h2>
                <Link to="/my-bookings" className="btn btn-ghost btn-sm">View All &rarr;</Link>
              </div>

              {loading ? (
                <div className="empty-state-compact">Loading bookings...</div>
              ) : recentBookings.length === 0 ? (
                <div className="empty-state-compact">
                  <p>You haven&apos;t booked any turf slots yet.</p>
                  <Link to="/booking" className="btn btn-primary btn-sm">Book Your First Slot</Link>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Turf &amp; Date</th>
                        <th>Amount</th>
                        <th>Booking</th>
                        <th>Payment</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentBookings.map((b) => (
                        <tr key={b.id}>
                          <td><strong>{b.booking_code}</strong></td>
                          <td>
                            <div>{b.turf_name}</div>
                            <small className="muted-text">
                              {formatDateDisplay(b.booking_date)} &bull; {formatTime12h(b.start_time)} - {formatTime12h(b.end_time)}
                            </small>
                          </td>
                          <td>{formatCurrency(b.total_amount)}</td>
                          <td><BookingStatusBadge status={b.booking_status} /></td>
                          <td><PaymentStatusBadge status={b.payment_status} /></td>
                          <td className="table-actions">
                            {b.booking_status !== 'Cancelled' && b.payment_status !== 'Paid' && (
                              <Link to={`/payment/${b.id}`} className="btn btn-primary btn-xs">Pay</Link>
                            )}
                            <Link to={`/booking-confirmation/${b.id}`} className="btn btn-outline btn-xs">Receipt</Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="dashboard-side-stack">
              <div className="card">
                <h2>Quick Reserve</h2>
                <form onSubmit={handleQuickReserve}>
                  <div className="form-group">
                    <label htmlFor="dash_turf">Choose Turf</label>
                    <select id="dash_turf" className="form-control" value={quickTurf} onChange={(e) => setQuickTurf(e.target.value)}>
                      {turfs.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.turf_name} ({formatCurrency(t.price_per_hour)}/hr)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-row-2">
                    <div className="form-group">
                      <label htmlFor="dash_date">Date</label>
                      <input type="date" id="dash_date" className="form-control" value={quickDate} min={today} onChange={(e) => setQuickDate(e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="dash_duration">Duration</label>
                      <select id="dash_duration" className="form-control" value={quickDuration} onChange={(e) => setQuickDuration(e.target.value)}>
                        <option value="1">1 Hour</option>
                        <option value="2">2 Hours</option>
                        <option value="3">3 Hours</option>
                      </select>
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary btn-block">Check Slots &amp; Book</button>
                </form>
              </div>

              <div className="card">
                <h2>My Profile</h2>
                <form onSubmit={handleProfileSave}>
                  <div className="form-group">
                    <label htmlFor="prof_name">Full Name</label>
                    <input type="text" id="prof_name" className="form-control" value={profile.full_name} onChange={(e) => setProfile((p) => ({ ...p, full_name: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label>Email</label>
                    <input type="email" className="form-control" value={user?.email || ''} disabled />
                  </div>
                  <div className="form-row-2">
                    <div className="form-group">
                      <label htmlFor="prof_phone">Phone</label>
                      <input type="tel" id="prof_phone" className="form-control" value={profile.phone} onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))} required />
                    </div>
                    <div className="form-group">
                      <label htmlFor="prof_city">City</label>
                      <input type="text" id="prof_city" className="form-control" value={profile.city} onChange={(e) => setProfile((p) => ({ ...p, city: e.target.value }))} required />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-outline btn-block" disabled={savingProfile}>
                    {savingProfile ? 'Saving...' : 'Save Profile Changes'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
