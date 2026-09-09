import React from 'react';
import './StatCard.css';

/**
 * StatCard — a single quick-stat tile for the dashboard stats strip.
 * Shows a number, a label, and an optional simple trend string
 * (e.g. "+12 this month"). No charts/sparklines — text only.
 */
export default function StatCard({
  label,
  value,
  trend,
  loading = false,
  className = '',
}) {
  if (loading) {
    return (
      <div className={`stat-card stat-card--loading ${className}`} aria-hidden="true">
        <span className="stat-card__skeleton stat-card__skeleton--value" />
        <span className="stat-card__skeleton stat-card__skeleton--label" />
      </div>
    );
  }

  return (
    <div className={`stat-card ${className}`}>
      <p className="stat-card__value">{value}</p>
      <p className="stat-card__label">{label}</p>
      {trend && <p className="stat-card__trend">{trend}</p>}
    </div>
  );
}
