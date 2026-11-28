import React from 'react';

export default function StatCard({ label, value, subtext, icon: Icon, color = '#4f46e5', bg = '#eef2ff' }) {
  return (
    <div className="stat-card">
      {Icon && (
        <div className="stat-icon" style={{ backgroundColor: bg, color: color }}>
          <Icon size={24} />
        </div>
      )}
      <div className="stat-info">
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {subtext && <div className="stat-subtext">{subtext}</div>}
      </div>
    </div>
  );
}

