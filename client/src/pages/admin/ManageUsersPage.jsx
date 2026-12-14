import React, { useEffect, useState, useCallback } from 'react';
import AdminLayout from '../../components/AdminLayout';
import { apiRequest } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency, formatDateDisplay } from '../../utils/format';

export default function ManageUsersPage() {
  const { showFlash } = useAuth();
  const [users, setUsers] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  const loadUsers = useCallback(async (search = '') => {
    setLoading(true);
    try {
      const qs = search ? `?q=${encodeURIComponent(search)}` : '';
      const res = await apiRequest(`/api/admin/users${qs}`, { auth: 'admin' });
      setUsers(res.users || []);
    } catch (err) {
      showFlash('danger', err.message);
    } finally {
      setLoading(false);
    }
  }, [showFlash]);

  useEffect(() => {
    loadUsers('');
  }, [loadUsers]);

  const handleToggle = async (u) => {
    try {
      const res = await apiRequest(`/api/admin/users/${u.id}/toggle`, { method: 'PATCH', auth: 'admin' });
      showFlash('success', res.message);
      loadUsers(q);
    } catch (err) {
      showFlash('danger', err.message);
    }
  };

  return (
    <AdminLayout title="Manage Customers">
      <div className="card" style={{ marginBottom: 20 }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadUsers(q);
          }}
          className="inline-filter-row"
        >
          <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
            <label htmlFor="u_search">Search Registered Customers</label>
            <input
              type="text"
              id="u_search"
              className="form-control"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by name, email, phone, or city..."
            />
          </div>
          <button type="submit" className="btn btn-primary">Search</button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => {
              setQ('');
              loadUsers('');
            }}
          >
            Reset
          </button>
        </form>
      </div>

      <div className="card">
        <div className="card-header-inline">
          <h2>Registered Customers ({users.length})</h2>
        </div>

        {loading ? (
          <div className="empty-state-compact">Loading customers...</div>
        ) : users.length === 0 ? (
          <div className="empty-state-compact"><p>No customers found.</p></div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Customer Name</th>
                  <th>Contact</th>
                  <th>City</th>
                  <th>Bookings</th>
                  <th>Total Paid</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>#{u.id}</td>
                    <td>
                      <strong>{u.full_name}</strong>
                      <div className="muted-text">Joined {formatDateDisplay(u.created_at)}</div>
                    </td>
                    <td>
                      <div>{u.email}</div>
                      <small className="muted-text">{u.phone}</small>
                    </td>
                    <td>{u.city}</td>
                    <td>{u.booking_count}</td>
                    <td><strong>{formatCurrency(u.total_spent)}</strong></td>
                    <td>
                      <span className={`badge ${u.status === 'active' ? 'badge-success' : 'badge-danger'}`}>
                        {u.status === 'active' ? 'Active' : 'Blocked'}
                      </span>
                    </td>
                    <td>
                      <button type="button" onClick={() => handleToggle(u)} className="btn btn-outline btn-xs">
                        {u.status === 'active' ? 'Block' : 'Activate'}
                      </button>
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
