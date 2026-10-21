import React from 'react';
import './DateField.css';

/**
 * DateField — a date input, following TextField's exact prop/style pattern.
 * Used for an individual animal's Birth Date. Native <input type="date"> gives
 * us the platform date picker and full keyboard accessibility with no library.
 *
 * `min`/`max` accept ISO `YYYY-MM-DD` strings and are passed straight through
 * to the browser; server-side validation stays the source of truth.
 */
export default function DateField({
  id,
  name,
  label,
  value,
  onChange,
  error,
  helperText,
  min,
  max,
  disabled = false,
  required = false,
  className = '',
  ...props
}) {
  const errorId = id ? `${id}-error` : undefined;
  const helperId = id ? `${id}-helper` : undefined;

  return (
    <div className={`date-field ${error ? 'date-field--error' : ''} ${className}`}>
      {label && (
        <label htmlFor={id} className="date-field__label">
          {label}
          {required && <span className="date-field__required" aria-hidden="true"> *</span>}
        </label>
      )}
      <div className="date-field__input-wrapper">
        <input
          id={id}
          name={name}
          type="date"
          value={value}
          onChange={onChange}
          min={min}
          max={max}
          disabled={disabled}
          required={required}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errorId : helperText ? helperId : undefined}
          className="date-field__input"
          {...props}
        />
      </div>
      {error && (
        <p id={errorId} className="date-field__error" role="alert">
          {error}
        </p>
      )}
      {helperText && !error && (
        <p id={helperId} className="date-field__helper">
          {helperText}
        </p>
      )}
    </div>
  );
}