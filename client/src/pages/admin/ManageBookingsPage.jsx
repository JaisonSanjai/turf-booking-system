import React, { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AdminLayout from '../../components/AdminLayout';
import { apiRequest } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { BookingStatusBadge, PaymentStatusBadge } from '../../components/StatusBadge';
import { formatCurrency, formatDateDisplay, formatTime12h } from '../../utils/format';

export default function ManageBookingsPage() {
  const { showFlash } = useAuth();
  const [searchParams] = useSearchParams();

  const [bookings, setBookings] = useState([]);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [date, setDate] = useState('');
  const [loading, setLoading] = useState(true);

  const loadBookings = useCallback(async (filters = {}) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (filters.q) qs.set('q', filters.q);
      if (filters.status) qs.set('status', filters.status);
      if (filters.date) qs.set('date', filters.date);
      const res = await apiRequest(`/api/admin/bookings?${qs.toString()}`, { auth: 'admin' });
      setBookings(res.bookings || []);
    } catch (err) {
      showFlash('danger', err.message);
    } finally {
      setLoading(false);
    }
  }, [showFlash]);

  useEffect(() => {
    loadBookings({ q, status, date });
  }, []); // initial load

  const handleFilter = (e) => {
    e.preventDefault();
    loadBookings({ q, status, date });
  };

  const handleReset = () => {
    setQ('');
    setStatus('');
    setDate('');
    loadBookings({});
  };

  const handleConfirm = async (b) => {
    try {
      const res = await apiRequest(`/api/admin/bookings/${b.id}/confirm`, { method: 'PATCH', auth: 'admin' });
      showFlash('success', res.message);
      loadBookings({ q, status, date });
    } catch (err) {
      showFlash('danger', err.message);
    }
  };

  const handleCancel = async (b) => {
    if (!window.confirm(`Cancel booking ${b.booking_code}?`)) return;
    try {
      const res = await apiRequest(`/api/admin/bookings/${b.id}/cancel`, { method: 'PATCH', auth: 'admin' });
      showFlash('success', res.message);
      loadBookings({ q, status, date });
    } catch (err) {
      showFlash('danger', err.message);
    }
  };

  return (
    <AdminLayout title="Manage Bookings">
      <div className="card" style={{ marginBottom: 20 }}>
        <form onSubmit={handleFilter} className="filter-grid">
          <div className="form-group">
            <label htmlFor="bk_search">Search Code / Customer / Turf</label>
            <input type="text" id="bk_search" className="form-control" value={q} onChange={(e) => setQ(e.target.value)} placeholder="TBS-..., player name, turf..." />
          </div>
          <div className="form-group">
            <label htmlFor="bk_status">Booking Status</label>
            <select id="bk_status" className="form-control" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="bk_date">Booking Date</label>
            <input type="date" id="bk_date" className="form-control" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="filter-actions">
            <button type="submit" className="btn btn-primary">Filter</button>
            <button type="button" onClick={handleReset} className="btn btn-outline">Reset</button>
          </div>
        </form>
      </div>

      <div className="card">
        <div className="card-header-inline">
          <h2>All Turf Bookings ({bookings.length})</h2>
        </div>

        {loading ? (
          <div className="empty-state-compact">Loading bookings...</div>
        ) : bookings.length === 0 ? (
          <div className="empty-state-compact"><p>No matching bookings found.</p></div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Customer</th>
                  <th>Turf &amp; Slot</th>
                  <th>Amount</th>
                  <th>Payment</th>
                  <th>Booking</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td><strong>{b.booking_code}</strong></td>
                    <td>
                      <div>{b.customer_name}</div>
                      <small className="muted-text">{b.customer_phone}</small>
                    </td>
                    <td>
                      <div>{b.turf_name}</div>
                      <small className="muted-text">
                        {formatDateDisplay(b.booking_date)} &bull; {formatTime12h(b.start_time)} - {formatTime12h(b.end_time)}
                      </small>
                    </td>
                    <td><strong>{formatCurrency(b.total_amount)}</strong></td>
                    <td>
                      <PaymentStatusBadge status={b.payment_status} />
                      <div className="muted-text">{b.payment_method || 'Not Selected'}</div>
                    </td>
                    <td><BookingStatusBadge status={b.booking_status} /></td>
                    <td className="table-actions">
                      {b.booking_status === 'Pending' && (
                        <button type="button" onClick={() => handleConfirm(b)} className="btn btn-primary btn-xs">
                          Confirm
                        </button>
                      )}
                      {b.booking_status !== 'Cancelled' && (
                        <button type="button" onClick={() => handleCancel(b)} className="btn btn-danger-outline btn-xs">
                          Cancel
                        </button>
                      )}
                      <Link to={`/booking-confirmation/${b.id}?admin_view=1`} className="btn btn-outline btn-xs">
                        Receipt
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
