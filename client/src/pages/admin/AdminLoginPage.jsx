import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { apiRequest } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { BrandLogo } from '../../components/Navbar';

export default function AdminLoginPage() {
  const { isAdminLoggedIn, loginAdmin, showFlash } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAdminLoggedIn) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest('/api/admin/login', {
        method: 'POST',
        body: { identifier, password },
      });
      loginAdmin(res.token, res.admin);
      showFlash('success', `Welcome to the Admin Control Panel, ${res.admin.full_name}.`);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-login-body">
      <div className="admin-login-wrapper">
        <div className="card auth-card">
          <div className="admin-login-brand">
            <BrandLogo subtitle="Restricted Portal" />
          </div>
          <h1 style={{ fontSize: '1.65rem', marginBottom: 14 }}>Admin Login</h1>

          {error && <div className="alert alert-danger"><span>{error}</span></div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="identifier">Admin Username or Email</label>
              <input
                type="text"
                id="identifier"
                className="form-control"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="admin"
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                type="password"
                id="password"
                className="form-control"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                required
              />
            </div>
            <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={submitting}>
              {submitting ? 'Signing In...' : 'Sign In to Admin Panel'}
            </button>
          </form>

          <div className="demo-credentials-box" style={{ marginTop: 20 }}>
            <strong>Default Admin Credentials</strong>
            <div>Username: <code>admin</code> (or <code>admin@turfbooking.com</code>)</div>
            <div>Password: <code>admin123</code></div>
          </div>

          <p className="auth-switch">
            <Link to="/">&larr; Return to Turf Booking Website</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
