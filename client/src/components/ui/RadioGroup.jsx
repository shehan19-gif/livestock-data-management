import React from 'react';
import './RadioGroup.css';

/**
 * RadioGroup — a fieldset-based radio group for mutually exclusive choices
 * (e.g. Cow / Buffalo on the Animal Registration page).
 *
 * Built from the same visual language as Checkbox.jsx: a real <input type="radio">
 * visually hidden, a custom circle indicator in its place, 44px+ touch targets,
 * and a visible 2px focus ring on :focus-visible. The options render as selectable
 * cards (border + padding) so two short choices (Cow / Buffalo) read as a
 * segmented-style picker that fits the rest of the form.
 *
 * Props mirror the other form primitives — there is no validation/error state here
 * because the animal-type step is always valid (one of the options is preselected).
 */
export default function RadioGroup({
  name,
  label,
  value,
  onChange,
  options = [],
  disabled = false,
  className = '',
  hint,
}) {
  return (
    <fieldset className={`radio-group ${className}`} disabled={disabled}>
      {label && <legend className="radio-group__legend">{label}</legend>}
      {hint && <p className="radio-group__hint">{hint}</p>}
      <div className="radio-group__options">
        {options.map((opt) => {
          const id = `${name}-${opt.value}`;
          const checked = value === opt.value;
          return (
            <label
              key={opt.value}
              className={`radio-group__option ${checked ? 'radio-group__option--checked' : ''}`}
            >
              <input
                id={id}
                type="radio"
                name={name}
                value={opt.value}
                checked={checked}
                onChange={onChange}
                disabled={disabled}
                className="radio-group__input"
              />
              <span className="radio-group__visual" aria-hidden="true" />
              <span className="radio-group__option-text">
                <span className="radio-group__option-label">{opt.label}</span>
                {opt.hint && <span className="radio-group__option-hint">{opt.hint}</span>}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}