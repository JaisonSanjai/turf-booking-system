import React, { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { isUserLoggedIn, loginUser, showFlash } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawRedirect = searchParams.get('redirect') || '/dashboard';
  const safeRedirect = rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') ? rawRedirect : '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isUserLoggedIn) {
    return <Navigate to={safeRedirect} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      loginUser(res.token, res.user);
      showFlash('success', `Welcome back, ${res.user.full_name}!`);
      navigate(safeRedirect, { replace: true });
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
          <span className="eyebrow">Welcome Back</span>
          <h1>Sign In to Book Your Slot</h1>
          <p>Access your personalized player dashboard, reserve upcoming turf slots, pay seamlessly, and download confirmation receipts.</p>
          <div className="demo-credentials-box">
            <strong>Demo Player Account (Testing)</strong>
            <div>Email: <code>arjun@example.com</code></div>
            <div>Password: <code>user123</code></div>
          </div>
        </div>

        <div className="card auth-card">
          <h2>Player Login</h2>
          <p className="muted-text">Enter your registered email and password.</p>

          {error && <div className="alert alert-danger"><span>{error}</span></div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input type="email" id="email" className="form-control" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="arjun@example.com" required />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input type="password" id="password" className="form-control" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" required />
            </div>

            <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={submitting}>
              {submitting ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <p className="auth-switch">
            New player? <Link to="/register">Create an account</Link> &bull; <Link to="/admin/login">Admin Login</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
