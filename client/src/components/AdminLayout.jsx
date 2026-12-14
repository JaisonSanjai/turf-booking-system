import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Map,
  Clock,
  CalendarCheck,
  Users,
  CreditCard,
  FileBarChart,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './Navbar';

export default function AdminLayout({ title, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { admin, logoutAdmin, flash, clearFlash, showFlash } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logoutAdmin();
    showFlash('success', 'Admin session ended securely.');
    navigate('/admin/login');
  };

  return (
    <div className="admin-layout">
      <aside className={`admin-sidebar no-print ${sidebarOpen ? 'open' : ''}`}>
        <div className="admin-brand">
          <Link to="/admin/dashboard" onClick={() => setSidebarOpen(false)}>
            <BrandLogo subtitle="Admin Control" />
          </Link>
          <button
            type="button"
            className="sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            &times;
          </button>
        </div>

        <nav className="admin-nav" onClick={() => setSidebarOpen(false)}>
          <div className="admin-nav-label">Overview</div>
          <NavLink to="/admin/dashboard">
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </NavLink>

          <div className="admin-nav-label">Management</div>
          <NavLink to="/admin/turfs">
            <Map size={18} />
            <span>Manage Turfs</span>
          </NavLink>
          <NavLink to="/admin/slots">
            <Clock size={18} />
            <span>Manage Time Slots</span>
          </NavLink>
          <NavLink to="/admin/bookings">
            <CalendarCheck size={18} />
            <span>Manage Bookings</span>
          </NavLink>
          <NavLink to="/admin/users">
            <Users size={18} />
            <span>Manage Customers</span>
          </NavLink>
          <NavLink to="/admin/payments">
            <CreditCard size={18} />
            <span>Manage Payments</span>
          </NavLink>
          <NavLink to="/admin/reports">
            <FileBarChart size={18} />
            <span>Booking Reports</span>
          </NavLink>
        </nav>

        <div className="admin-sidebar-footer">
          <Link to="/" className="btn btn-outline btn-sm btn-block">
            View Public Site
          </Link>
          <button type="button" onClick={handleLogout} className="btn btn-danger-outline btn-sm btn-block">
            Logout Admin
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar no-print">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="sidebar-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <span />
              <span />
              <span />
            </button>
            <h1 className="admin-page-title">{title}</h1>
          </div>

          <div className="admin-topbar-right">
            <div className="admin-profile-chip">
              <span className="avatar-dot">
                {admin?.full_name?.charAt(0)?.toUpperCase() || 'A'}
              </span>
              <div>
                <strong>{admin?.full_name || 'Administrator'}</strong>
                <small>{admin?.role || 'Super Admin'}</small>
              </div>
            </div>
          </div>
        </header>

        <main className="admin-content">
          {flash && (
            <div className="flash-container-inline no-print">
              <div className={`alert alert-${flash.type}`} role="alert">
                <span>{flash.message}</span>
                <button type="button" className="alert-close" onClick={clearFlash} aria-label="Close alert">
                  &times;
                </button>
              </div>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
