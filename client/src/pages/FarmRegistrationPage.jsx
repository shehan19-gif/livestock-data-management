import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/ui/Card';
import TextField from '../components/ui/TextField';
import Textarea from '../components/ui/Textarea';
import Select from '../components/ui/Select';
import Checkbox from '../components/ui/Checkbox';
import RadioGroup from '../components/ui/RadioGroup';
import Button from '../components/ui/Button';
import Alert from '../components/ui/Alert';
import './FarmRegistrationPage.css';

const INITIAL_FORM = {
  farmerName: '',
  nic: '',
  farmAddress: '',
  contactNumber: '',
  district: '',
  dsDivision: '',
  veterinaryDivision: '',
  gnDivision: '',
  farmRegNumber: '',
  officerName: '', // auto-filled from the signed-in user on mount
  dataEntered: false,
  animalType: 'cow', // Cow or Buffalo — drives the counts-matrix labels
};

/**
 * ── Animal Registration section (merged from the old Animal Registration page) ──
 * Cow/Buffalo type choice + category × breed counts matrix. Row totals and the
 * grand total are derived during render (never stored in state); labels switch
 * between cow/buffalo via CATEGORY_LABELS keyed by animal type.
 */
const BREEDS = ['european', 'indian', 'local'];

const BREED_LABELS = {
  european: 'European',
  indian: 'Indian',
  local: 'Local',
};

const CATEGORIES = ['milking', 'heifers', 'femaleCalves', 'male'];

// "Milking cows" is the only category label that differs for buffaloes, but
// every visible label is driven from this map so the whole section stays
// data-driven (no scattered ternaries).
const CATEGORY_LABELS = {
  cow: {
    milking: 'Milking cows',
    heifers: 'Heifers',
    femaleCalves: 'Female calves (under 1 year)',
    male: 'Male animals',
  },
  buffalo: {
    milking: 'Milking buffaloes',
    heifers: 'Heifers',
    femaleCalves: 'Female calves (under 1 year)',
    male: 'Male animals',
  },
};

// Used in the success summary ("cow herd" / "buffalo herd").
const ANIMAL_TYPE_NOUNS = {
  cow: 'cow',
  buffalo: 'buffalo',
};

function createInitialCounts() {
  return {
    milking: { european: '', indian: '', local: '' },
    heifers: { european: '', indian: '', local: '' },
    femaleCalves: { european: '', indian: '', local: '' },
    male: { european: '', indian: '', local: '' },
  };
}

/**
 * The 25 districts of Sri Lanka — a complete, stable, public dataset, so this
 * fixed list is safe to ship as a Select. (D/S Divisions and Veterinary
 * Divisions stay as free-text inputs until their official datasets exist, and
 * G/N Divisions are too numerous/granular for a dropdown.)
 */
const DISTRICTS = [
  'Badulla'
];

function validate(form, counts) {
  const errors = {};

  // Farmer Name
  if (!form.farmerName.trim()) {
    errors.farmerName = 'Farmer name is required.';
  } else if (form.farmerName.trim().length < 2) {
    errors.farmerName = 'Name must be at least 2 characters.';
  }

  // NIC — old 9-digit + V/X, or new 12-digit numeric (either accepted)
  if (!form.nic.trim()) {
    errors.nic = 'NIC is required.';
  } else if (!/^(\d{9}[VvXx]|\d{12})$/.test(form.nic.trim())) {
    errors.nic = 'Enter a valid NIC number (9 digits + V/X or 12 digits).';
  }

  // Farm Address
  if (!form.farmAddress.trim()) {
    errors.farmAddress = 'Farm address is required.';
  }

  // Contact Number — Sri Lankan mobile/landline (10 digits, optional leading 0)
  if (!form.contactNumber.trim()) {
    errors.contactNumber = 'Contact number is required.';
  } else if (!/^(?:\+94|0)[1-9]\d{8}$/.test(form.contactNumber.trim())) {
    errors.contactNumber = 'Enter a valid Sri Lankan phone number (e.g. 0771234567 or +94771234567).';
  }

  // District
  if (!form.district) {
    errors.district = 'Please select a district.';
  }

  // D/S Division
  if (!form.dsDivision.trim()) {
    errors.dsDivision = 'D/S Division is required.';
  }

  // Veterinary Division
  if (!form.veterinaryDivision.trim()) {
    errors.veterinaryDivision = 'Veterinary division is required.';
  }

  // G/N Division
  if (!form.gnDivision.trim()) {
    errors.gnDivision = 'G/N Division is required.';
  }

  // Farm Registration Number — manually entered, required
  if (!form.farmRegNumber.trim()) {
    errors.farmRegNumber = 'Farm registration number is required.';
  }

  // Animal counts matrix — cells may be empty (treated as 0) but must be
  // whole non-negative numbers when filled, and the submission must contain
  // at least one animal (same rule as the old Animal Registration validation).
  let anyCount = false;
  CATEGORIES.forEach((cat) => {
    BREEDS.forEach((breed) => {
      const raw = counts[cat][breed];
      const key = `${cat}.${breed}`;
      if (raw === '' || raw === undefined || raw === null) return;

      if (!/^\d+$/.test(String(raw))) {
        errors[key] = 'Enter a whole number (0 or more).';
      } else if (parseInt(raw, 10) > 0) {
        anyCount = true;
      }
    });
  });

  if (!anyCount) {
    errors.form = 'Enter at least one animal count before submitting.';
  }

  // Confirmation checkbox
  if (!form.dataEntered) {
    errors.dataEntered = 'Please confirm before submitting.';
  }

  return errors;
}

export default function FarmRegistrationPage({ user = { role: 'Technician' } }) {
  const navigate = useNavigate();

  const [form, setForm] = useState({ ...INITIAL_FORM });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState('idle'); // 'idle' | 'success' | 'error'
  const [serverError, setServerError] = useState('');
  const [confirmHint, setConfirmHint] = useState(false);
  const [createdFarm, setCreatedFarm] = useState(null);

  // Animal Registration section state — same plain useState pattern as the
  // farm fields; `animalType` lives in the flat form object above.
  const [counts, setCounts] = useState(createInitialCounts);

  // Pre-fill the read-only Officer Name from the signed-in user's profile.
  // This is the only effect this page needs — run once on mount.
  useEffect(() => {
    setForm((prev) => ({ ...prev, officerName: user?.name || '' }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateField = useCallback((name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));

    // Clear the field-level error as soon as the user edits the field
    setErrors((prev) => {
      if (prev[name]) {
        const next = { ...prev };
        delete next[name];
        return next;
      }
      return prev;
    });

    if (name === 'dataEntered' && value) {
      setConfirmHint(false);
    }

    // Reset submit status if the user changes something after success/error
    setSubmitStatus('idle');
    setServerError('');
  }, []);

  const handleChange = useCallback(
    (e) => {
      const { name, value, type, checked } = e.target;
      updateField(name, type === 'checkbox' ? checked : value);
    },
    [updateField]
  );

  const handleCountChange = useCallback((cat, breed, value) => {
    setCounts((prev) => ({
      ...prev,
      [cat]: { ...prev[cat], [breed]: value },
    }));

    // Clear the affected cell/form-level animal errors as soon as the user edits.
    setErrors((prev) => {
      const next = { ...prev };
      delete next[`${cat}.${breed}`];
      delete next.form;
      return next;
    });

    setSubmitStatus('idle');
    setServerError('');
  }, []);

  // ── Derived totals — computed inline during render, never stored in state ──
  // These MUST stay above handleSubmit: handleSubmit lists `grandTotal` in its
  // dependency array, and dependency arrays are evaluated during render. When
  // the totals were declared below handleSubmit, `grandTotal` was still in the
  // temporal dead zone at that point, so the first render threw
  // "Cannot access 'grandTotal' before initialization" and the whole page went
  // blank (no error boundary to catch it).
  const toInt = (raw) => {
    const n = parseInt(raw, 10);
    return Number.isNaN(n) ? 0 : n;
  };

  const rowTotal = (cat) =>
    BREEDS.reduce((row, breed) => row + toInt(counts[cat][breed]), 0);

  const grandTotal = CATEGORIES.reduce((sum, cat) => sum + rowTotal(cat), 0);

  const catLabel = (cat) => CATEGORY_LABELS[form.animalType][cat];

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();

      // The Register Farm button is disabled until the confirmation checkbox is
      // checked; this guard also catches Enter-key submissions from other fields.
      if (!form.dataEntered) {
        setConfirmHint(true);
        return;
      }

      const validationErrors = validate(form, counts);
      setErrors(validationErrors);
      if (Object.keys(validationErrors).length > 0) {
        return;
      }

      setIsSubmitting(true);
      setServerError('');
      setSubmitStatus('idle');

      try {
        // Simulated API call — replace with the real registration endpoint.
        // The uniqueness check for the Farm Registration Number MUST stay
        // server-side (never a client-side-only check), so the simulated
        // response rejects here on a duplicate.
        const response = await new Promise((resolve, reject) => {
          setTimeout(() => {
            const regNo = form.farmRegNumber.trim().toUpperCase();
            if (regNo === 'P-0001') {
              // Simulated duplicate already assigned in the paper register
              reject({ type: 'duplicate', field: 'farmRegNumber', message: 'This registration number is already in use.' });
            } else if (regNo === 'P-9999') {
              // Simulated server / network failure
              reject({ type: 'server', message: 'Unable to connect to the server. Please try again later.' });
            } else {
              resolve({
                id: 'FARM-' + Date.now().toString().slice(-6),
                farmRegNumber: form.farmRegNumber.trim(),
                farmerName: form.farmerName.trim(),
              });
            }
          }, 1500);
        });

        setCreatedFarm({
          id: response.id,
          farmRegNumber: response.farmRegNumber,
          farmerName: response.farmerName,
          animalType: form.animalType,
          total: grandTotal,
        });
        setSubmitStatus('success');
      } catch (err) {
        if (err.type === 'duplicate') {
          // Field-level error on the Farm Registration Number itself
          setErrors((prev) => ({ ...prev, [err.field]: err.message }));
        } else {
          setServerError(err.message || 'An unexpected error occurred. Please try again later.');
          setSubmitStatus('error');
        }
      } finally {
        setIsSubmitting(false);
      }
    },
    [form, counts, grandTotal]
  );

  // Pressing Enter inside a text/select field should attempt submission even
  // though the submit Button is disabled until the confirmation checkbox is
  // checked — so the missing-confirmation hint can surface instead of the
  // attempt being silently dropped. Textareas keep newline behaviour.
  const handleFormKeyDown = useCallback(
    (e) => {
      if (e.key !== 'Enter') return;
      const target = e.target;
      const tag = target && target.tagName;
      if (tag !== 'INPUT' && tag !== 'SELECT') return;
      if (target.type === 'checkbox' || target.type === 'radio' || target.readOnly) return;
      e.preventDefault();
      handleSubmit(e);
    },
    [handleSubmit]
  );

  const handleReset = useCallback(() => {
    setForm({ ...INITIAL_FORM, officerName: user?.name || '' });
    setCounts(createInitialCounts());
    setErrors({});
    setSubmitStatus('idle');
    setServerError('');
    setConfirmHint(false);
    setCreatedFarm(null);
  }, [user]);

  const handleBackToDashboard = useCallback(() => {
    navigate('/dashboard');
  }, [navigate]);

  // ----- Success state (replaces the form) -----
  if (submitStatus === 'success' && createdFarm) {
    return (
      <div className="farm-registration">
        <div className="farm-registration__container">
          <div className="farm-registration__header">
            <h2 className="farm-registration__heading">Register New Farm</h2>
          </div>
          <Card className="farm-registration__card">
            <Alert variant="success" className="farm-registration__success-alert">
              <p className="farm-registration__success-title">
                Farm and animals registered successfully
              </p>
              <p className="farm-registration__success-detail">
                <strong>Farm Registration Number:</strong> {createdFarm.farmRegNumber}
              </p>
              <p className="farm-registration__success-detail">
                <strong>Farmer name:</strong> {createdFarm.farmerName}
              </p>
              <p className="farm-registration__success-detail">
                <strong>
                  {createdFarm.total} {createdFarm.total === 1 ? 'animal' : 'animals'}
                </strong>{' '}
                registered to <strong>Farm {createdFarm.farmRegNumber}</strong> for{' '}
                {createdFarm.farmerName} ({ANIMAL_TYPE_NOUNS[createdFarm.animalType]} herd).
              </p>
            </Alert>
            <div className="farm-registration__success-actions">
              <Button variant="primary" onClick={handleReset}>
                Register another farm
              </Button>
              <Button variant="secondary" onClick={handleBackToDashboard}>
                Back to dashboard
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  // ----- Form state -----
  return (
    <div className="farm-registration">
      <div className="farm-registration__container">
        <div className="farm-registration__header">
          <h2 className="farm-registration__heading">Register New Farm</h2>
          <p className="farm-registration__subtext">
            Enter the farmer's details and their farm's administrative information.
          </p>
        </div>

        {serverError && (
          <Alert variant="error" className="farm-registration__server-error">
            {serverError}
          </Alert>
        )}

        <Card className="farm-registration__card">
          <form onSubmit={handleSubmit} onKeyDown={handleFormKeyDown} noValidate>
            {/* ── Section A: Farmer Details ── */}
            <section className="farm-registration__section" aria-labelledby="farmer-details-heading">
              <h3 id="farmer-details-heading" className="farm-registration__section-heading">
                Farmer Details
              </h3>
              <div className="farm-registration__farmer-grid">
                <TextField
                  id="farmerName"
                  name="farmerName"
                  label="Farmer Name"
                  placeholder="e.g. K. G. Jayasundara"
                  value={form.farmerName}
                  onChange={handleChange}
                  error={errors.farmerName}
                  required
                  disabled={isSubmitting}
                />
                <TextField
                  id="nic"
                  name="nic"
                  label="NIC"
                  placeholder="e.g. 199012345678 or 901234567V"
                  value={form.nic}
                  onChange={handleChange}
                  error={errors.nic}
                  required
                  disabled={isSubmitting}
                />
                <Textarea
                  id="farmAddress"
                  name="farmAddress"
                  label="Farm Address"
                  rows={3}
                  placeholder="e.g. No. 45, Temple Road, Kottagoda, Haliela"
                  value={form.farmAddress}
                  onChange={handleChange}
                  error={errors.farmAddress}
                  required
                  disabled={isSubmitting}
                />
                <TextField
                  id="contactNumber"
                  name="contactNumber"
                  label="Contact Number"
                  type="tel"
                  placeholder="e.g. 0771234567"
                  value={form.contactNumber}
                  onChange={handleChange}
                  error={errors.contactNumber}
                  required
                  disabled={isSubmitting}
                />
                <Select
                  id="district"
                  name="district"
                  label="District"
                  value={form.district}
                  // Select.jsx does not forward `name` to the <select>, so the
                  // field is updated explicitly here.
                  onChange={(e) => updateField('district', e.target.value)}
                  options={DISTRICTS}
                  placeholder="Select district…"
                  error={errors.district}
                  required
                  disabled={isSubmitting}
                />
                <TextField
                  id="dsDivision"
                  name="dsDivision"
                  label="Divisional Secretariat Division (D/S Division)"
                  placeholder="e.g. Haliela D/S Division"
                  helperText="Currently a free-text entry. Convert to a dropdown filtered by District once the official D/S Division dataset is available."
                  value={form.dsDivision}
                  onChange={handleChange}
                  error={errors.dsDivision}
                  required
                  disabled={isSubmitting}
                />
                <TextField
                  id="veterinaryDivision"
                  name="veterinaryDivision"
                  label="Veterinary Division"
                  placeholder="e.g. Haliela Veterinary Division"
                  helperText="Currently a free-text entry. Convert to a fixed dropdown once the official Veterinary Division list is available."
                  value={form.veterinaryDivision}
                  onChange={handleChange}
                  error={errors.veterinaryDivision}
                  required
                  disabled={isSubmitting}
                />
                <TextField
                  id="gnDivision"
                  name="gnDivision"
                  label="Grama Niladhari Division (G/N Division)"
                  placeholder="e.g. Kottagoda"
                  value={form.gnDivision}
                  onChange={handleChange}
                  error={errors.gnDivision}
                  required
                  disabled={isSubmitting}
                />
              </div>
            </section>

            {/* ── Section B: Animal Registration ── */}
            <section className="farm-registration__section" aria-labelledby="animal-registration-heading">
              <h3 id="animal-registration-heading" className="farm-registration__section-heading">
                Animal Registration
              </h3>

              {/* Step A — Animal type */}
              <div className="farm-registration__animal-step" aria-labelledby="animal-type-heading">
                <h4 id="animal-type-heading" className="farm-registration__step-heading">
                  Animal Type
                </h4>
                <RadioGroup
                  name="animalType"
                  label="Choose the type of animal you are registering"
                  value={form.animalType}
                  onChange={handleChange}
                  options={[
                    {
                      value: 'cow',
                      label: 'Cow',
                      hint: 'Dairy and beef cattle',
                    },
                    {
                      value: 'buffalo',
                      label: 'Buffalo',
                      hint: 'Water buffalo',
                    },
                  ]}
                  disabled={isSubmitting}
                />
              </div>

              {/* Step B — Counts matrix */}
              <div className="farm-registration__animal-step" aria-labelledby="counts-heading">
                <h4 id="counts-heading" className="farm-registration__step-heading">
                  Animal Counts by Category and Breed
                </h4>
                <p className="farm-registration__step-hint">
                  Enter the number of animals in each category and breed for this farm. Empty cells
                  count as 0 — the whole herd is submitted together.
                </p>

                {errors.form && (
                  <p className="farm-registration__form-error" role="alert">
                    {errors.form}
                  </p>
                )}

                <div className="farm-registration__matrix-scroll">
                  <table className="counts-matrix">
                    <thead>
                      <tr>
                        <th scope="col" className="counts-matrix__category-head">
                          Category
                        </th>
                        {BREEDS.map((breed) => (
                          <th key={breed} scope="col">
                            {BREED_LABELS[breed]}
                          </th>
                        ))}
                        <th scope="col" className="counts-matrix__total-head">
                          Total
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {CATEGORIES.map((cat) => (
                        <tr key={cat}>
                          <th scope="row" className="counts-matrix__category-cell">
                            {catLabel(cat)}
                          </th>
                          {BREEDS.map((breed) => {
                            const cellId = `count-${cat}-${breed}`;
                            const fieldError = errors[`${cat}.${breed}`];
                            return (
                              <td key={breed} className="counts-matrix__cell">
                                <TextField
                                  id={cellId}
                                  type="number"
                                  inputMode="numeric"
                                  min={0}
                                  step={1}
                                  label={BREED_LABELS[breed]}
                                  aria-label={`${catLabel(cat)}, ${BREED_LABELS[breed]}`}
                                  value={counts[cat][breed]}
                                  onChange={(e) => handleCountChange(cat, breed, e.target.value)}
                                  error={fieldError}
                                  disabled={isSubmitting}
                                  className="counts-matrix__input-field"
                                />
                              </td>
                            );
                          })}
                          <td className="counts-matrix__total-cell">
                            <span className="counts-matrix__total-mobile-label">Total</span>
                            <strong className="counts-matrix__row-total-value">{rowTotal(cat)}</strong>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="counts-matrix__grand-total">
                  <span className="counts-matrix__grand-total-label">Total animals in this submission</span>
                  <strong className="counts-matrix__grand-total-value">{grandTotal}</strong>
                </p>
              </div>
            </section>

            {/* ── Section C: For Office Use ── */}
            <section className="farm-registration__office-section" aria-labelledby="office-use-heading">
              <h3 id="office-use-heading" className="farm-registration__section-heading">
                For Office Use
              </h3>
              <div className="farm-registration__office-grid">
                <TextField
                  id="farmRegNumber"
                  name="farmRegNumber"
                  label="Farm Registration Number"
                  placeholder="e.g. 000000000"
                  helperText="Enter the number exactly as recorded on the existing paper register (Veterinary Division prefix + sequential number). The system checks it for duplicates before saving."
                  value={form.farmRegNumber}
                  onChange={handleChange}
                  error={errors.farmRegNumber}
                  required
                  disabled={isSubmitting}
                />
                <TextField
                  id="officerName"
                  name="officerName"
                  label="Officer Name"
                  placeholder="Auto-filled from signed-in user"
                  value={form.officerName}
                  onChange={handleChange}
                  readOnly
                  aria-readonly="true"
                  className="farm-registration__readonly-field"
                />
                <div className="farm-registration__confirm-group">
                  <Checkbox
                    id="dataEntered"
                    name="dataEntered"
                    label="Data entered into the system"
                    checked={form.dataEntered}
                    onChange={handleChange}
                    disabled={isSubmitting}
                    aria-describedby={confirmHint && !form.dataEntered ? 'dataEntered-hint' : undefined}
                  />
                  {confirmHint && !form.dataEntered && (
                    <p id="dataEntered-hint" className="farm-registration__confirm-hint">
                      Please confirm before submitting.
                    </p>
                  )}
                </div>
              </div>
            </section>
{/* Mobile-only repeat of the grand total, directly above the buttons:
                on phones the matrix's own grand total scrolls out of view before
                the action row, so the same figure is echoed here. Hidden from
                768px up by CSS (aria-hidden — the matrix total is already read). */}
            <div className="farm-registration__actions-total" aria-hidden="true">
              <span className="farm-registration__actions-total-label">Animals in this submission</span>
              <strong className="farm-registration__actions-total-value">{grandTotal}</strong>
            </div>

            {/* ── Action row ── */}
            <div className="farm-registration__actions">
              <Button
                type="button"
                variant="ghost"
                onClick={handleBackToDashboard}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={isSubmitting || !form.dataEntered}
                loading={isSubmitting}
                loadingText="Registering…"
              >
                Register Farm
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
