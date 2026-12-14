import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function UserRoute({ children }) {
  const { isUserLoggedIn } = useAuth();
  const location = useLocation();

  if (!isUserLoggedIn) {
    const redirect = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?redirect=${encodeURIComponent(redirect)}`} replace />;
  }
  return children;
}

export function AdminRoute({ children }) {
  const { isAdminLoggedIn } = useAuth();
  if (!isAdminLoggedIn) {
    return <Navigate to="/admin/login" replace />;
  }
  return children;
}

export function ReceiptRoute({ children }) {
  const { isUserLoggedIn, isAdminLoggedIn } = useAuth();
  const location = useLocation();
  if (!isUserLoggedIn && !isAdminLoggedIn) {
    const redirect = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?redirect=${encodeURIComponent(redirect)}`} replace />;
  }
  return children;
}
