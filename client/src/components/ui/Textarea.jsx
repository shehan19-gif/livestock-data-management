import React from 'react';
import './Textarea.css';

/**
 * Textarea — multi-line text input, mirroring TextField's API and styling.
 * Used for the Farm Address field. Kept as a tiny addition (the prompt allows
 * a smallest-possible new primitive rather than styling a textarea inline).
 */
export default function Textarea({
  id,
  name,
  label,
  value,
  onChange,
  placeholder,
  error,
  helperText,
  rows = 3,
  disabled = false,
  required = false,
  className = '',
  ...props
}) {
  const errorId = id ? `${id}-error` : undefined;
  const helperId = id ? `${id}-helper` : undefined;

  return (
    <div className={`textarea-field ${error ? 'textarea-field--error' : ''} ${className}`}>
      {label && (
        <label htmlFor={id} className="textarea-field__label">
          {label}
          {required && <span className="textarea-field__required" aria-hidden="true"> *</span>}
        </label>
      )}
      <textarea
        id={id}
        name={name}
        rows={rows}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : helperText ? helperId : undefined}
        className="textarea-field__input"
        {...props}
      />
      {error && (
        <p id={errorId} className="textarea-field__error" role="alert">
          {error}
        </p>
      )}
      {helperText && !error && (
        <p id={helperId} className="textarea-field__helper">
          {helperText}
        </p>
      )}
    </div>
  );
}