import React, { useEffect, useState, useCallback } from 'react';
import AdminLayout from '../../components/AdminLayout';
import { apiRequest } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { BookingStatusBadge, PaymentStatusBadge } from '../../components/StatusBadge';
import { addDays, formatCurrency, formatDateDisplay, formatTime12h, getTodayIST } from '../../utils/format';

export default function ReportsPage() {
  const { showFlash, adminToken } = useAuth();
  const today = getTodayIST();
  const defaultFrom = `${today.slice(0, 8)}01`;
  const defaultTo = addDays(today, 30);

  const [fromDate, setFromDate] = useState(defaultFrom);
  const [toDate, setToDate] = useState(defaultTo);
  const [turfId, setTurfId] = useState('0');
  const [status, setStatus] = useState('');

  const [turfs, setTurfs] = useState([]);
  const [report, setReport] = useState({
    summary: { total: 0, confirmed: 0, pending: 0, cancelled: 0, revenue: 0 },
    byTurf: [],
    rows: [],
  });
  const [loading, setLoading] = useState(true);

  const loadReport = useCallback(async (filters) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        from: filters.fromDate,
        to: filters.toDate,
        turf_id: filters.turfId,
        status: filters.status,
      });
      const res = await apiRequest(`/api/admin/reports?${qs.toString()}`, { auth: 'admin' });
      setReport(res);
    } catch (err) {
      showFlash('danger', err.message);
    } finally {
      setLoading(false);
    }
  }, [showFlash]);

  useEffect(() => {
    apiRequest('/api/admin/turfs', { auth: 'admin' })
      .then((res) => setTurfs(res.turfs || []))
      .catch(() => {});
    loadReport({ fromDate: defaultFrom, toDate: defaultTo, turfId: '0', status: '' });
  }, [defaultFrom, defaultTo, loadReport]);

  const handleExportCsv = async () => {
    try {
      const qs = new URLSearchParams({
        from: fromDate,
        to: toDate,
        turf_id: turfId,
        status,
        export: 'csv',
      });
      const resp = await fetch(`/api/admin/reports?${qs.toString()}`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `turf-bookings-report-${today}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      showFlash('danger', 'Failed to export CSV report.');
    }
  };

  return (
    <AdminLayout title="Booking & Revenue Reports">
      <div className="card no-print" style={{ marginBottom: 20 }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadReport({ fromDate, toDate, turfId, status });
          }}
          className="filter-grid"
        >
          <div className="form-group">
            <label htmlFor="from_date">From Date</label>
            <input type="date" id="from_date" className="form-control" value={fromDate} onChange={(e) => setFromDate(e.target.value)} required />
          </div>
          <div className="form-group">
            <label htmlFor="to_date">To Date</label>
            <input type="date" id="to_date" className="form-control" value={toDate} onChange={(e) => setToDate(e.target.value)} required />
          </div>
          <div className="form-group">
            <label htmlFor="rep_turf">Turf</label>
            <select id="rep_turf" className="form-control" value={turfId} onChange={(e) => setTurfId(e.target.value)}>
              <option value="0">All Turfs</option>
              {turfs.map((t) => (
                <option key={t.id} value={t.id}>{t.turf_name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="rep_status">Status</label>
            <select id="rep_status" className="form-control" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Pending">Pending</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
          <div className="filter-actions">
            <button type="submit" className="btn btn-primary">Generate Report</button>
            <button type="button" onClick={handleExportCsv} className="btn btn-outline">Export CSV</button>
            <button type="button" onClick={() => window.print()} className="btn btn-outline">Print</button>
          </div>
        </form>
      </div>

      <div className="kpi-grid" style={{ marginBottom: 20 }}>
        <div className="kpi-card">
          <span className="kpi-label">Bookings in Range</span>
          <strong className="kpi-value">{report.summary.total}</strong>
        </div>
        <div className="kpi-card kpi-success">
          <span className="kpi-label">Confirmed</span>
          <strong className="kpi-value">{report.summary.confirmed}</strong>
        </div>
        <div className="kpi-card kpi-warning">
          <span className="kpi-label">Pending / Cancelled</span>
          <strong className="kpi-value">{report.summary.pending} / {report.summary.cancelled}</strong>
        </div>
        <div className="kpi-card kpi-success">
          <span className="kpi-label">Paid Revenue</span>
          <strong className="kpi-value">{formatCurrency(report.summary.revenue)}</strong>
        </div>
      </div>

      {report.byTurf.length > 0 && (
        <div className="card" style={{ marginBottom: 20 }}>
          <h2>Turf-Wise Breakdown</h2>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Turf Name</th>
                  <th>Total Bookings</th>
                  <th>Active Hours Booked</th>
                  <th>Collected Revenue</th>
                </tr>
              </thead>
              <tbody>
                {report.byTurf.map((agg) => (
                  <tr key={agg.turf_name}>
                    <td><strong>{agg.turf_name}</strong></td>
                    <td>{agg.count}</td>
                    <td>{agg.hours} hrs</td>
                    <td><strong>{formatCurrency(agg.revenue)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="card">
        <h2>Detailed Booking Report ({formatDateDisplay(fromDate)} to {formatDateDisplay(toDate)})</h2>
        {loading ? (
          <div className="empty-state-compact">Generating report...</div>
        ) : report.rows.length === 0 ? (
          <div className="empty-state-compact"><p>No booking records match the selected date range and filters.</p></div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Turf</th>
                  <th>Date &amp; Slot</th>
                  <th>Customer</th>
                  <th>Method</th>
                  <th>Amount</th>
                  <th>Booking</th>
                  <th>Payment</th>
                </tr>
              </thead>
              <tbody>
                {report.rows.map((r) => (
                  <tr key={r.booking_code}>
                    <td><strong>{r.booking_code}</strong></td>
                    <td>{r.turf_name}</td>
                    <td>{formatDateDisplay(r.booking_date)} ({formatTime12h(r.start_time)} - {formatTime12h(r.end_time)})</td>
                    <td>{r.customer_name} ({r.customer_phone})</td>
                    <td>{r.payment_method || '-'}</td>
                    <td><strong>{formatCurrency(r.total_amount)}</strong></td>
                    <td><BookingStatusBadge status={r.booking_status} /></td>
                    <td><PaymentStatusBadge status={r.payment_status} /></td>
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
