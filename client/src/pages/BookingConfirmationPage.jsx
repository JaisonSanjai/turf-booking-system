import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { BookingStatusBadge, PaymentStatusBadge } from '../components/StatusBadge';
import { formatCurrency, formatDateDisplay, formatDateTimeDisplay, formatTime12h } from '../utils/format';

export default function BookingConfirmationPage() {
  const { bookingId } = useParams();
  const [searchParams] = useSearchParams();
  const isAdminView = searchParams.get('admin_view') === '1';
  const { isAdminLoggedIn, showFlash } = useAuth();
  const navigate = useNavigate();

  const [booking, setBooking] = useState(null);
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const authMode = isAdminView && isAdminLoggedIn ? 'admin' : 'either';
    apiRequest(`/api/bookings/${bookingId}`, { auth: authMode })
      .then((res) => {
        setBooking(res.booking);
        setPayment(res.payment);
      })
      .catch((err) => {
        showFlash('warning', err.message);
        navigate(isAdminView ? '/admin/bookings' : '/my-bookings', { replace: true });
      })
      .finally(() => setLoading(false));
  }, [bookingId, isAdminView, isAdminLoggedIn, navigate, showFlash]);

  if (loading) return <div className="container section"><div className="empty-state">Loading receipt...</div></div>;
  if (!booking) return null;

  return (
    <>
      <section className="page-banner no-print">
        <div className="container banner-flex">
          <div>
            <span className="eyebrow">Booking Receipt</span>
            <h1>Confirmation #{booking.booking_code}</h1>
            <p>Keep this receipt handy when arriving at the turf venue.</p>
          </div>
          <div className="banner-actions">
            <button type="button" onClick={() => window.print()} className="btn btn-primary">Print Receipt</button>
            {booking.booking_status !== 'Cancelled' && booking.payment_status !== 'Paid' && !isAdminView && (
              <Link to={`/payment/${booking.id}`} className="btn btn-outline">Complete Payment</Link>
            )}
            <Link to={isAdminView ? '/admin/bookings' : '/my-bookings'} className="btn btn-outline">
              Back to Bookings
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="card receipt-card">
            <div className="receipt-header">
              <div className="brand-text">
                <strong>TurfArena &mdash; Turf Booking System</strong>
                <small>Official Digital Slot Confirmation Receipt</small>
              </div>
              <div className="receipt-badges">
                <div>Booking: <BookingStatusBadge status={booking.booking_status} /></div>
                <div>Payment: <PaymentStatusBadge status={booking.payment_status} /></div>
              </div>
            </div>

            <div className="receipt-meta-grid">
              <div className="receipt-box">
                <span className="spec-label">Booking Reference</span>
                <strong>{booking.booking_code}</strong>
                <small>Booked on {formatDateTimeDisplay(booking.created_at)}</small>
              </div>
              <div className="receipt-box">
                <span className="spec-label">Customer Details</span>
                <strong>{booking.customer_name}</strong>
                <small>{booking.customer_phone} &bull; {booking.customer_email}</small>
                {booking.team_name && <small>Team: {booking.team_name}</small>}
              </div>
              <div className="receipt-box">
                <span className="spec-label">Payment Transaction</span>
                <strong>{payment ? payment.transaction_ref : 'Not Initiated'}</strong>
                <small>Method: {payment ? payment.payment_method : 'Pending'}</small>
                {payment?.upi_id && <small>UPI ID: {payment.upi_id}</small>}
              </div>
            </div>

            <div className="table-responsive" style={{ marginTop: 24 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Turf Venue</th>
                    <th>Match Date</th>
                    <th>Time Slot</th>
                    <th>Duration</th>
                    <th>Rate / Hr</th>
                    <th>Total Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <strong>{booking.turf_name}</strong>
                      <div className="muted-text">{booking.address}</div>
                    </td>
                    <td>{formatDateDisplay(booking.booking_date)}</td>
                    <td>{formatTime12h(booking.start_time)} - {formatTime12h(booking.end_time)}</td>
                    <td>{booking.duration_hours} Hour{booking.duration_hours > 1 ? 's' : ''}</td>
                    <td>{formatCurrency(booking.price_per_hour)}</td>
                    <td><strong>{formatCurrency(booking.total_amount)}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>

            {booking.notes && (
              <div className="receipt-notes">
                <strong>Match Notes:</strong> {booking.notes}
              </div>
            )}

            <div className="receipt-footer">
              <p>Note: Please report at the venue 10 minutes prior to your scheduled slot. Simulated academic payment gateway receipt.</p>
              <div className="no-print btn-row">
                <button type="button" onClick={() => window.print()} className="btn btn-primary btn-sm">Print / Save PDF</button>
                <Link to="/booking" className="btn btn-outline btn-sm">Book Another Slot</Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
