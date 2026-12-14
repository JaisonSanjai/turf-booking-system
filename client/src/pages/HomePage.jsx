import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../services/api';
import TurfCard from '../components/TurfCard';
import { addDays, formatCurrency, getTodayIST } from '../utils/format';

export default function HomePage() {
  const navigate = useNavigate();
  const today = getTodayIST();
  const maxDate = addDays(today, 60);

  const [turfs, setTurfs] = useState([]);
  const [stats, setStats] = useState({ total_turfs: 4, total_slots: 68, confirmed_bookings: 2 });
  const [loading, setLoading] = useState(true);

  const [quickTurfId, setQuickTurfId] = useState('');
  const [quickDate, setQuickDate] = useState(today);
  const [quickDuration, setQuickDuration] = useState('1');

  useEffect(() => {
    apiRequest('/api/turfs')
      .then((res) => {
        setTurfs(res.turfs || []);
        if (res.stats) setStats(res.stats);
        if (res.turfs?.length > 0) {
          setQuickTurfId(String(res.turfs[0].id));
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleQuickBook = (e) => {
    e.preventDefault();
    const params = new URLSearchParams({
      turf_id: quickTurfId,
      date: quickDate,
      duration: quickDuration,
    });
    navigate(`/booking?${params.toString()}`);
  };

  return (
    <>
      {/* 2. HERO SECTION */}
      <section className="hero-section">
        <div className="hero-bg" style={{ backgroundImage: "url('/assets/images/hero-turf.jpg')" }} />
        <div className="hero-overlay" />
        <div className="container hero-content">
          <div className="hero-text">
            <span className="hero-badge">24/7 Real-Time Turf Slot Reservation</span>
            <h1>
              Play Under Lights.
              <br />
              <span className="text-gradient">Book Your Turf</span> in Seconds.
            </h1>
            <p className="hero-subtitle">
              Say goodbye to phone calls, manual registers, and double-booking confusion. Browse premium
              FIFA-grade football and box cricket turfs, check live MySQL slot availability, pay seamlessly,
              and get instant booking receipts.
            </p>
            <div className="hero-cta-group">
              <Link to="/booking" className="btn btn-primary btn-lg">
                Book a Slot Now
              </Link>
              <Link to="/turfs" className="btn btn-outline-light btn-lg">
                Explore All Turfs
              </Link>
            </div>
            <div className="hero-stats">
              <div className="hero-stat-item">
                <strong>{Number(stats.total_turfs || 0)}+</strong>
                <span>Verified Turfs</span>
              </div>
              <div className="hero-stat-item">
                <strong>{Number(stats.total_slots || 0)}</strong>
                <span>Daily Time Slots</span>
              </div>
              <div className="hero-stat-item">
                <strong>{Number(stats.confirmed_bookings || 0) + 120}+</strong>
                <span>Matches Played</span>
              </div>
              <div className="hero-stat-item">
                <strong>Zero</strong>
                <span>Double Bookings</span>
              </div>
            </div>
          </div>

          {/* 3. BOOK YOUR TURF SECTION */}
          <div className="hero-quick-book" id="book-your-turf">
            <div className="card glass-card">
              <div className="card-header-inline">
                <div>
                  <span className="eyebrow">Instant Slot Check</span>
                  <h2>Book Your Turf</h2>
                </div>
                <span className="live-dot-badge">Live Slots</span>
              </div>

              <form onSubmit={handleQuickBook} className="quick-book-form">
                <div className="form-group">
                  <label htmlFor="quick_turf_id">Select Sports Turf</label>
                  <select
                    id="quick_turf_id"
                    className="form-control"
                    value={quickTurfId}
                    onChange={(e) => setQuickTurfId(e.target.value)}
                    required
                  >
                    {turfs.length === 0 ? (
                      <option value="">Loading turfs...</option>
                    ) : (
                      turfs.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.turf_name} ({formatCurrency(t.price_per_hour)}/hr)
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label htmlFor="quick_date">Preferred Date</label>
                    <input
                      type="date"
                      id="quick_date"
                      className="form-control"
                      value={quickDate}
                      min={today}
                      max={maxDate}
                      onChange={(e) => setQuickDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="quick_duration">Playing Duration</label>
                    <select
                      id="quick_duration"
                      className="form-control"
                      value={quickDuration}
                      onChange={(e) => setQuickDuration(e.target.value)}
                    >
                      <option value="1">1 Hour</option>
                      <option value="2">2 Hours</option>
                      <option value="3">3 Hours</option>
                    </select>
                  </div>
                </div>

                <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={turfs.length === 0}>
                  Check Available Slots &rarr;
                </button>
                <p className="form-hint">
                  Real-time MySQL lock ensures once a slot is booked, nobody else can reserve it.
                </p>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* 4. AVAILABLE TURFS */}
      <section className="section" id="available-turfs">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Featured Venues</span>
              <h2>Available Sports Turfs</h2>
              <p>
                Top-rated football, futsal, and box cricket arenas with transparent hourly pricing and
                floodlight readiness.
              </p>
            </div>
            <Link to="/turfs" className="btn btn-outline">
              View All Turfs
            </Link>
          </div>

          {loading ? (
            <div className="empty-state">Loading available turfs...</div>
          ) : turfs.length === 0 ? (
            <div className="empty-state">
              <h3>No Turfs Available Right Now</h3>
              <p>Check back soon or log in as Admin to add new turf grounds.</p>
            </div>
          ) : (
            <div className="turf-grid">
              {turfs.slice(0, 6).map((turf) => (
                <TurfCard key={turf.id} turf={turf} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. WHY CHOOSE US */}
      <section className="section section-alt" id="why-choose-us">
        <div className="container">
          <div className="section-header centered">
            <span className="eyebrow">Proposed System Advantages</span>
            <h2>Why Choose Our Turf Booking System?</h2>
            <p>
              Replacing slow phone calls, WhatsApp messages, and error-prone manual registers with
              automated digital scheduling.
            </p>
          </div>

          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">24/7</div>
              <h3>Online Booking Available 24/7</h3>
              <p>Reserve any preferred turf round the clock from desktop or mobile without waiting for owner replies.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">LIVE</div>
              <h3>Real-Time Slot Availability</h3>
              <p>Live MySQL slot queries reflect booked, past, and open hours instantaneously before you confirm.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">LOCK</div>
              <h3>Prevents Double Bookings</h3>
              <p>Database unique constraints and atomic transactions guarantee no two players ever book the same slot.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">PAY</div>
              <h3>Flexible Payment Simulation</h3>
              <p>Supports simulated UPI, Online Card/NetBanking, and Cash at Venue with instant transaction references.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">DASH</div>
              <h3>Easy Booking Management</h3>
              <p>Players can view booking history, download receipts, or cancel slots; admins manage everything centrally.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">RPT</div>
              <h3>Automatic Report Generation</h3>
              <p>Zero paperwork—admins can generate revenue summaries, date-range reports, and printable CSV exports anytime.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. FACILITIES */}
      <section className="section" id="facilities">
        <div className="container">
          <div className="section-header centered">
            <span className="eyebrow">World-Class Amenities</span>
            <h2>Built for Competitive &amp; Casual Matches</h2>
            <p>Every partner turf venue is equipped with player-first infrastructure for day and late-night games.</p>
          </div>

          <div className="facilities-showcase">
            <div className="facility-box">
              <span className="facility-num">01</span>
              <h3>Anti-Glare LED Floodlights</h3>
              <p>High-lumen stadium lighting ensuring crystal-clear night visibility up to 11:00 PM.</p>
            </div>
            <div className="facility-box">
              <span className="facility-num">02</span>
              <h3>FIFA-Grade Shock Turf</h3>
              <p>Cushioned artificial turf fibers designed to reduce knee strain and maximize ball control.</p>
            </div>
            <div className="facility-box">
              <span className="facility-num">03</span>
              <h3>Changing Rooms &amp; Showers</h3>
              <p>Hygienic locker rooms, washrooms, and fresh RO drinking water stations at every arena.</p>
            </div>
            <div className="facility-box">
              <span className="facility-num">04</span>
              <h3>Parking &amp; First Aid</h3>
              <p>Dedicated two-wheeler and four-wheeler parking with CCTV coverage and stocked first-aid kits.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 7. CONTACT SECTION */}
      <section className="section section-alt" id="contact">
        <div className="container contact-grid">
          <div className="contact-info-panel">
            <span className="eyebrow">Get In Touch</span>
            <h2>Venue Support &amp; Tournament Enquiries</h2>
            <p>
              Need help with bulk corporate tournament bookings, college leagues, or slot inquiries?
              Reach out to our Tiruchirappalli turf desk or jump straight into booking online.
            </p>
            <div className="contact-cards">
              <div className="contact-mini">
                <strong>Arena Location</strong>
                <span>Chathiram Bus Stand &amp; Thillai Nagar, Tiruchirappalli - 620 002</span>
              </div>
              <div className="contact-mini">
                <strong>Booking Helpline</strong>
                <span>+91 98765 43210 (06:00 AM - 11:00 PM)</span>
              </div>
              <div className="contact-mini">
                <strong>Support Email</strong>
                <span>support@turfbookingsystem.local</span>
              </div>
            </div>
          </div>

          <div className="card project-info-card">
            <span className="eyebrow">Academic Project Specification</span>
            <h3>Turf Booking System</h3>
            <p>
              Developed for <strong>Department of B.Voc (SD &amp; SA)</strong>, St. Joseph&apos;s College
              (Autonomous), Tiruchirappalli - 620 002 (Reg No: <code>25USS122</code>, Class:{' '}
              <code>II B.Voc (SD &amp; SA)</code>).
            </p>
            <ul className="check-list">
              <li>React.js SPA Frontend with Responsive Mobile/Desktop UI</li>
              <li>Node.js &amp; Express REST API with JWT &amp; Bcrypt Security</li>
              <li>MySQL Relational Database (6 Normalized Tables)</li>
              <li>Real-Time Slot Availability &amp; Admin Analytics Reports</li>
            </ul>
            <div className="btn-row">
              <Link to="/register" className="btn btn-primary">Create Player Account</Link>
              <Link to="/admin/login" className="btn btn-outline">Admin Console</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
