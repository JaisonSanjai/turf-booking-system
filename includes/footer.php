<footer class="site-footer">
    <div class="container footer-grid">
        <div class="footer-brand">
            <a href="<?= e(app_url('index.php')) ?>" class="brand">
                <span class="brand-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="2" y="4" width="20" height="16" rx="2"></rect>
                        <line x1="12" y1="4" x2="12" y2="20"></line>
                        <circle cx="12" cy="12" r="3"></circle>
                    </svg>
                </span>
                <span class="brand-text">
                    <strong>TurfArena</strong>
                    <small>Turf Booking System</small>
                </span>
            </a>
            <p class="footer-desc">
                24/7 online sports turf reservation platform delivering real-time slot availability, double-booking prevention, instant receipts, and streamlined turf administration.
            </p>
            <div class="academic-badge">
                Dept. of B.Voc (SD &amp; SA) &bull; II B.Voc (SD &amp; SA) &bull; Reg No: 25USS122<br>
                St. Joseph's College (Autonomous), Tiruchirappalli - 620 002
            </div>
        </div>

        <div class="footer-col">
            <h4>Quick Links</h4>
            <ul>
                <li><a href="<?= e(app_url('index.php')) ?>">Home</a></li>
                <li><a href="<?= e(app_url('turfs.php')) ?>">Browse Turfs</a></li>
                <li><a href="<?= e(app_url('booking.php')) ?>">Book a Slot</a></li>
                <li><a href="<?= e(app_url('my-bookings.php')) ?>">Booking History</a></li>
                <li><a href="<?= e(app_url('dashboard.php')) ?>">User Dashboard</a></li>
            </ul>
        </div>

        <div class="footer-col">
            <h4>Account &amp; Admin</h4>
            <ul>
                <li><a href="<?= e(app_url('register.php')) ?>">Player Registration</a></li>
                <li><a href="<?= e(app_url('login.php')) ?>">Player Login</a></li>
                <li><a href="<?= e(app_url('admin/login.php')) ?>">Admin Portal Login</a></li>
                <li><a href="<?= e(app_url('index.php#why-choose-us')) ?>">Why Choose Us</a></li>
                <li><a href="<?= e(app_url('index.php#facilities')) ?>">Facilities</a></li>
            </ul>
        </div>

        <div class="footer-col">
            <h4>Contact Venue Desk</h4>
            <ul class="contact-list">
                <li>Tiruchirappalli - 620 002, Tamil Nadu</li>
                <li>Support: +91 98765 43210</li>
                <li>Email: support@turfbookingsystem.local</li>
                <li>Play Hours: 06:00 AM - 11:00 PM Daily</li>
            </ul>
        </div>
    </div>

    <div class="footer-bottom">
        <div class="container footer-bottom-inner">
            <p>&copy; <?= date('Y') ?> Turf Booking System. All rights reserved.</p>
            <p>Built with HTML5, CSS3, JavaScript, PHP &amp; MySQL (XAMPP)</p>
        </div>
    </div>
</footer>

<script src="<?= e(app_url('assets/js/main.js')) ?>"></script>
</body>
</html>
