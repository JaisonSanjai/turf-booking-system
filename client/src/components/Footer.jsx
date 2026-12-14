import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from './Navbar';

export default function Footer() {
  return (
    <footer className="site-footer no-print">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Link to="/">
            <BrandLogo />
          </Link>
          <p className="footer-desc">
            24/7 online sports turf reservation platform delivering real-time slot availability,
            double-booking prevention, instant receipts, and streamlined turf administration.
          </p>
          <div className="academic-badge">
            Dept. of B.Voc (SD &amp; SA) &bull; II B.Voc (SD &amp; SA) &bull; Reg No: 25USS122
            <br />
            St. Joseph&apos;s College (Autonomous), Tiruchirappalli - 620 002
          </div>
        </div>

        <div className="footer-col">
          <h4>Quick Links</h4>
          <ul>
            <li><Link to="/">Home</Link></li>
            <li><Link to="/turfs">Browse Turfs</Link></li>
            <li><Link to="/booking">Book a Slot</Link></li>
            <li><Link to="/my-bookings">Booking History</Link></li>
            <li><Link to="/dashboard">User Dashboard</Link></li>
          </ul>
        </div>

        <div className="footer-col">
          <h4>Account &amp; Admin</h4>
          <ul>
            <li><Link to="/register">Player Registration</Link></li>
            <li><Link to="/login">Player Login</Link></li>
            <li><Link to="/admin/login">Admin Portal Login</Link></li>
            <li><a href="/#why-choose-us">Why Choose Us</a></li>
            <li><a href="/#facilities">Facilities</a></li>
          </ul>
        </div>

        <div className="footer-col">
          <h4>Contact Venue Desk</h4>
          <ul className="contact-list">
            <li>Tiruchirappalli - 620 002, Tamil Nadu</li>
            <li>Support: +91 98765 43210</li>
            <li>Email: support@turfbookingsystem.local</li>
            <li>Play Hours: 06:00 AM - 11:00 PM Daily</li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <p>&copy; {new Date().getFullYear()} Turf Booking System. All rights reserved.</p>
          <p>Built with React.js, Node.js (Express) &amp; MySQL</p>
        </div>
      </div>
    </footer>
  );
}
