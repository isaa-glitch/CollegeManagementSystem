import React from 'react';

export default function StatusBadge({ status, label }) {
  if (!status) return null;
  const s = String(status).toLowerCase();
  const displayLabel = label || status;

  let className = 'badge ';

  if (s === 'present' || s === 'active' || s === 'good standing') {
    className += 'badge-present';
  } else if (s === 'absent' || s === 'inactive' || s === 'rejected' || s === 'defaulter') {
    className += s === 'defaulter' ? 'badge-defaulter' : 'badge-absent';
  } else if (s === 'pending' || s === 'partial' || s === 'warning') {
    className += 'badge-warning';
  } else if (s === 'approved') {
    className += 'badge-present';
  } else {
    className += 'badge-info';
  }

  return (
    <span className={className}>
      <span style={{
        width: '6px',
        height: '6px',
        borderRadius: '50%',
        backgroundColor: 'currentColor'
      }} />
      {displayLabel}
    </span>
  );
}

