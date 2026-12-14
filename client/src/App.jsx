import React from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import { AdminRoute, ReceiptRoute, UserRoute } from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import TurfsPage from './pages/TurfsPage';
import TurfDetailsPage from './pages/TurfDetailsPage';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import BookingPage from './pages/BookingPage';
import PaymentPage from './pages/PaymentPage';
import BookingConfirmationPage from './pages/BookingConfirmationPage';
import MyBookingsPage from './pages/MyBookingsPage';

import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import ManageTurfsPage from './pages/admin/ManageTurfsPage';
import ManageSlotsPage from './pages/admin/ManageSlotsPage';
import ManageBookingsPage from './pages/admin/ManageBookingsPage';
import ManageUsersPage from './pages/admin/ManageUsersPage';
import ManagePaymentsPage from './pages/admin/ManagePaymentsPage';
import ReportsPage from './pages/admin/ReportsPage';

function PublicLayout() {
  return (
    <>
      <Navbar />
      <main>
        <Outlet />
      </main>
      <Footer />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/turfs" element={<TurfsPage />} />
            <Route path="/turfs/:id" element={<TurfDetailsPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/login" element={<LoginPage />} />

            <Route path="/dashboard" element={<UserRoute><DashboardPage /></UserRoute>} />
            <Route path="/booking" element={<UserRoute><BookingPage /></UserRoute>} />
            <Route path="/payment/:bookingId" element={<UserRoute><PaymentPage /></UserRoute>} />
            <Route path="/my-bookings" element={<UserRoute><MyBookingsPage /></UserRoute>} />
            <Route path="/booking-confirmation/:bookingId" element={<ReceiptRoute><BookingConfirmationPage /></ReceiptRoute>} />
          </Route>

          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboardPage /></AdminRoute>} />
          <Route path="/admin/turfs" element={<AdminRoute><ManageTurfsPage /></AdminRoute>} />
          <Route path="/admin/slots" element={<AdminRoute><ManageSlotsPage /></AdminRoute>} />
          <Route path="/admin/bookings" element={<AdminRoute><ManageBookingsPage /></AdminRoute>} />
          <Route path="/admin/users" element={<AdminRoute><ManageUsersPage /></AdminRoute>} />
          <Route path="/admin/payments" element={<AdminRoute><ManagePaymentsPage /></AdminRoute>} />
          <Route path="/admin/reports" element={<AdminRoute><ReportsPage /></AdminRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
