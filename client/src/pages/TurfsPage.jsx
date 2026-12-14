import React, { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import TurfCard from '../components/TurfCard';

export default function TurfsPage() {
  const [turfs, setTurfs] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState('');
  const [location, setLocation] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const loadTurfs = async (searchParams = {}) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (searchParams.q) qs.set('q', searchParams.q);
      if (searchParams.location) qs.set('location', searchParams.location);
      if (searchParams.maxPrice) qs.set('max_price', searchParams.maxPrice);
      const res = await apiRequest(`/api/turfs?${qs.toString()}`);
      setTurfs(res.turfs || []);
      if (res.locations) setLocations(res.locations);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTurfs({});
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    loadTurfs({ q, location, maxPrice });
  };

  const handleReset = () => {
    setQ('');
    setLocation('');
    setMaxPrice('');
    loadTurfs({});
  };

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <span className="eyebrow">Explore Arenas</span>
          <h1>Browse &amp; Search Sports Turfs</h1>
          <p>Filter by venue name, area, sport type, or hourly rate and check instant slot availability.</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <form onSubmit={handleSubmit} className="filter-bar card">
            <div className="filter-grid">
              <div className="form-group">
                <label htmlFor="q">Search Turf / Sport / Facility</label>
                <input
                  type="text"
                  id="q"
                  className="form-control"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="e.g. Football, Box Cricket, Floodlights"
                />
              </div>
              <div className="form-group">
                <label htmlFor="location">Location</label>
                <select
                  id="location"
                  className="form-control"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                >
                  <option value="">All Locations</option>
                  {locations.map((loc) => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="max_price">Max Price / Hr (₹)</label>
                <select
                  id="max_price"
                  className="form-control"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                >
                  <option value="">Any Budget</option>
                  <option value="1000">Up to ₹1,000/hr</option>
                  <option value="1200">Up to ₹1,200/hr</option>
                  <option value="1500">Up to ₹1,500/hr</option>
                </select>
              </div>
              <div className="filter-actions">
                <button type="submit" className="btn btn-primary">Search Turfs</button>
                <button type="button" onClick={handleReset} className="btn btn-outline">Reset</button>
              </div>
            </div>
          </form>

          <div className="results-meta">
            <span>Showing <strong>{turfs.length}</strong> turf{turfs.length === 1 ? '' : 's'}</span>
          </div>

          {loading ? (
            <div className="empty-state">Loading turfs...</div>
          ) : turfs.length === 0 ? (
            <div className="empty-state">
              <h3>No matching turfs found</h3>
              <p>Try clearing your search keyword or adjusting the budget filter.</p>
              <button type="button" onClick={handleReset} className="btn btn-primary">Show All Turfs</button>
            </div>
          ) : (
            <div className="turf-grid">
              {turfs.map((turf) => (
                <TurfCard key={turf.id} turf={turf} showStatusBadge />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
