import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/AdminLayout';
import { apiRequest } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency, turfImageUrl } from '../../utils/format';

const EMPTY_FORM = {
  id: 0,
  turf_name: '',
  sport_type: 'Football / Box Cricket',
  location: '',
  address: '',
  description: '',
  facilities: 'LED Floodlights, Drinking Water, Changing Room, Parking, First Aid',
  surface_type: 'FIFA Grade Artificial Grass',
  dimensions: '100 ft x 60 ft',
  price_per_hour: '1200',
  open_time: '06:00',
  close_time: '23:00',
  status: 'available',
  image_path: 'assets/images/turf-1.jpg',
};

export default function ManageTurfsPage() {
  const { showFlash } = useAuth();
  const [turfs, setTurfs] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('/assets/images/turf-1.jpg');
  const [saving, setSaving] = useState(false);

  const loadTurfs = useCallback(() => {
    apiRequest('/api/admin/turfs', { auth: 'admin' })
      .then((res) => setTurfs(res.turfs || []))
      .catch((err) => showFlash('danger', err.message));
  }, [showFlash]);

  useEffect(() => {
    loadTurfs();
  }, [loadTurfs]);

  const handleEdit = (t) => {
    setForm({
      id: t.id,
      turf_name: t.turf_name,
      sport_type: t.sport_type,
      location: t.location,
      address: t.address,
      description: t.description,
      facilities: t.facilities,
      surface_type: t.surface_type,
      dimensions: t.dimensions,
      price_per_hour: String(t.price_per_hour),
      open_time: String(t.open_time).slice(0, 5),
      close_time: String(t.close_time).slice(0, 5),
      status: t.status,
      image_path: t.image_path,
    });
    setImageFile(null);
    setPreviewUrl(turfImageUrl(t.image_path));
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setImageFile(null);
    setPreviewUrl('/assets/images/turf-1.jpg');
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (k !== 'id' && k !== 'image_path') fd.append(k, v);
      });
      if (imageFile) {
        fd.append('turf_image', imageFile);
      }

      const isEdit = form.id > 0;
      const res = await apiRequest(isEdit ? `/api/admin/turfs/${form.id}` : '/api/admin/turfs', {
        method: isEdit ? 'PUT' : 'POST',
        auth: 'admin',
        body: fd,
        isFormData: true,
      });
      showFlash('success', res.message);
      resetForm();
      loadTurfs();
    } catch (err) {
      showFlash('danger', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (t) => {
    if (!window.confirm(`Delete "${t.turf_name}" and all associated slots/bookings?`)) return;
    try {
      const res = await apiRequest(`/api/admin/turfs/${t.id}`, { method: 'DELETE', auth: 'admin' });
      showFlash('success', res.message);
      if (form.id === t.id) resetForm();
      loadTurfs();
    } catch (err) {
      showFlash('danger', err.message);
    }
  };

  return (
    <AdminLayout title="Manage Turfs">
      <div className="admin-split">
        <div className="card">
          <div className="card-header-inline">
            <h2>{form.id > 0 ? 'Edit Turf Details' : 'Add New Turf'}</h2>
            {form.id > 0 && (
              <button type="button" onClick={resetForm} className="btn btn-outline btn-xs">
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="turf_name">Turf Name *</label>
                <input type="text" id="turf_name" className="form-control" value={form.turf_name} onChange={(e) => setForm((f) => ({ ...f, turf_name: e.target.value }))} placeholder="e.g. Trichy Arena 7s" required />
              </div>
              <div className="form-group">
                <label htmlFor="sport_type">Sport Type</label>
                <input type="text" id="sport_type" className="form-control" value={form.sport_type} onChange={(e) => setForm((f) => ({ ...f, sport_type: e.target.value }))} required />
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="location">Area / Location *</label>
                <input type="text" id="location" className="form-control" value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} placeholder="e.g. Thillai Nagar, Tiruchirappalli" required />
              </div>
              <div className="form-group">
                <label htmlFor="price_per_hour">Price Per Hour (₹) *</label>
                <input type="number" step="0.01" min="100" id="price_per_hour" className="form-control" value={form.price_per_hour} onChange={(e) => setForm((f) => ({ ...f, price_per_hour: e.target.value }))} required />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="address">Full Venue Address</label>
              <input type="text" id="address" className="form-control" value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} required />
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="surface_type">Surface Type</label>
                <input type="text" id="surface_type" className="form-control" value={form.surface_type} onChange={(e) => setForm((f) => ({ ...f, surface_type: e.target.value }))} />
              </div>
              <div className="form-group">
                <label htmlFor="dimensions">Dimensions</label>
                <input type="text" id="dimensions" className="form-control" value={form.dimensions} onChange={(e) => setForm((f) => ({ ...f, dimensions: e.target.value }))} />
              </div>
            </div>

            <div className="form-row-3">
              <div className="form-group">
                <label htmlFor="open_time">Open Time</label>
                <input type="time" id="open_time" className="form-control" value={form.open_time} onChange={(e) => setForm((f) => ({ ...f, open_time: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label htmlFor="close_time">Close Time</label>
                <input type="time" id="close_time" className="form-control" value={form.close_time} onChange={(e) => setForm((f) => ({ ...f, close_time: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label htmlFor="status">Status</label>
                <select id="status" className="form-control" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
                  <option value="available">Available</option>
                  <option value="maintenance">Maintenance</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="facilities">Facilities (comma-separated)</label>
              <input type="text" id="facilities" className="form-control" value={form.facilities} onChange={(e) => setForm((f) => ({ ...f, facilities: e.target.value }))} />
            </div>

            <div className="form-group">
              <label htmlFor="description">Turf Description</label>
              <textarea id="description" rows="2" className="form-control" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} required />
            </div>

            <div className="form-group">
              <label htmlFor="turf_image">Upload Turf Image (JPG / PNG / WEBP, max 5MB)</label>
              <input type="file" id="turf_image" className="form-control" accept=".jpg,.jpeg,.png,.webp" onChange={handleFileChange} />
              <img src={previewUrl} alt="Turf preview" className="upload-preview" />
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={saving}>
              {saving ? 'Saving...' : form.id > 0 ? 'Save Turf Changes' : 'Add Turf & Generate Slots'}
            </button>
          </form>
        </div>

        <div className="card">
          <div className="card-header-inline">
            <h2>All Sports Turfs ({turfs.length})</h2>
          </div>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Turf</th>
                  <th>Price / Hr</th>
                  <th>Slots</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {turfs.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <div className="table-turf-cell">
                        <img src={turfImageUrl(t.image_path)} alt={t.turf_name} className="table-thumb" />
                        <div>
                          <strong>{t.turf_name}</strong>
                          <div className="muted-text">{t.location}</div>
                          <small className="muted-text">{t.sport_type} &bull; {t.total_bookings} bookings</small>
                        </div>
                      </div>
                    </td>
                    <td><strong>{formatCurrency(t.price_per_hour)}</strong></td>
                    <td>
                      <Link to={`/admin/slots?turf_id=${t.id}`} className="btn btn-outline btn-xs">
                        {t.active_slots} Slots
                      </Link>
                    </td>
                    <td>
                      <span className={`badge ${t.status === 'available' ? 'badge-success' : 'badge-danger'}`}>
                        {t.status === 'available' ? 'Available' : 'Maintenance'}
                      </span>
                    </td>
                    <td className="table-actions">
                      <button type="button" onClick={() => handleEdit(t)} className="btn btn-outline btn-xs">Edit</button>
                      <button type="button" onClick={() => handleDelete(t)} className="btn btn-danger-outline btn-xs">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
