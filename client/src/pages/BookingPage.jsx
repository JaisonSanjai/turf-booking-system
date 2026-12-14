import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { addDays, formatCurrency, formatDateDisplay, getTodayIST, turfImageUrl } from '../utils/format';

export default function BookingPage() {
  const { user, showFlash } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const today = getTodayIST();
  const maxDate = addDays(today, 60);

  const initDate = searchParams.get('date');
  const validInitDate = initDate && initDate >= today && initDate <= maxDate ? initDate : today;
  const initDuration = Math.max(1, Math.min(4, Number(searchParams.get('duration') || 1)));
  const initSlotId = Number(searchParams.get('slot_id') || 0);

  const [turfs, setTurfs] = useState([]);
  const [turfId, setTurfId] = useState(Number(searchParams.get('turf_id') || 0));
  const [bookingDate, setBookingDate] = useState(validInitDate);
  const [duration, setDuration] = useState(initDuration);
  const [selectedSlotId, setSelectedSlotId] = useState(initSlotId);

  const [slots, setSlots] = useState([]);
  const [syncText, setSyncText] = useState('Live Synced');
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [customerName, setCustomerName] = useState(user?.full_name || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [teamName, setTeamName] = useState('');
  const [notes, setNotes] = useState('');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiRequest('/api/turfs')
      .then((res) => {
        const list = res.turfs || [];
        setTurfs(list);
        if (list.length > 0) {
          setTurfId((prev) => (prev && list.some((t) => Number(t.id) === prev) ? prev : Number(list[0].id)));
        }
      })
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!turfId) return;
    setLoadingSlots(true);
    setSyncText('Checking MySQL...');
    apiRequest(`/api/turfs/${turfId}/slots?date=${encodeURIComponent(bookingDate)}&duration=${duration}`)
      .then((res) => {
        const list = res.slots || [];
        setSlots(list);
        setSelectedSlotId((prev) => {
          const stillBookable = list.find((s) => s.id === prev && s.is_bookable);
          return stillBookable ? prev : 0;
        });
        setSyncText('Live Synced');
      })
      .catch(() => {
        setSlots([]);
        setSyncText('Sync Error');
      })
      .finally(() => setLoadingSlots(false));
  }, [turfId, bookingDate, duration]);

  const activeTurf = turfs.find((t) => Number(t.id) === Number(turfId)) || null;
  const selectedSlot = slots.find((s) => s.id === selectedSlotId) || null;
  const hourlyPrice = Number(activeTurf?.price_per_hour || 0);
  const totalAmount = hourlyPrice * duration;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!selectedSlotId) {
      return setError('Please select an available green time slot before confirming your booking.');
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/api/bookings', {
        method: 'POST',
        auth: 'user',
        body: {
          turf_id: turfId,
          booking_date: bookingDate,
          slot_id: selectedSlotId,
          duration_hours: duration,
          customer_name: customerName,
          customer_phone: customerPhone,
          customer_email: customerEmail,
          team_name: teamName,
          notes,
        },
      });
      showFlash('success', res.message);
      navigate(`/payment/${res.booking_id}`);
    } catch (err) {
      setError(err.message);
      // Re-sync live slots in case someone else just booked the slot
      apiRequest(`/api/turfs/${turfId}/slots?date=${encodeURIComponent(bookingDate)}&duration=${duration}`)
        .then((r) => setSlots(r.slots || []))
        .catch(() => {});
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <span className="eyebrow">Real-Time Reservation</span>
          <h1>Book Your Sports Turf</h1>
          <p>Select your arena, date, playing duration, and an available live slot. Total price updates automatically.</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {error && <div className="alert alert-danger" style={{ marginBottom: 24 }}><span>{error}</span></div>}

          <form onSubmit={handleSubmit} className="booking-layout">
            <div className="booking-main-col">
              <div className="card">
                <div className="step-heading">
                  <span className="step-badge">1</span>
                  <div>
                    <h2>Choose Turf, Date &amp; Duration</h2>
                    <p className="muted-text">Real-time MySQL slots refresh immediately when you change turf, date, or duration.</p>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="booking_turf_id">Select Turf Arena</label>
                  <select
                    id="booking_turf_id"
                    className="form-control"
                    value={turfId}
                    onChange={(e) => {
                      setTurfId(Number(e.target.value));
                      setSelectedSlotId(0);
                    }}
                    required
                  >
                    {turfs.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.turf_name} — {t.location} ({formatCurrency(t.price_per_hour)}/hr)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label htmlFor="booking_date">Booking Date</label>
                    <input
                      type="date"
                      id="booking_date"
                      className="form-control"
                      value={bookingDate}
                      min={today}
                      max={maxDate}
                      onChange={(e) => {
                        setBookingDate(e.target.value);
                        setSelectedSlotId(0);
                      }}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="duration_hours">Playing Duration</label>
                    <select
                      id="duration_hours"
                      className="form-control"
                      value={duration}
                      onChange={(e) => {
                        setDuration(Number(e.target.value));
                        setSelectedSlotId(0);
                      }}
                    >
                      {[1, 2, 3, 4].map((d) => (
                        <option key={d} value={d}>{d} Hour{d > 1 ? 's' : ''}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-header-inline">
                  <div className="step-heading" style={{ marginBottom: 0 }}>
                    <span className="step-badge">2</span>
                    <div>
                      <h2>Select Available Time Slot</h2>
                      <p className="muted-text">Green slots are open; red slots are already reserved in MySQL.</p>
                    </div>
                  </div>
                  <span className="live-dot-badge">{syncText}</span>
                </div>

                <div className="slot-legend">
                  <span><i className="dot dot-available" /> Available</span>
                  <span><i className="dot dot-selected" /> Selected</span>
                  <span><i className="dot dot-booked" /> Booked</span>
                  <span><i className="dot dot-past" /> Unavailable / Passed</span>
                </div>

                {loadingSlots ? (
                  <div className="muted-text">Loading live slots from MySQL...</div>
                ) : slots.length === 0 ? (
                  <div className="alert alert-warning">No active slots found for this turf and date.</div>
                ) : (
                  <div className="slot-selector-grid">
                    {slots.map((slot) => {
                      const isSelected = slot.is_bookable && slot.id === selectedSlotId;
                      let statusText = 'Disabled';
                      if (slot.availability === 'available') statusText = `Open (${slot.range_label})`;
                      else if (slot.availability === 'booked') statusText = 'Booked';
                      else if (slot.availability === 'past') statusText = 'Passed';
                      else if (slot.availability === 'insufficient') statusText = 'Overlap / Closes';

                      return (
                        <button
                          key={slot.id}
                          type="button"
                          className={`slot-btn slot-${slot.availability}${isSelected ? ' is-selected' : ''}`}
                          disabled={!slot.is_bookable}
                          title={slot.reason}
                          onClick={() => setSelectedSlotId(slot.id)}
                        >
                          <strong>{slot.slot_label}</strong>
                          <span>{statusText}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="card">
                <div className="step-heading">
                  <span className="step-badge">3</span>
                  <div>
                    <h2>Customer &amp; Match Details</h2>
                    <p className="muted-text">Confirm player contact information for your booking receipt.</p>
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label htmlFor="customer_name">Player / Contact Name</label>
                    <input type="text" id="customer_name" className="form-control" value={customerName} onChange={(e) => setCustomerName(e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="customer_phone">Phone Number</label>
                    <input type="tel" id="customer_phone" className="form-control" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} required />
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label htmlFor="customer_email">Email Address</label>
                    <input type="email" id="customer_email" className="form-control" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="team_name">Team Name (Optional)</label>
                    <input type="text" id="team_name" className="form-control" value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="e.g. Trichy Strikers" />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="notes">Special Requests / Notes (Optional)</label>
                  <textarea id="notes" rows="2" className="form-control" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Need extra bibs, football, or cricket stumps?" />
                </div>
              </div>
            </div>

            <aside className="booking-summary-col">
              <div className="card sticky-card summary-card">
                {activeTurf && (
                  <img src={turfImageUrl(activeTurf.image_path)} alt={activeTurf.turf_name} className="summary-thumb" />
                )}
                <span className="eyebrow">Booking Summary</span>
                <h3>{activeTurf?.turf_name || 'Select a Turf'}</h3>
                <p className="muted-text">{activeTurf?.location || ''}</p>

                <div className="summary-rows">
                  <div className="summary-row">
                    <span>Date</span>
                    <strong>{formatDateDisplay(bookingDate)}</strong>
                  </div>
                  <div className="summary-row">
                    <span>Selected Slot</span>
                    <strong>{selectedSlot ? selectedSlot.range_label : 'Select a slot'}</strong>
                  </div>
                  <div className="summary-row">
                    <span>Duration</span>
                    <strong>{duration} Hour{duration > 1 ? 's' : ''}</strong>
                  </div>
                  <div className="summary-row">
                    <span>Price per Hour</span>
                    <strong>{formatCurrency(hourlyPrice)}</strong>
                  </div>
                  <div className="summary-row summary-total">
                    <span>Total Payable</span>
                    <strong>{formatCurrency(totalAmount)}</strong>
                  </div>
                </div>

                <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={submitting || !activeTurf}>
                  {submitting ? 'Locking Slot...' : 'Confirm Booking & Proceed to Pay'}
                </button>
                <p className="form-hint">
                  Clicking confirm locks your slot in MySQL immediately and opens the payment options page.
                </p>
              </div>
            </aside>
          </form>
        </div>
      </section>
    </>
  );
}
