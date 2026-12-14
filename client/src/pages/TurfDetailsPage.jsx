import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../services/api';
import {
  addDays,
  formatCurrency,
  formatTime12h,
  getTodayIST,
  parseFacilities,
  turfImageUrl,
} from '../utils/format';

export default function TurfDetailsPage() {
  const { id } = useParams();
  const today = getTodayIST();
  const maxDate = addDays(today, 60);

  const [turf, setTurf] = useState(null);
  const [selectedDate, setSelectedDate] = useState(today);
  const [slots, setSlots] = useState([]);
  const [maintenance, setMaintenance] = useState(false);
  const [loading, setLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest(`/api/turfs/${id}`)
      .then((res) => setTurf(res.turf))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!id) return;
    setSlotsLoading(true);
    apiRequest(`/api/turfs/${id}/slots?date=${encodeURIComponent(selectedDate)}&duration=1`)
      .then((res) => {
        setSlots(res.slots || []);
        setMaintenance(Boolean(res.maintenance));
      })
      .catch(() => setSlots([]))
      .finally(() => setSlotsLoading(false));
  }, [id, selectedDate]);

  if (loading) return <div className="container section"><div className="empty-state">Loading turf details...</div></div>;
  if (error || !turf) {
    return (
      <div className="container section">
        <div className="empty-state">
          <h3>Turf Not Found</h3>
          <p>{error || 'The requested turf does not exist.'}</p>
          <Link to="/turfs" className="btn btn-primary">Back to Turfs</Link>
        </div>
      </div>
    );
  }

  const facilities = parseFacilities(turf.facilities);

  return (
    <>
      <section className="page-banner">
        <div className="container banner-flex">
          <div>
            <Link to="/turfs" className="back-link">&larr; Back to All Turfs</Link>
            <h1>{turf.turf_name}</h1>
            <p>{turf.location} &bull; {turf.sport_type}</p>
          </div>
          <div className="banner-price-tag">
            <span>Hourly Rate</span>
            <strong>{formatCurrency(turf.price_per_hour)}</strong>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container turf-details-layout">
          <div className="turf-details-main">
            <div className="turf-hero-image-card">
              <img src={turfImageUrl(turf.image_path)} alt={turf.turf_name} />
              <span className="sport-tag">{turf.sport_type}</span>
            </div>

            <div className="card">
              <h2>About This Arena</h2>
              <p>{turf.description}</p>

              <div className="spec-grid">
                <div className="spec-item">
                  <span className="spec-label">Surface Type</span>
                  <strong>{turf.surface_type}</strong>
                </div>
                <div className="spec-item">
                  <span className="spec-label">Field Dimensions</span>
                  <strong>{turf.dimensions}</strong>
                </div>
                <div className="spec-item">
                  <span className="spec-label">Operating Hours</span>
                  <strong>{formatTime12h(turf.open_time)} - {formatTime12h(turf.close_time)}</strong>
                </div>
                <div className="spec-item">
                  <span className="spec-label">Venue Status</span>
                  <strong>{turf.status === 'available' ? 'Open for Booking' : 'Under Maintenance'}</strong>
                </div>
              </div>

              <h3>Full Address</h3>
              <p className="muted-text">{turf.address}</p>

              <h3>Included Facilities</h3>
              <div className="facility-chips">
                {facilities.map((fac) => (
                  <span className="chip chip-emerald" key={fac}>{fac}</span>
                ))}
              </div>
            </div>
          </div>

          <aside className="turf-details-sidebar">
            <div className="card sticky-card">
              <div className="card-header-inline">
                <h2>Live Slot Availability</h2>
                <span className="live-dot-badge">Real-Time</span>
              </div>
              <p className="muted-text">Pick a date below to see open hourly slots. Click any green slot to proceed to booking.</p>

              <div className="form-group">
                <label htmlFor="preview_date">Select Date</label>
                <input
                  type="date"
                  id="preview_date"
                  className="form-control"
                  value={selectedDate}
                  min={today}
                  max={maxDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                />
              </div>

              <div className="slot-legend">
                <span><i className="dot dot-available" /> Available</span>
                <span><i className="dot dot-booked" /> Booked</span>
                <span><i className="dot dot-past" /> Passed</span>
              </div>

              <div className="slot-preview-grid">
                {slotsLoading ? (
                  <div className="muted-text">Refreshing live slots...</div>
                ) : maintenance ? (
                  <div className="alert alert-danger">This turf is currently under maintenance.</div>
                ) : slots.length === 0 ? (
                  <div className="alert alert-warning">No time slots configured for this turf.</div>
                ) : (
                  slots.map((slot) =>
                    slot.is_bookable ? (
                      <Link
                        key={slot.id}
                        className="slot-chip slot-available"
                        to={`/booking?turf_id=${turf.id}&date=${selectedDate}&slot_id=${slot.id}`}
                      >
                        <span>{slot.slot_label}</span>
                        <small>Available</small>
                      </Link>
                    ) : (
                      <span key={slot.id} className={`slot-chip slot-${slot.availability}`} title={slot.reason}>
                        <span>{slot.slot_label}</span>
                        <small>
                          {slot.availability === 'booked' ? 'Booked' : slot.availability === 'past' ? 'Passed' : 'Closed'}
                        </small>
                      </span>
                    )
                  )
                )}
              </div>

              {turf.status === 'available' && (
                <Link
                  to={`/booking?turf_id=${turf.id}&date=${selectedDate}`}
                  className="btn btn-primary btn-block btn-lg"
                  style={{ marginTop: 16 }}
                >
                  Proceed to Full Booking
                </Link>
              )}
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
