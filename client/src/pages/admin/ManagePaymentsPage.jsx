import React, { useEffect, useState, useCallback } from 'react';
import AdminLayout from '../../components/AdminLayout';
import { apiRequest } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { PaymentStatusBadge } from '../../components/StatusBadge';
import { formatCurrency, formatDateDisplay, formatDateTimeDisplay } from '../../utils/format';

export default function ManagePaymentsPage() {
  const { showFlash } = useAuth();
  const [payments, setPayments] = useState([]);
  const [totals, setTotals] = useState({ paid_total: 0, pending_total: 0, refunded_total: 0 });
  const [method, setMethod] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);

  const loadPayments = useCallback(async (filters = {}) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (filters.method) qs.set('method', filters.method);
      if (filters.status) qs.set('status', filters.status);
      const res = await apiRequest(`/api/admin/payments?${qs.toString()}`, { auth: 'admin' });
      setPayments(res.payments || []);
      if (res.totals) setTotals(res.totals);
    } catch (err) {
      showFlash('danger', err.message);
    } finally {
      setLoading(false);
    }
  }, [showFlash]);

  useEffect(() => {
    loadPayments({});
  }, [loadPayments]);

  const updatePaymentStatus = async (paymentId, newStatus) => {
    if (newStatus === 'Refunded' && !window.confirm('Issue simulated refund and cancel linked booking?')) {
      return;
    }
    try {
      const res = await apiRequest(`/api/admin/payments/${paymentId}`, {
        method: 'PATCH',
        auth: 'admin',
        body: { payment_status: newStatus },
      });
      showFlash('success', res.message);
      loadPayments({ method, status });
    } catch (err) {
      showFlash('danger', err.message);
    }
  };

  return (
    <AdminLayout title="Manage Payments">
      <div className="kpi-grid" style={{ marginBottom: 20 }}>
        <div className="kpi-card kpi-success">
          <span className="kpi-label">Collected (Paid)</span>
          <strong className="kpi-value">{formatCurrency(totals.paid_total)}</strong>
        </div>
        <div className="kpi-card kpi-warning">
          <span className="kpi-label">Pending (Cash / Unpaid)</span>
          <strong className="kpi-value">{formatCurrency(totals.pending_total)}</strong>
        </div>
        <div className="kpi-card kpi-info">
          <span className="kpi-label">Refunded</span>
          <strong className="kpi-value">{formatCurrency(totals.refunded_total)}</strong>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadPayments({ method, status });
          }}
          className="filter-grid"
        >
          <div className="form-group">
            <label htmlFor="pm_method">Payment Method</label>
            <select id="pm_method" className="form-control" value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="">All Methods</option>
              <option value="UPI">UPI</option>
              <option value="Online Simulation">Online Simulation</option>
              <option value="Cash">Cash</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="pm_status">Payment Status</label>
            <select id="pm_status" className="form-control" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
              <option value="Failed">Failed</option>
              <option value="Refunded">Refunded</option>
            </select>
          </div>
          <div className="filter-actions">
            <button type="submit" className="btn btn-primary">Filter</button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                setMethod('');
                setStatus('');
                loadPayments({});
              }}
            >
              Reset
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        <h2>Payment Transactions ({payments.length})</h2>
        {loading ? (
          <div className="empty-state-compact">Loading payments...</div>
        ) : payments.length === 0 ? (
          <div className="empty-state-compact"><p>No payment records found.</p></div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Txn Reference</th>
                  <th>Booking &amp; Turf</th>
                  <th>Customer</th>
                  <th>Method</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Admin Action</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.transaction_ref}</strong>
                      <div className="muted-text">{formatDateTimeDisplay(p.paid_at || p.created_at)}</div>
                    </td>
                    <td>
                      <div>{p.booking_code} &bull; {p.turf_name}</div>
                      <small className="muted-text">{formatDateDisplay(p.booking_date)}</small>
                    </td>
                    <td>{p.customer_name}</td>
                    <td>
                      <div>{p.payment_method}</div>
                      {p.upi_id && <small className="muted-text">{p.upi_id}</small>}
                    </td>
                    <td><strong>{formatCurrency(p.amount)}</strong></td>
                    <td><PaymentStatusBadge status={p.payment_status} /></td>
                    <td className="table-actions">
                      {p.payment_status !== 'Paid' && (
                        <button type="button" onClick={() => updatePaymentStatus(p.id, 'Paid')} className="btn btn-primary btn-xs">
                          Mark Paid
                        </button>
                      )}
                      {p.payment_status === 'Paid' && (
                        <button type="button" onClick={() => updatePaymentStatus(p.id, 'Refunded')} className="btn btn-danger-outline btn-xs">
                          Refund
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
