import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/AdminLayout';
import { apiRequest } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { BookingStatusBadge, PaymentStatusBadge } from '../../components/StatusBadge';
import { formatCurrency, formatDateDisplay, formatTime12h, getTodayIST } from '../../utils/format';

export default function AdminDashboardPage() {
  const { showFlash } = useAuth();
  const [data, setData] = useState({
    kpis: {
      total_users: 0,
      total_turfs: 0,
      total_bookings: 0,
      todays_bookings: 0,
      total_revenue: 0,
      pending_bookings: 0,
      confirmed_bookings: 0,
    },
    todaysList: [],
    recentBookings: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/api/admin/dashboard', { auth: 'admin' })
      .then((res) => setData(res))
      .catch((err) => showFlash('danger', err.message))
      .finally(() => setLoading(false));
  }, [showFlash]);

  const { kpis, todaysList, recentBookings } = data;

  return (
    <AdminLayout title="Admin Dashboard">
      <div className="kpi-grid kpi-grid-admin">
        <div className="kpi-card">
          <span className="kpi-label">Total Registered Users</span>
          <strong className="kpi-value">{Number(kpis.total_users)}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Total Turfs</span>
          <strong className="kpi-value">{Number(kpis.total_turfs)}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Total Bookings</span>
          <strong className="kpi-value">{Number(kpis.total_bookings)}</strong>
        </div>
        <div className="kpi-card kpi-info">
          <span className="kpi-label">Today&apos;s Bookings</span>
          <strong className="kpi-value">{Number(kpis.todays_bookings)}</strong>
        </div>
        <div className="kpi-card kpi-success">
          <span className="kpi-label">Total Revenue</span>
          <strong className="kpi-value">{formatCurrency(kpis.total_revenue)}</strong>
        </div>
        <div className="kpi-card kpi-warning">
          <span className="kpi-label">Pending Bookings</span>
          <strong className="kpi-value">{Number(kpis.pending_bookings)}</strong>
        </div>
        <div className="kpi-card kpi-success">
          <span className="kpi-label">Confirmed Bookings</span>
          <strong className="kpi-value">{Number(kpis.confirmed_bookings)}</strong>
        </div>
      </div>

      <div className="admin-quick-bar">
        <Link to="/admin/turfs" className="btn btn-primary btn-sm">+ Add New Turf</Link>
        <Link to="/admin/slots" className="btn btn-outline btn-sm">Configure Slots</Link>
        <Link to="/admin/bookings?status=Pending" className="btn btn-outline btn-sm">
          Review Pending ({Number(kpis.pending_bookings)})
        </Link>
        <Link to="/admin/payments" className="btn btn-outline btn-sm">Manage Payments</Link>
        <Link to="/admin/reports" className="btn btn-outline btn-sm">Generate Reports</Link>
      </div>

      {loading ? (
        <div className="card">Loading dashboard analytics...</div>
      ) : (
        <div className="admin-grid-2">
          <div className="card">
            <div className="card-header-inline">
              <h2>Today&apos;s Match Schedule ({formatDateDisplay(getTodayIST())})</h2>
              <Link to="/admin/bookings" className="btn btn-ghost btn-sm">All Bookings &rarr;</Link>
            </div>
            {todaysList.length === 0 ? (
              <div className="empty-state-compact"><p>No matches scheduled for today yet.</p></div>
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Turf &amp; Time</th>
                      <th>Customer</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {todaysList.map((tb) => (
                      <tr key={tb.id}>
                        <td><strong>{tb.booking_code}</strong></td>
                        <td>
                          <div>{tb.turf_name}</div>
                          <small className="muted-text">{formatTime12h(tb.start_time)} - {formatTime12h(tb.end_time)}</small>
                        </td>
                        <td>
                          <div>{tb.customer_name}</div>
                          <small className="muted-text">{tb.customer_phone}</small>
                        </td>
                        <td><BookingStatusBadge status={tb.booking_status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-header-inline">
              <h2>Recent Booking Activity</h2>
              <Link to="/admin/reports" className="btn btn-ghost btn-sm">View Reports &rarr;</Link>
            </div>
            {recentBookings.length === 0 ? (
              <div className="empty-state-compact"><p>No bookings recorded yet.</p></div>
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Turf &amp; Date</th>
                      <th>Amount</th>
                      <th>Payment</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentBookings.map((rb) => (
                      <tr key={rb.id}>
                        <td><strong>{rb.booking_code}</strong></td>
                        <td>
                          <div>{rb.turf_name}</div>
                          <small className="muted-text">{formatDateDisplay(rb.booking_date)} &bull; {formatTime12h(rb.start_time)}</small>
                        </td>
                        <td>{formatCurrency(rb.total_amount)}</td>
                        <td><PaymentStatusBadge status={rb.payment_status} /></td>
                        <td><BookingStatusBadge status={rb.booking_status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
