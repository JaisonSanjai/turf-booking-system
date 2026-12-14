<?php
$pageTitle = 'Home - Book Sports Turfs Online';
$activePage = 'home';
require_once __DIR__ . '/includes/header.php';

$conn = db();

// Fetch available turfs for display and quick booking dropdown
$turfsRes = $conn->query("SELECT * FROM turfs WHERE status = 'available' ORDER BY id ASC");
$availableTurfs = $turfsRes->fetch_all(MYSQLI_ASSOC);

// Fetch aggregate counts for hero metrics
$statsRes = $conn->query("
    SELECT
        (SELECT COUNT(*) FROM turfs WHERE status = 'available') AS total_turfs,
        (SELECT COUNT(*) FROM turf_slots WHERE is_active = 1) AS total_slots,
        (SELECT COUNT(*) FROM bookings WHERE booking_status = 'Confirmed') AS confirmed_bookings,
        (SELECT COUNT(*) FROM users WHERE status = 'active') AS total_players
");
$siteStats = $statsRes->fetch_assoc() ?: ['total_turfs' => 0, 'total_slots' => 0, 'confirmed_bookings' => 0, 'total_players' => 0];
$todayDate = date('Y-m-d');
$maxDate = date('Y-m-d', strtotime('+60 days'));
?>

<!-- 2. HERO SECTION -->
<section class="hero-section">
    <div class="hero-bg" style="background-image: url('<?= e(app_url('assets/images/hero-turf.jpg')) ?>');"></div>
    <div class="hero-overlay"></div>
    <div class="container hero-content">
        <div class="hero-text">
            <span class="hero-badge">24/7 Real-Time Turf Slot Reservation</span>
            <h1>Play Under Lights.<br><span class="text-gradient">Book Your Turf</span> in Seconds.</h1>
            <p class="hero-subtitle">
                Say goodbye to phone calls, manual registers, and double-booking confusion. Browse premium FIFA-grade football and box cricket turfs, check live MySQL slot availability, pay seamlessly, and get instant booking receipts.
            </p>
            <div class="hero-cta-group">
                <a href="<?= e(app_url('booking.php')) ?>" class="btn btn-primary btn-lg">Book a Slot Now</a>
                <a href="<?= e(app_url('turfs.php')) ?>" class="btn btn-outline-light btn-lg">Explore All Turfs</a>
            </div>
            <div class="hero-stats">
                <div class="hero-stat-item">
                    <strong><?= (int) $siteStats['total_turfs'] ?>+</strong>
                    <span>Verified Turfs</span>
                </div>
                <div class="hero-stat-item">
                    <strong><?= (int) $siteStats['total_slots'] ?></strong>
                    <span>Daily Time Slots</span>
                </div>
                <div class="hero-stat-item">
                    <strong><?= (int) $siteStats['confirmed_bookings'] + 120 ?>+</strong>
                    <span>Matches Played</span>
                </div>
                <div class="hero-stat-item">
                    <strong>Zero</strong>
                    <span>Double Bookings</span>
                </div>
            </div>
        </div>

        <!-- 3. BOOK YOUR TURF SECTION (Quick Booking Bar Card) -->
        <div class="hero-quick-book" id="book-your-turf">
            <div class="card glass-card">
                <div class="card-header-inline">
                    <div>
                        <span class="eyebrow">Instant Slot Check</span>
                        <h2>Book Your Turf</h2>
                    </div>
                    <span class="live-dot-badge">Live Slots</span>
                </div>
                <form action="<?= e(app_url('booking.php')) ?>" method="GET" class="quick-book-form">
                    <div class="form-group">
                        <label for="quick_turf_id">Select Sports Turf</label>
                        <select name="turf_id" id="quick_turf_id" class="form-control" required>
                            <?php if (empty($availableTurfs)): ?>
                                <option value="">No turfs available</option>
                            <?php else: ?>
                                <?php foreach ($availableTurfs as $t): ?>
                                    <option value="<?= (int) $t['id'] ?>">
                                        <?= e($t['turf_name']) ?> (<?= e(format_currency($t['price_per_hour'])) ?>/hr)
                                    </option>
                                <?php endforeach; ?>
                            <?php endif; ?>
                        </select>
                    </div>

                    <div class="form-row-2">
                        <div class="form-group">
                            <label for="quick_date">Preferred Date</label>
                            <input type="date" name="date" id="quick_date" class="form-control" value="<?= e($todayDate) ?>" min="<?= e($todayDate) ?>" max="<?= e($maxDate) ?>" required>
                        </div>
                        <div class="form-group">
                            <label for="quick_duration">Playing Duration</label>
                            <select name="duration" id="quick_duration" class="form-control">
                                <option value="1">1 Hour</option>
                                <option value="2">2 Hours</option>
                                <option value="3">3 Hours</option>
                            </select>
                        </div>
                    </div>

                    <button type="submit" class="btn btn-primary btn-block btn-lg" <?= empty($availableTurfs) ? 'disabled' : '' ?>>
                        Check Available Slots &rarr;
                    </button>
                    <p class="form-hint">Real-time MySQL lock ensures once a slot is booked, nobody else can reserve it.</p>
                </form>
            </div>
        </div>
    </div>
</section>

<!-- 4. AVAILABLE TURFS SECTION -->
<section class="section" id="available-turfs">
    <div class="container">
        <div class="section-header">
            <div>
                <span class="eyebrow">Featured Venues</span>
                <h2>Available Sports Turfs</h2>
                <p>Top-rated football, futsal, and box cricket arenas with transparent hourly pricing and floodlight readiness.</p>
            </div>
            <a href="<?= e(app_url('turfs.php')) ?>" class="btn btn-outline">View All Turfs</a>
        </div>

        <?php if (empty($availableTurfs)): ?>
            <div class="empty-state">
                <h3>No Turfs Available Right Now</h3>
                <p>Check back soon or log in as Admin to add new turf grounds.</p>
            </div>
        <?php else: ?>
            <div class="turf-grid">
                <?php foreach (array_slice($availableTurfs, 0, 6) as $turf): ?>
                    <?php $facilities = parse_facilities($turf['facilities']); ?>
                    <article class="turf-card">
                        <div class="turf-card-media">
                            <img src="<?= e(turf_image_url($turf['image_path'])) ?>" alt="<?= e($turf['turf_name']) ?>" loading="lazy">
                            <span class="sport-tag"><?= e($turf['sport_type']) ?></span>
                            <span class="price-pill"><?= e(format_currency($turf['price_per_hour'])) ?> <small>/hr</small></span>
                        </div>
                        <div class="turf-card-body">
                            <h3><?= e($turf['turf_name']) ?></h3>
                            <p class="turf-location">
                                <svg class="icon-inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                                <?= e($turf['location']) ?>
                            </p>
                            <p class="turf-desc"><?= e(mb_strimwidth($turf['description'], 0, 115, '...')) ?></p>

                            <div class="facility-chips">
                                <?php foreach (array_slice($facilities, 0, 3) as $fac): ?>
                                    <span class="chip"><?= e($fac) ?></span>
                                <?php endforeach; ?>
                                <?php if (count($facilities) > 3): ?>
                                    <span class="chip chip-muted">+<?= count($facilities) - 3 ?> more</span>
                                <?php endif; ?>
                            </div>

                            <div class="turf-card-actions">
                                <a href="<?= e(app_url('turf-details.php?id=' . (int) $turf['id'])) ?>" class="btn btn-outline btn-sm">Details</a>
                                <a href="<?= e(app_url('booking.php?turf_id=' . (int) $turf['id'])) ?>" class="btn btn-primary btn-sm">Book Slot</a>
                            </div>
                        </div>
                    </article>
                <?php endforeach; ?>
            </div>
        <?php endif; ?>
    </div>
</section>

<!-- 5. WHY CHOOSE US SECTION (Aligned with Project PDF Abstract, Existing vs Proposed System) -->
<section class="section section-alt" id="why-choose-us">
    <div class="container">
        <div class="section-header centered">
            <span class="eyebrow">Proposed System Advantages</span>
            <h2>Why Choose Our Turf Booking System?</h2>
            <p>Replacing slow phone calls, WhatsApp messages, and error-prone manual registers with automated digital scheduling.</p>
        </div>

        <div class="features-grid">
            <div class="feature-card">
                <div class="feature-icon">24/7</div>
                <h3>Online Booking Available 24/7</h3>
                <p>Reserve any preferred turf round the clock from desktop or mobile without waiting for owner replies.</p>
            </div>
            <div class="feature-card">
                <div class="feature-icon">LIVE</div>
                <h3>Real-Time Slot Availability</h3>
                <p>Live MySQL slot queries reflect booked, past, and open hours instantaneously before you confirm.</p>
            </div>
            <div class="feature-card">
                <div class="feature-icon">LOCK</div>
                <h3>Prevents Double Bookings</h3>
                <p>Database unique constraints and atomic transactions guarantee no two players ever book the same slot.</p>
            </div>
            <div class="feature-card">
                <div class="feature-icon">PAY</div>
                <h3>Flexible Payment Simulation</h3>
                <p>Supports simulated UPI, Online Card/NetBanking, and Cash at Venue with instant transaction references.</p>
            </div>
            <div class="feature-card">
                <div class="feature-icon">DASH</div>
                <h3>Easy Booking Management</h3>
                <p>Players can view booking history, download receipts, or cancel slots; admins manage everything centrally.</p>
            </div>
            <div class="feature-card">
                <div class="feature-icon">RPT</div>
                <h3>Automatic Report Generation</h3>
                <p>Zero paperwork—admins can generate revenue summaries, date-range reports, and printable CSV exports anytime.</p>
            </div>
        </div>
    </div>
</section>

<!-- 6. FACILITIES SECTION -->
<section class="section" id="facilities">
    <div class="container">
        <div class="section-header centered">
            <span class="eyebrow">World-Class Amenities</span>
            <h2>Built for Competitive &amp; Casual Matches</h2>
            <p>Every partner turf venue is equipped with player-first infrastructure for day and late-night games.</p>
        </div>

        <div class="facilities-showcase">
            <div class="facility-box">
                <span class="facility-num">01</span>
                <h3>Anti-Glare LED Floodlights</h3>
                <p>High-lumen stadium lighting ensuring crystal-clear night visibility up to 11:00 PM.</p>
            </div>
            <div class="facility-box">
                <span class="facility-num">02</span>
                <h3>FIFA-Grade Shock Turf</h3>
                <p>Cushioned artificial turf fibers designed to reduce knee strain and maximize ball control.</p>
            </div>
            <div class="facility-box">
                <span class="facility-num">03</span>
                <h3>Changing Rooms &amp; Showers</h3>
                <p>Hygienic locker rooms, washrooms, and fresh RO drinking water stations at every arena.</p>
            </div>
            <div class="facility-box">
                <span class="facility-num">04</span>
                <h3>Parking &amp; First Aid</h3>
                <p>Dedicated two-wheeler and four-wheeler parking with CCTV coverage and stocked first-aid kits.</p>
            </div>
        </div>
    </div>
</section>

<!-- 7. CONTACT SECTION -->
<section class="section section-alt" id="contact">
    <div class="container contact-grid">
        <div class="contact-info-panel">
            <span class="eyebrow">Get In Touch</span>
            <h2>Venue Support &amp; Tournament Enquiries</h2>
            <p>Need help with bulk corporate tournament bookings, college leagues, or slot inquiries? Reach out to our Tiruchirappalli turf desk or jump straight into booking online.</p>

            <div class="contact-cards">
                <div class="contact-mini">
                    <strong>Arena Location</strong>
                    <span>Chathiram Bus Stand &amp; Thillai Nagar, Tiruchirappalli - 620 002</span>
                </div>
                <div class="contact-mini">
                    <strong>Booking Helpline</strong>
                    <span>+91 98765 43210 (06:00 AM - 11:00 PM)</span>
                </div>
                <div class="contact-mini">
                    <strong>Support Email</strong>
                    <span>support@turfbookingsystem.local</span>
                </div>
            </div>
        </div>

        <div class="card project-info-card">
            <span class="eyebrow">Academic Project Specification</span>
            <h3>Turf Booking System</h3>
            <p>Developed for <strong>Department of B.Voc (SD &amp; SA)</strong>, St. Joseph's College (Autonomous), Tiruchirappalli - 620 002 (Reg No: <code>25USS122</code>, Class: <code>II B.Voc (SD &amp; SA)</code>).</p>
            <ul class="check-list">
                <li>HTML5, CSS3 &amp; Responsive Vanilla JavaScript</li>
                <li>PHP Backend with Prepared Statements &amp; Bcrypt Security</li>
                <li>MySQL Relational Database (6 Normalized Tables)</li>
                <li>Real-Time Slot Availability &amp; Admin Analytics Reports</li>
            </ul>
            <div class="btn-row">
                <a href="<?= e(app_url('register.php')) ?>" class="btn btn-primary">Create Player Account</a>
                <a href="<?= e(app_url('admin/login.php')) ?>" class="btn btn-outline">Admin Console</a>
            </div>
        </div>
    </div>
</section>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
