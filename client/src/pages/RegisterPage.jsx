import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { isUserLoggedIn, showFlash } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    city: 'Tiruchirappalli',
    password: '',
    confirm_password: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isUserLoggedIn) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.full_name.trim().length < 2) {
      return setError('Please enter your full name (at least 2 characters).');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      return setError('Please provide a valid email address.');
    }
    if (!/^[0-9+\-\s]{10,15}$/.test(form.phone.trim())) {
      return setError('Please enter a valid 10-digit phone number.');
    }
    if (form.password.length < 6) {
      return setError('Password must be at least 6 characters long.');
    }
    if (form.password !== form.confirm_password) {
      return setError('Password and confirm password do not match.');
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: form,
      });
      showFlash('success', res.message || 'Registration successful! Please log in.');
      navigate('/login');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-section">
      <div className="container auth-wrapper">
        <div className="auth-side-info">
          <span className="eyebrow">Join TurfArena</span>
          <h1>Create Your Player Account</h1>
          <p>Register in under a minute to reserve floodlit football and box cricket turfs with real-time slot confirmation.</p>
          <ul className="check-list">
            <li>Instant real-time slot locking &amp; confirmation receipts</li>
            <li>Track booking history &amp; payment statuses anytime</li>
            <li>Hassle-free online cancellation &amp; slot release</li>
            <li>Simulated UPI, Online &amp; Cash at Venue checkout</li>
          </ul>
        </div>

        <div className="card auth-card">
          <h2>Sign Up</h2>
          <p className="muted-text">Fill in your details below to get started.</p>

          {error && <div className="alert alert-danger"><span>{error}</span></div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="full_name">Full Name</label>
              <input type="text" id="full_name" name="full_name" className="form-control" value={form.full_name} onChange={handleChange} placeholder="e.g. Arjun Kumar" required />
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="email">Email Address</label>
                <input type="email" id="email" name="email" className="form-control" value={form.email} onChange={handleChange} placeholder="arjun@example.com" required />
              </div>
              <div className="form-group">
                <label htmlFor="phone">Phone Number</label>
                <input type="tel" id="phone" name="phone" className="form-control" value={form.phone} onChange={handleChange} placeholder="9876543210" required />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="city">City</label>
              <input type="text" id="city" name="city" className="form-control" value={form.city} onChange={handleChange} required />
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="password">Password</label>
                <input type="password" id="password" name="password" className="form-control" value={form.password} onChange={handleChange} placeholder="Min 6 characters" required />
              </div>
              <div className="form-group">
                <label htmlFor="confirm_password">Confirm Password</label>
                <input type="password" id="confirm_password" name="confirm_password" className="form-control" value={form.confirm_password} onChange={handleChange} placeholder="Re-enter password" required />
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={submitting}>
              {submitting ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Login here</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
