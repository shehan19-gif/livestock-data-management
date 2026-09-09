import React from 'react';
import './ModuleCard.css';

/**
 * ModuleCard — a single clickable dashboard module entry point.
 * Renders as a real <button> for keyboard/screen-reader semantics
 * (never a <div onClick>). Icon is a simple inline SVG from the
 * same stroke-icon family used across the app (see Alert.jsx).
 */
export default function ModuleCard({
  icon,
  title,
  description,
  onClick,
  loading = false,
  className = '',
}) {
  if (loading) {
    return (
      <div className={`module-card module-card--loading ${className}`} aria-hidden="true">
        <span className="module-card__skeleton module-card__skeleton--icon" />
        <span className="module-card__skeleton module-card__skeleton--title" />
        <span className="module-card__skeleton module-card__skeleton--desc" />
      </div>
    );
  }

  return (
    <button
      type="button"
      className={`module-card ${className}`}
      onClick={onClick}
    >
      <span className="module-card__icon" aria-hidden="true">
        {icon}
      </span>
      <span className="module-card__title">{title}</span>
      <span className="module-card__description">{description}</span>
    </button>
  );
}
