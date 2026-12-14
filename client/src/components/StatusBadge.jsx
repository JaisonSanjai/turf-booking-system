import React from 'react';

export function BookingStatusBadge({ status }) {
  const cls =
    status === 'Confirmed'
      ? 'badge-success'
      : status === 'Cancelled'
      ? 'badge-danger'
      : 'badge-warning';
  return <span className={`badge ${cls}`}>{status || 'Pending'}</span>;
}

export function PaymentStatusBadge({ status }) {
  const cls =
    status === 'Paid'
      ? 'badge-success'
      : status === 'Failed'
      ? 'badge-danger'
      : status === 'Refunded'
      ? 'badge-info'
      : 'badge-warning';
  return <span className={`badge ${cls}`}>{status || 'Pending'}</span>;
}
