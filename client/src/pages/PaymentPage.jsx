import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { PaymentStatusBadge } from '../components/StatusBadge';
import { formatCurrency, formatDateDisplay, formatTime12h } from '../utils/format';

export default function PaymentPage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { showFlash } = useAuth();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [method, setMethod] = useState('UPI');
  const [upiId, setUpiId] = useState('player@oksbi');
  const [cardHolder, setCardHolder] = useState('');
  const [cardLast4, setCardLast4] = useState('4242');
  const [simOutcome, setSimOutcome] = useState('success');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiRequest(`/api/bookings/${bookingId}`, { auth: 'user' })
      .then((res) => {
        const b = res.booking;
        if (b.booking_status === 'Cancelled' || b.payment_status === 'Paid') {
          navigate(`/booking-confirmation/${bookingId}`, { replace: true });
          return;
        }
        setBooking(b);
        setCardHolder(b.customer_name || '');
      })
      .catch((err) => {
        showFlash('danger', err.message);
        navigate('/my-bookings', { replace: true });
      })
      .finally(() => setLoading(false));
  }, [bookingId, navigate, showFlash]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest('/api/payments/checkout', {
        method: 'POST',
        auth: 'user',
        body: {
          booking_id: Number(bookingId),
          payment_method: method,
          upi_id: upiId,
          card_holder: cardHolder,
          card_last4: cardLast4,
          sim_outcome: simOutcome,
        },
      });
      showFlash(method === 'Cash' ? 'info' : 'success', res.message);
      navigate(`/booking-confirmation/${bookingId}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="container section"><div className="empty-state">Loading payment checkout...</div></div>;
  if (!booking) return null;

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <span className="eyebrow">Simulated Academic Payment Gateway</span>
          <h1>Complete Booking Payment</h1>
          <p>Booking Code: <strong>{booking.booking_code}</strong> &bull; Choose UPI, Cash at Venue, or Online Simulation.</p>
        </div>
      </section>

      <section className="section">
        <div className="container payment-layout">
          <div className="card">
            <div className="sim-notice">
              <strong>Academic Payment Simulation Notice:</strong> This payment interface simulates UPI, Cash, and Online
              payment workflows inside MySQL for academic demonstration. No real money is debited.
            </div>

            {error && <div className="alert alert-danger" style={{ marginTop: 16 }}><span>{error}</span></div>}

            <form onSubmit={handleSubmit} style={{ marginTop: 20 }}>
              <div className="payment-tabs">
                <button type="button" className={`pay-tab ${method === 'UPI' ? 'active' : ''}`} onClick={() => setMethod('UPI')}>
                  <strong>UPI Payment</strong>
                  <small>GPay / PhonePe / Paytm</small>
                </button>
                <button type="button" className={`pay-tab ${method === 'Online Simulation' ? 'active' : ''}`} onClick={() => setMethod('Online Simulation')}>
                  <strong>Online Payment</strong>
                  <small>Card / NetBanking Sim</small>
                </button>
                <button type="button" className={`pay-tab ${method === 'Cash' ? 'active' : ''}`} onClick={() => setMethod('Cash')}>
                  <strong>Cash at Venue</strong>
                  <small>Pay on arrival</small>
                </button>
              </div>

              {method === 'UPI' && (
                <div className="pay-panel">
                  <div className="upi-box">
                    <div className="sim-qr" aria-hidden="true">
                      <div className="sim-qr-grid" />
                      <span>SIMULATED UPI QR</span>
                    </div>
                    <div className="upi-fields">
                      <div className="form-group">
                        <label htmlFor="upi_id">Enter Your UPI ID</label>
                        <input
                          type="text"
                          id="upi_id"
                          className="form-control"
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                          placeholder="yourname@oksbi"
                          required
                        />
                        <small className="muted-text">
                          Quick fill:{' '}
                          <button type="button" className="chip-btn" onClick={() => setUpiId('arjun@oksbi')}>@oksbi</button>
                          <button type="button" className="chip-btn" onClick={() => setUpiId('player@ybl')}>@ybl</button>
                          <button type="button" className="chip-btn" onClick={() => setUpiId('match@paytm')}>@paytm</button>
                        </small>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {method === 'Online Simulation' && (
                <div className="pay-panel">
                  <div className="form-row-2">
                    <div className="form-group">
                      <label htmlFor="card_holder">Card / Account Holder Name</label>
                      <input type="text" id="card_holder" className="form-control" value={cardHolder} onChange={(e) => setCardHolder(e.target.value)} required />
                    </div>
                    <div className="form-group">
                      <label htmlFor="card_last4">Simulated Card Last 4 Digits</label>
                      <input type="text" id="card_last4" className="form-control" value={cardLast4} maxLength={4} onChange={(e) => setCardLast4(e.target.value)} required />
                    </div>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label htmlFor="sim_outcome">Simulation Result (For Academic Testing)</label>
                    <select id="sim_outcome" className="form-control" value={simOutcome} onChange={(e) => setSimOutcome(e.target.value)}>
                      <option value="success">Simulate Payment Success (Confirmed + Paid)</option>
                      <option value="failed">Simulate Payment Failure (Test Error Handling)</option>
                    </select>
                  </div>
                </div>
              )}

              {method === 'Cash' && (
                <div className="pay-panel">
                  <h3>Pay Cash at Turf Reception</h3>
                  <p style={{ marginBottom: 0 }}>
                    Your time slot will remain reserved with <strong>Pending Payment</strong> status. Pay{' '}
                    <strong>{formatCurrency(booking.total_amount)}</strong> at the venue counter 15 minutes before kickoff so
                    the administrator can verify and confirm your match.
                  </p>
                </div>
              )}

              <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
                {submitting ? 'Processing Simulation...' : `Complete ${formatCurrency(booking.total_amount)} Payment`}
              </button>
            </form>
          </div>

          <aside className="card sticky-card summary-card">
            <span className="eyebrow">Order Details</span>
            <h3>{booking.turf_name}</h3>
            <p className="muted-text">{booking.location}</p>

            <div className="summary-rows">
              <div className="summary-row">
                <span>Booking Code</span>
                <strong>{booking.booking_code}</strong>
              </div>
              <div className="summary-row">
                <span>Date</span>
                <strong>{formatDateDisplay(booking.booking_date)}</strong>
              </div>
              <div className="summary-row">
                <span>Time Slot</span>
                <strong>{formatTime12h(booking.start_time)} - {formatTime12h(booking.end_time)}</strong>
              </div>
              <div className="summary-row">
                <span>Duration</span>
                <strong>{booking.duration_hours} Hour{booking.duration_hours > 1 ? 's' : ''}</strong>
              </div>
              <div className="summary-row">
                <span>Current Payment Status</span>
                <PaymentStatusBadge status={booking.payment_status} />
              </div>
              <div className="summary-row summary-total">
                <span>Payable Amount</span>
                <strong>{formatCurrency(booking.total_amount)}</strong>
              </div>
            </div>

            <Link to="/my-bookings" className="btn btn-outline btn-block btn-sm" style={{ marginTop: 10 }}>
              View My Bookings
            </Link>
          </aside>
        </div>
      </section>
    </>
  );
}
