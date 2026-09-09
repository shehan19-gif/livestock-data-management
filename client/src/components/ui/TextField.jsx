import React from 'react';
import './TextField.css';

export default function TextField({
  id,
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  error,
  helperText,
  autoComplete,
  disabled = false,
  required = false,
  className = '',
  ...props
}) {
  const errorId = id ? `${id}-error` : undefined;
  const helperId = id ? `${id}-helper` : undefined;

  return (
    <div className={`text-field ${error ? 'text-field--error' : ''} ${className}`}>
      {label && (
        <label htmlFor={id} className="text-field__label">
          {label}
          {required && <span className="text-field__required" aria-hidden="true"> *</span>}
        </label>
      )}
      <div className="text-field__input-wrapper">
        <input
          id={id}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          required={required}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={
            error ? errorId : helperText ? helperId : undefined
          }
          className="text-field__input"
          {...props}
        />
      </div>
      {error && (
        <p id={errorId} className="text-field__error" role="alert">
          {error}
        </p>
      )}
      {helperText && !error && (
        <p id={helperId} className="text-field__helper">
          {helperText}
        </p>
      )}
    </div>
  );
}