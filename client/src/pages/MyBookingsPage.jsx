import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { BookingStatusBadge, PaymentStatusBadge } from '../components/StatusBadge';
import { formatCurrency, formatDateDisplay, formatTime12h } from '../utils/format';

export default function MyBookingsPage() {
  const { showFlash } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const loadBookings = useCallback(async (status = '') => {
    setLoading(true);
    try {
      const qs = status ? `?status=${encodeURIComponent(status)}` : '';
      const res = await apiRequest(`/api/bookings/my${qs}`, { auth: 'user' });
      setBookings(res.bookings || []);
    } catch (err) {
      showFlash('danger', err.message);
    } finally {
      setLoading(false);
    }
  }, [showFlash]);

  useEffect(() => {
    loadBookings(statusFilter);
  }, [statusFilter, loadBookings]);

  const handleCancel = async (booking) => {
    if (!window.confirm(`Cancel booking ${booking.booking_code}? This will immediately release the time slot.`)) {
      return;
    }
    try {
      const res = await apiRequest(`/api/bookings/${booking.id}/cancel`, {
        method: 'PATCH',
        auth: 'user',
      });
      showFlash('success', res.message);
      loadBookings(statusFilter);
    } catch (err) {
      showFlash('danger', err.message);
    }
  };

  return (
    <>
      <section className="page-banner">
        <div className="container banner-flex">
          <div>
            <span className="eyebrow">Booking History</span>
            <h1>My Turf Reservations</h1>
            <p>View upcoming matches, complete pending payments, print receipts, or cancel a reservation.</p>
          </div>
          <Link to="/booking" className="btn btn-primary">+ New Turf Booking</Link>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="filter-pills">
            {['', 'Confirmed', 'Pending', 'Cancelled'].map((st) => (
              <button
                key={st || 'all'}
                type="button"
                className={`pill ${statusFilter === st ? 'active' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {st === '' ? 'All Bookings' : st}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="empty-state">Loading booking history...</div>
          ) : bookings.length === 0 ? (
            <div className="empty-state">
              <h3>No bookings found</h3>
              <p>Ready for a match? Pick an available turf and reserve your slot in seconds.</p>
              <Link to="/booking" className="btn btn-primary">Book a Slot</Link>
            </div>
          ) : (
            <div className="card">
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Booking Code</th>
                      <th>Turf Venue</th>
                      <th>Date &amp; Time Slot</th>
                      <th>Amount</th>
                      <th>Payment</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map((b) => (
                      <tr key={b.id}>
                        <td>
                          <strong>{b.booking_code}</strong>
                          <div className="muted-text">{formatDateDisplay(b.created_at)}</div>
                        </td>
                        <td>
                          <strong>{b.turf_name}</strong>
                          <div className="muted-text">{b.location}</div>
                        </td>
                        <td>
                          <div>{formatDateDisplay(b.booking_date)}</div>
                          <small className="muted-text">
                            {formatTime12h(b.start_time)} - {formatTime12h(b.end_time)} ({b.duration_hours}h)
                          </small>
                        </td>
                        <td><strong>{formatCurrency(b.total_amount)}</strong></td>
                        <td>
                          <PaymentStatusBadge status={b.payment_status} />
                          {b.payment_method && <div className="muted-text">{b.payment_method}</div>}
                        </td>
                        <td><BookingStatusBadge status={b.booking_status} /></td>
                        <td className="table-actions">
                          {b.booking_status !== 'Cancelled' && b.payment_status !== 'Paid' && (
                            <Link to={`/payment/${b.id}`} className="btn btn-primary btn-xs">Pay Now</Link>
                          )}
                          <Link to={`/booking-confirmation/${b.id}`} className="btn btn-outline btn-xs">Receipt</Link>
                          {b.booking_status !== 'Cancelled' && (
                            <button type="button" onClick={() => handleCancel(b)} className="btn btn-danger-outline btn-xs">
                              Cancel
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
