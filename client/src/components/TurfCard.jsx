import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { formatCurrency, parseFacilities, turfImageUrl } from '../utils/format';

export default function TurfCard({ turf, showStatusBadge = false }) {
  const facilities = parseFacilities(turf.facilities);
  const isAvailable = turf.status === 'available';

  return (
    <article className="turf-card">
      <div className="turf-card-media">
        <img src={turfImageUrl(turf.image_path)} alt={turf.turf_name} loading="lazy" />
        <span className="sport-tag">{turf.sport_type}</span>
        <span className="price-pill">
          {formatCurrency(turf.price_per_hour)} <small>/hr</small>
        </span>
      </div>
      <div className="turf-card-body">
        <div className="turf-title-row">
          <h3>{turf.turf_name}</h3>
          {showStatusBadge && (
            <span className={`badge ${isAvailable ? 'badge-success' : 'badge-danger'}`}>
              {isAvailable ? 'Open' : 'Maintenance'}
            </span>
          )}
        </div>
        <p className="turf-location">
          <MapPin size={15} className="icon-inline" />
          <span>{turf.location}</span>
        </p>
        {showStatusBadge && (
          <p className="turf-specs-line">
            {turf.surface_type} &bull; {turf.dimensions}
          </p>
        )}
        <p className="turf-desc">
          {turf.description.length > 115 ? `${turf.description.slice(0, 115)}...` : turf.description}
        </p>

        <div className="facility-chips">
          {facilities.slice(0, 3).map((fac) => (
            <span className="chip" key={fac}>
              {fac}
            </span>
          ))}
          {facilities.length > 3 && (
            <span className="chip chip-muted">+{facilities.length - 3} more</span>
          )}
        </div>

        <div className="turf-card-actions">
          <Link to={`/turfs/${turf.id}`} className="btn btn-outline btn-sm">
            Details
          </Link>
          {isAvailable ? (
            <Link to={`/booking?turf_id=${turf.id}`} className="btn btn-primary btn-sm">
              Book Slot
            </Link>
          ) : (
            <button type="button" className="btn btn-outline btn-sm" disabled>
              Unavailable
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
