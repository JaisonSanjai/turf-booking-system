import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function BrandLogo({ subtitle = 'Turf Booking System' }) {
  return (
    <span className="brand">
      <span className="brand-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="4" width="20" height="16" rx="2" />
          <line x1="12" y1="4" x2="12" y2="20" />
          <circle cx="12" cy="12" r="3" />
          <path d="M2 9h3v6H2" />
          <path d="M22 9h-3v6h3" />
        </svg>
      </span>
      <span className="brand-text">
        <strong>TurfArena</strong>
        <small>{subtitle}</small>
      </span>
    </span>
  );
}

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, isUserLoggedIn, logoutUser, showFlash, flash, clearFlash } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logoutUser();
    setMenuOpen(false);
    showFlash('success', 'You have been logged out securely.');
    navigate('/login');
  };

  return (
    <>
      <header className="navbar no-print">
        <div className="container nav-inner">
          <Link to="/" onClick={() => setMenuOpen(false)}>
            <BrandLogo />
          </Link>

          <button
            className="nav-toggle"
            type="button"
            aria-label="Toggle Navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span />
            <span />
            <span />
          </button>

          <nav className={`nav-menu ${menuOpen ? 'open' : ''}`}>
            <ul className="nav-links" onClick={() => setMenuOpen(false)}>
              <li><NavLink to="/" end>Home</NavLink></li>
              <li><NavLink to="/turfs">Available Turfs</NavLink></li>
              <li><NavLink to="/booking">Book Slot</NavLink></li>
              {isUserLoggedIn ? (
                <>
                  <li><NavLink to="/dashboard">Dashboard</NavLink></li>
                  <li><NavLink to="/my-bookings">My Bookings</NavLink></li>
                </>
              ) : (
                <>
                  <li><a href="/#facilities">Facilities</a></li>
                  <li><a href="/#contact">Contact</a></li>
                </>
              )}
            </ul>

            <div className="nav-actions">
              {isUserLoggedIn ? (
                <>
                  <Link to="/dashboard" className="user-pill" onClick={() => setMenuOpen(false)}>
                    <span className="avatar-dot">
                      {user.full_name?.charAt(0)?.toUpperCase() || 'U'}
                    </span>
                    <span>{user.full_name?.split(' ')[0]}</span>
                  </Link>
                  <button type="button" onClick={handleLogout} className="btn btn-outline btn-sm">
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link to="/admin/login" className="btn btn-ghost btn-sm" onClick={() => setMenuOpen(false)}>
                    Admin
                  </Link>
                  <Link to="/login" className="btn btn-outline btn-sm" onClick={() => setMenuOpen(false)}>
                    Login
                  </Link>
                  <Link to="/register" className="btn btn-primary btn-sm" onClick={() => setMenuOpen(false)}>
                    Register
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      </header>

      {flash && (
        <div className="container flash-container no-print">
          <div className={`alert alert-${flash.type}`} role="alert">
            <span>{flash.message}</span>
            <button type="button" className="alert-close" onClick={clearFlash} aria-label="Close alert">
              &times;
            </button>
          </div>
        </div>
      )}
    </>
  );
}
