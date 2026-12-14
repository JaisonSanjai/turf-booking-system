import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import AdminLayout from '../../components/AdminLayout';
import { apiRequest } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatTime12h } from '../../utils/format';

export default function ManageSlotsPage() {
  const { showFlash } = useAuth();
  const [searchParams] = useSearchParams();
  const initTurfId = Number(searchParams.get('turf_id') || 0);

  const [turfs, setTurfs] = useState([]);
  const [selectedTurfId, setSelectedTurfId] = useState(initTurfId);
  const [slots, setSlots] = useState([]);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');

  useEffect(() => {
    apiRequest('/api/admin/turfs', { auth: 'admin' })
      .then((res) => {
        const list = res.turfs || [];
        setTurfs(list);
        if (list.length > 0) {
          setSelectedTurfId((prev) => (prev && list.some((t) => Number(t.id) === prev) ? prev : Number(list[0].id)));
        }
      })
      .catch((err) => showFlash('danger', err.message));
  }, [showFlash]);

  const loadSlots = useCallback((tid) => {
    if (!tid) return;
    apiRequest(`/api/admin/turfs/${tid}/slots`, { auth: 'admin' })
      .then((res) => setSlots(res.slots || []))
      .catch((err) => showFlash('danger', err.message));
  }, [showFlash]);

  useEffect(() => {
    loadSlots(selectedTurfId);
  }, [selectedTurfId, loadSlots]);

  const handleAddSlot = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest(`/api/admin/turfs/${selectedTurfId}/slots`, {
        method: 'POST',
        auth: 'admin',
        body: { start_time: startTime, end_time: endTime },
      });
      showFlash('success', res.message);
      setStartTime('');
      setEndTime('');
      loadSlots(selectedTurfId);
    } catch (err) {
      showFlash('danger', err.message);
    }
  };

  const handleGenerate = async () => {
    try {
      const res = await apiRequest(`/api/admin/turfs/${selectedTurfId}/slots/generate`, {
        method: 'POST',
        auth: 'admin',
      });
      showFlash('success', res.message);
      loadSlots(selectedTurfId);
    } catch (err) {
      showFlash('danger', err.message);
    }
  };

  const handleToggle = async (slotId) => {
    try {
      const res = await apiRequest(`/api/admin/slots/${slotId}/toggle`, {
        method: 'PATCH',
        auth: 'admin',
      });
      showFlash('success', res.message);
      loadSlots(selectedTurfId);
    } catch (err) {
      showFlash('danger', err.message);
    }
  };

  const handleDelete = async (slot) => {
    if (!window.confirm(`Delete slot ${slot.slot_label}?`)) return;
    try {
      const res = await apiRequest(`/api/admin/slots/${slot.id}`, {
        method: 'DELETE',
        auth: 'admin',
      });
      showFlash('success', res.message);
      loadSlots(selectedTurfId);
    } catch (err) {
      showFlash('danger', err.message);
    }
  };

  return (
    <AdminLayout title="Manage Time Slots">
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor="slot_turf_select">Select Turf to Manage Slots</label>
          <select
            id="slot_turf_select"
            className="form-control"
            value={selectedTurfId}
            onChange={(e) => setSelectedTurfId(Number(e.target.value))}
          >
            {turfs.map((t) => (
              <option key={t.id} value={t.id}>
                {t.turf_name} ({formatTime12h(t.open_time)} - {formatTime12h(t.close_time)})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="admin-split">
        <div className="card">
          <h2>Add Custom Slot</h2>
          <form onSubmit={handleAddSlot}>
            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="start_time">Start Time</label>
                <input type="time" id="start_time" className="form-control" value={startTime} onChange={(e) => setStartTime(e.target.value)} required />
              </div>
              <div className="form-group">
                <label htmlFor="end_time">End Time</label>
                <input type="time" id="end_time" className="form-control" value={endTime} onChange={(e) => setEndTime(e.target.value)} required />
              </div>
            </div>
            <button type="submit" className="btn btn-primary btn-block">Add Time Slot</button>
          </form>

          <hr className="divider" />

          <button type="button" onClick={handleGenerate} className="btn btn-outline btn-block">
            Auto-Generate Missing Hourly Slots
          </button>
        </div>

        <div className="card">
          <h2>Configured Slots ({slots.length})</h2>
          {slots.length === 0 ? (
            <div className="empty-state-compact"><p>No slots found for this turf.</p></div>
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Slot Label</th>
                    <th>Active Bookings</th>
                    <th>State</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {slots.map((slot) => (
                    <tr key={slot.id}>
                      <td><strong>{slot.slot_label}</strong></td>
                      <td>{slot.active_bookings}</td>
                      <td>
                        <span className={`badge ${Number(slot.is_active) === 1 ? 'badge-success' : 'badge-danger'}`}>
                          {Number(slot.is_active) === 1 ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td className="table-actions">
                        <button type="button" onClick={() => handleToggle(slot.id)} className="btn btn-outline btn-xs">
                          {Number(slot.is_active) === 1 ? 'Disable' : 'Enable'}
                        </button>
                        <button type="button" onClick={() => handleDelete(slot)} className="btn btn-danger-outline btn-xs">
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
