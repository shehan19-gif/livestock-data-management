import React from 'react';
import './Select.css';

export default function Select({
  id,
  label,
  value,
  onChange,
  options = [],
  placeholder = 'Select...',
  error = '',
  disabled = false,
  required = false,
  onBlur,
}) {
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={`select-field ${error ? 'select-field--error' : ''}`}>
      <label htmlFor={id} className="select-field__label">
        {label}
        {required && <span className="select-field__required" aria-hidden="true"> *</span>}
      </label>
      <div className="select-field__wrapper">
        <select
          id={id}
          className="select-field__input"
          value={value}
          onChange={onChange}
          disabled={disabled}
          required={required}
          aria-invalid={!!error}
          aria-describedby={errorId}
          onBlur={onBlur}
        >
          <option value="" disabled>
            {placeholder}
          </option>
          {options.map((opt) => (
            <option key={typeof opt === 'string' ? opt : opt.value} value={typeof opt === 'string' ? opt : opt.value}>
              {typeof opt === 'string' ? opt : opt.label}
            </option>
          ))}
        </select>
        <svg
          className="select-field__chevron"
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      {error && (
        <p id={errorId} className="select-field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}