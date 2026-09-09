import React from 'react';
import './ActivityListItem.css';

/**
 * ActivityListItem — a single row of the dashboard's Recent Activity panel.
 * Always renders a real <li> (valid inside a <ul> list, including the
 * loading skeleton state). Shows the action description, who performed it,
 * and a relative timestamp.
 */
export default function ActivityListItem({
  action,
  actor,
  time,
  loading = false,
  className = '',
}) {
  if (loading) {
    return (
      <li className={`activity-item activity-item--loading ${className}`} aria-hidden="true">
        <span className="activity-item__skeleton activity-item__skeleton--action" />
        <span className="activity-item__skeleton activity-item__skeleton--meta" />
      </li>
    );
  }

  return (
    <li className={`activity-item ${className}`}>
      <p className="activity-item__action">{action}</p>
      <p className="activity-item__meta">
        {actor && <span className="activity-item__actor">{actor}</span>}
        {actor && time && (
          <span className="activity-item__separator" aria-hidden="true">
            ·
          </span>
        )}
        {time && <time className="activity-item__time">{time}</time>}
      </p>
    </li>
  );
}