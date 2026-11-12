import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Card from '../components/ui/Card';
import TextField from '../components/ui/TextField';
import DateField from '../components/ui/DateField';
import RadioGroup from '../components/ui/RadioGroup';
import Checkbox from '../components/ui/Checkbox';
import Button from '../components/ui/Button';
import Alert from '../components/ui/Alert';
import {
  createAnimal,
  buildAnimalPayload,
  findFarmByRegNumber,
  ANIMAL_CONSTANTS,
} from '../api/animalsApi';
import './AnimalRegistrationPage.css';

/**
 * AnimalRegistrationPage — registers ONE individual animal at a time against an
 * already-registered farm (ear mark, birth date, gender, category, breed).
 *
 * This is deliberately separate from the animal-count matrix that lives inside
 * FarmRegistrationPage.jsx: that section records aggregate herd counts at farm
 * registration time, this page records individually identified animals. Nothing
 * in FarmRegistrationPage was touched to add this page.
 *
 * Flow:
 *   - Arriving from a farm's context (?farm=P-0001 or location.state) → the farm
 *     registration number is already known, so the animal form is ready to fill.
 *   - Arriving from the dashboard module card → a one-field farm lookup step
 *     first; once the farm is found the animal form opens below it.
 */

// Only the animal's own fields live in the flat form object; the farm and
// officer context are separate state (they survive "Register another animal").
/**
 * Ear Mark must be exactly 5 digits (e.g. 00015 or 48213). Kept as one named
 * constant so the allowed format is a one-line change.
 */
const EAR_MARK_PATTERN = /^\d{5}$/;

const INITIAL_FORM = {
  earMark: '',
  name: '', // optional animal name
  birthDate: '',
  gender: '',
  category: '',
  breed: '',
  breedDetail: '', // only relevant when breed is Hybrid
  confirmed: false,
};

const GENDER_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
];

const BREED_OPTIONS = [
  { value: 'Hybrid', label: 'Hybrid' },
  { value: 'Local', label: 'Local' },
];

const BREED_DETAIL_OPTIONS = [
  { value: 'European', label: 'European' },
  { value: 'Indian', label: 'Indian' },
];

/**
 * Category is driven by the selected gender: three of the four category values
 * are inherently female and the male bucket has only one meaningful value, so
 * the four options are never shown as one flat list. Declared as a lookup map so
 * the options list stays a derived value (computed from `gender` during render)
 * rather than duplicate state.
 */
const CATEGORY_OPTIONS_BY_GENDER = {
  female: [
    { value: 'milking', label: 'Milking cow' },
    { value: 'heifers', label: 'Heifers' },
    { value: 'femaleCalf', label: 'Female calf (under a year old)' },
  ],
  male: [{ value: 'male', label: 'Male animals' }],
};

/**
 * Which category should be selected after a gender change? Male has exactly one
 * meaningful value, so it is auto-selected (the group is then disabled); for
 * Female, the previous pick is kept only if it is still offered — otherwise it
 * is cleared, so the form can never hold a stale, invalid value (e.g. switching
 * from Female/Heifers to Male must land on "Male animals", not Heifers).
 */
function resolveCategoryForGender(gender, currentCategory) {
  const options = CATEGORY_OPTIONS_BY_GENDER[gender] || [];

  if (options.length === 1) {
    return options[0].value;
  }

  return options.some((opt) => opt.value === currentCategory) ? currentCategory : '';
}

/**
 * Which breed detail should be kept after a breed change? Switching to Local
 * clears a stale European/Indian pick so it can never be submitted; switching
 * to Hybrid starts empty (the user must pick European or Indian).
 */
function resolveBreedDetailForBreed(breed, currentBreedDetail) {
  if (breed === 'Local') return '';
  return breed === 'Hybrid' ? '' : currentBreedDetail;
}

/**
 * Today as a local `YYYY-MM-DD` string. Built from local date parts (not
 * toISOString(), which is UTC and can be a day ahead for early-morning local
 * times in Sri Lanka) so it can be compared lexicographically with the native
 * date input's value and used directly as DateField's `max`.
 */
function todayISO() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/**
 * Plain synchronous validation — same pattern as every other form in this
 * system (no validation library). Ear-mark uniqueness is NOT checked here: that
 * stays server-side, exactly like the Farm Registration Number check.
 */
function validate(form, farmRegNumber) {
  const errors = {};

  // Farm context — the animal cannot be registered without a farm
  if (!farmRegNumber) {
    errors.farmRegNumber = 'Find the farm before registering an animal.';
  }

  // Ear Mark — exactly 5 digits, digits only
  if (!form.earMark.trim()) {
    errors.earMark = 'Ear mark is required.';
  } else if (!EAR_MARK_PATTERN.test(form.earMark)) {
    errors.earMark = 'Ear mark must be exactly 5 digits.';
  }

  // Birth Date — required, never in the future
  if (!form.birthDate) {
    errors.birthDate = 'Birth date is required.';
  } else if (form.birthDate > todayISO()) {
    errors.birthDate = 'Birth date cannot be in the future.';
  }

  // Gender — drives the category options
  if (!form.gender) {
    errors.gender = 'Please select a gender.';
  }

  // Category — only surfaced once a gender is chosen (the gender error covers
  // the empty case, and Male auto-selects its single value)
  if (form.gender && !form.category) {
    errors.category = 'Please select a category.';
  }

  // Breed
  if (!form.breed) {
    errors.breed = 'Please select a breed.';
  }

  // Breed Details — required only when Breed is Hybrid
  if (form.breed === 'Hybrid' && !form.breedDetail) {
    errors.breedDetail = 'Please select the breed details.';
  }

  // Confirmation checkbox
  if (!form.confirmed) {
    errors.confirmed = 'Please confirm before submitting.';
  }

  return errors;
}

export default function AnimalRegistrationPage({ user = { role: 'Technician' } }) {
  const navigate = useNavigate();
  const location = useLocation();

  // ── Flat form state for the animal's own fields ──
  const [form, setForm] = useState({ ...INITIAL_FORM });

  // ── Farm / officer context (separate from the animal fields, so they can
  //    survive "Register another animal") ──
  const [farmRegNumber, setFarmRegNumber] = useState('');
  const [officerNumber, setOfficerNumber] = useState(''); // auto-filled, display-only
  const [farmerId, setFarmerId] = useState(''); // the farm's database _id (sent as farmerId)
  const [farmLookupValue, setFarmLookupValue] = useState('');
  const [farmLookupStatus, setFarmLookupStatus] = useState('idle'); // 'idle' | 'searching' | 'not-found'

  // ── Submission state ──
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState('idle'); // 'idle' | 'success' | 'error'
  const [serverError, setServerError] = useState('');
  const [confirmHint, setConfirmHint] = useState(false);
  const [registeredAnimal, setRegisteredAnimal] = useState(null);

  // Read the farm context once on mount:
  //  - `?farm=P-0001` (query param) or location.state.farmRegNumber (route state
  //    from a farm's "Add Animal" link) resolves the farm through the real
  //    lookup so farmerId is set and the Farmer ID field fills in.
  //  - Officer Number is auto-filled from the signed-in user's profile and is
  //    never editable (same accountability rule as Officer Name elsewhere).
  useEffect(() => {
    setOfficerNumber(user?.employeeId || user?.employeeID || user?.username || '');

    let cancelled = false;

    (async () => {
      const params = new URLSearchParams(location.search);
      const fromQuery = params.get('farm') || '';
      const fromState = location.state?.farmRegNumber || location.state?.farm || '';
      const incomingFarm = (fromState || fromQuery).trim();

      if (incomingFarm) {
        setFarmRegNumber(incomingFarm);
        setFarmLookupValue(incomingFarm);
        setFarmLookupStatus('searching');

        try {
          const farms = await findFarmByRegNumber(incomingFarm);
          if (cancelled) return;

          const exact = farms.find(
            (f) => String(f.farmRegNumber).trim().toLowerCase() === incomingFarm.toLowerCase()
          );

          if (exact) {
            setFarmerId(String(exact._id));
            setFarmLookupStatus('idle');
          } else {
            setFarmLookupStatus('not-found');
          }
        } catch (err) {
          if (cancelled) return;
          setFarmLookupStatus('idle');
          setServerError(
            err.message || 'Unable to connect to the server. Please try again later.'
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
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

    if (name === 'confirmed' && value) {
      setConfirmHint(false);
    }

    // Reset submit status if the user changes something after success/error
    setSubmitStatus('idle');
    setServerError('');
  }, []);

  const handleChange = useCallback(
    (e) => {
      const { name, value, type, checked } = e.target;
      let nextValue = type === 'checkbox' ? checked : value;

      // Ear Mark: typed or pasted input is sanitised to digits only,
      // capped at 5 characters (the field itself keeps leading zeros).
      if (name === 'earMark') {
        nextValue = String(nextValue).replace(/\D/g, '').slice(0, 5);
      }

      updateField(name, nextValue);
    },
    [updateField]
  );

  /**
   * Gender change also re-derives Category via resolveCategoryForGender — Male
   * auto-selects its single value, Female keeps only a still-valid pick.
   */
  const handleGenderChange = useCallback((e) => {
    const nextGender = e.target.value;

    setForm((prev) => ({
      ...prev,
      gender: nextGender,
      category: resolveCategoryForGender(nextGender, prev.category),
    }));

    setErrors((prev) => {
      const next = { ...prev };
      delete next.gender;
      delete next.category;
      return next;
    });

    setSubmitStatus('idle');
    setServerError('');
  }, []);

  /**
   * Breed change re-derives Breed Details via resolveBreedDetailForBreed —
   * switching to Local clears a stale European/Indian pick; switching to Hybrid
   * starts empty so the user must choose European or Indian.
   */
  const handleBreedChange = useCallback((e) => {
    const nextBreed = e.target.value;

    setForm((prev) => ({
      ...prev,
      breed: nextBreed,
      breedDetail: resolveBreedDetailForBreed(nextBreed, prev.breedDetail),
    }));

    setErrors((prev) => {
      const next = { ...prev };
      delete next.breed;
      delete next.breedDetail;
      return next;
    });

    setSubmitStatus('idle');
    setServerError('');
  }, []);

  // ── Derived during render, never stored in state ──
  const isFarmResolved = farmRegNumber !== '';
  const categoryOptions = CATEGORY_OPTIONS_BY_GENDER[form.gender] || [];
  const categoryHint = !form.gender
    ? 'Select gender first.'
    : form.gender === 'male'
      ? 'Only one category applies to male animals, so it is selected automatically.'
      : 'Required. Choose the category that matches the animal.';

  // Drives the Register Animal button: every required field is filled in and the
  // confirmation checkbox is ticked. Breed Details is required only for Hybrid.
  const isFormComplete =
    EAR_MARK_PATTERN.test(form.earMark) &&
    form.birthDate !== '' &&
    form.gender !== '' &&
    form.category !== '' &&
    form.breed !== '' &&
    (form.breed !== 'Hybrid' || form.breedDetail !== '') &&
    form.confirmed;

  // ── Farm lookup (only needed when the page is opened without farm context) ──
  const handleFindFarm = useCallback(async () => {
    const value = farmLookupValue.trim();

    if (!value) {
      setFarmLookupStatus('idle');
      setErrors((prev) => ({ ...prev, farmRegNumber: 'Farm registration number is required.' }));
      return;
    }

    setErrors((prev) => {
      const next = { ...prev };
      delete next.farmRegNumber;
      return next;
    });
    setFarmLookupStatus('searching');
    setServerError('');

    try {
      const farms = await findFarmByRegNumber(value);

      // Take only the farm whose farmRegNumber equals the typed value exactly
      // (case-insensitive, trimmed). Partial matches from the search do not
      // count — never silently pick the first result.
      const exact = farms.find(
        (f) => String(f.farmRegNumber).trim().toLowerCase() === value.toLowerCase()
      );

      if (!exact) {
        setFarmLookupStatus('not-found');
        return;
      }

      setFarmRegNumber(exact.farmRegNumber);
      setFarmerId(String(exact._id));
      setFarmLookupValue(exact.farmRegNumber);
      setFarmLookupStatus('idle');
    } catch (err) {
      // Any failure other than 404 (not found) goes to the server-error alert.
      setFarmLookupStatus('idle');
      setServerError(err.message || 'Unable to connect to the server. Please try again later.');
    }
  }, [farmLookupValue]);

  const handleLookupChange = useCallback((e) => {
    setFarmLookupValue(e.target.value);
    setFarmLookupStatus('idle');
    // The previously resolved farm no longer applies to the new lookup value.
    setFarmRegNumber('');
    setFarmerId('');
    setErrors((prev) => {
      if (!prev.farmRegNumber) return prev;
      const next = { ...prev };
      delete next.farmRegNumber;
      return next;
    });
  }, []);

  // Enter inside the farm lookup field runs the lookup instead of submitting.
  const handleLookupKeyDown = useCallback(
    (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      handleFindFarm();
    },
    [handleFindFarm]
  );

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();

      if (!isFarmResolved) {
        setErrors({ farmRegNumber: 'Find the farm before registering an animal.' });
        return;
      }

      // farmerId must be a valid 24-hex MongoDB ObjectId before calling the API.
      if (!farmerId || !/^[0-9a-fA-F]{24}$/.test(farmerId)) {
        setFarmLookupStatus('not-found');
        setErrors((prev) => ({ ...prev, farmRegNumber: 'Farm not resolved — please find the farm again.' }));
        return;
      }

      // The Register Animal button is disabled until the confirmation checkbox is
      // checked; this guard also catches Enter-key submissions from other fields.
      if (!form.confirmed) {
        setConfirmHint(true);
        return;
      }

      const validationErrors = validate(form, farmRegNumber);
      setErrors(validationErrors);
      if (Object.keys(validationErrors).length > 0) {
        return;
      }

      setIsSubmitting(true);
      setServerError('');
      setSubmitStatus('idle');

      try {
        const body = await createAnimal(buildAnimalPayload(form, farmerId));
        const animal = body.data;

        setRegisteredAnimal({
          id: animal._id,
          earMark: animal.earMark,
          farmRegNumber,
        });
        setSubmitStatus('success');
      } catch (err) {
        // 401 — session expired (copy the Farm Registration form's pattern).
        if (err.status === 401) {
          window.location.assign('/login');
          return;
        }

        // 409 — ear mark already exists for this farmer → field-level error.
        if (err.status === 409) {
          setErrors((prev) => ({
            ...prev,
            earMark: err.message || 'This ear mark is already registered for this farm.',
          }));
          setSubmitStatus('error');
          return;
        }

        // 404 — farmer not found: go back to the farm lookup step, keep animal fields.
        if (err.status === 404) {
          setFarmRegNumber('');
          setFarmerId('');
          setFarmLookupValue('');
          setFarmLookupStatus('not-found');
          setServerError(err.message || 'Farm not found. Please find the farm again.');
          setSubmitStatus('error');
          return;
        }

        // 403 — no permission (e.g. an Admin on a Technician-only route).
        if (err.status === 403) {
          setServerError("You don't have permission to register animals.");
          setSubmitStatus('error');
          return;
        }

        // 400 / 500 / network failure — the backend's message, or the existing
        // generic message when the backend sent none. Entered data stays on screen.
        setServerError(err.message || 'Unable to connect to the server. Please try again later.');
        setSubmitStatus('error');
      } finally {
        setIsSubmitting(false);
      }
    },
    [form, farmRegNumber, farmerId, isFarmResolved]
  );

  // Pressing Enter inside a text/date field should attempt submission even though
  // the submit Button is disabled until every field is valid and confirmed — so
  // the missing-confirmation hint can surface instead of being silently dropped.
  const handleFormKeyDown = useCallback(
    (e) => {
      if (e.key !== 'Enter') return;
      const target = e.target;
      const tag = target && target.tagName;
      if (tag !== 'INPUT' && tag !== 'SELECT') return;
      if (target.type === 'checkbox' || target.type === 'radio' || target.readOnly) return;
      if (target.name === 'farmLookupValue') return; // handled by handleLookupKeyDown
      e.preventDefault();
      handleSubmit(e);
    },
    [handleSubmit]
  );

  /**
   * "Register another animal" resets ONLY the animal-specific fields. Farm
   * Registration Number, Farmer ID and the resolved farm stay filled, because
   * the officer is very likely entering a whole herd for the same farm in one
   * visit.
   */
  const handleRegisterAnother = useCallback(() => {
    setForm({ ...INITIAL_FORM });
    setErrors({});
    setSubmitStatus('idle');
    setServerError('');
    setConfirmHint(false);
    setRegisteredAnimal(null);
  }, []);

  // Deliberate small addition: lets the officer back out of a wrongly found farm
  // (clears the farm context only — the animal fields are left untouched).
  const handleChangeFarm = useCallback(() => {
    setFarmRegNumber('');
    setFarmerId('');
    setFarmLookupValue('');
    setFarmLookupStatus('idle');
    setErrors((prev) => {
      const next = { ...prev };
      delete next.farmRegNumber;
      return next;
    });
  }, []);

  const handleBackToDashboard = useCallback(() => {
    navigate('/dashboard');
  }, [navigate]);

  // ----- Success state (replaces the form) -----
  if (submitStatus === 'success' && registeredAnimal) {
    return (
      <div className="animal-registration">
        <div className="animal-registration__container">
          <div className="animal-registration__header">
            <h2 className="animal-registration__heading">Register Animal</h2>
          </div>
          <Card className="animal-registration__card">
            <Alert variant="success" className="animal-registration__success-alert">
              Animal registered — Ear Mark <strong>{registeredAnimal.earMark}</strong> added
              to Farm <strong>{registeredAnimal.farmRegNumber}</strong>.
            </Alert>
            <p className="animal-registration__success-note">
              The farm number and officer number stay filled in, so you can keep adding animals
              for this farm one after another.
            </p>
            <div className="animal-registration__success-actions">
              <Button variant="primary" onClick={handleRegisterAnother}>
                Register another animal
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
    <div className="animal-registration">
      <div className="animal-registration__container">
        <div className="animal-registration__header">
          <h2 className="animal-registration__heading">Register Animal</h2>
          <p className="animal-registration__subtext">
            Register one animal at a time against a farm that is already registered in the
            system. The farm and officer details are filled in for you.
          </p>
        </div>

        {/* Generic server / network error — every entered value stays on screen */}
        {serverError && (
          <Alert variant="error" className="animal-registration__server-error">
            {serverError}
          </Alert>
        )}

        <Card className="animal-registration__card">
          <form onSubmit={handleSubmit} onKeyDown={handleFormKeyDown} noValidate>
            {/* ── Section A: Farm & Officer (system-filled, read-only) ── */}
            <section
              className="animal-registration__section animal-registration__context-section"
              aria-labelledby="farm-context-heading"
            >
              <h3 id="farm-context-heading" className="animal-registration__section-heading">
                Farm &amp; Officer
              </h3>

              {/* Farmer ID — the farm's database _id, filled automatically once
                   the farm is found. Disabled, never editable. */}
              <TextField
                id="farmerId"
                name="farmerId"
                label="Farmer ID"
                placeholder="Filled automatically when the farm is found."
                helperText="Taken from the farm you found. It cannot be changed."
                value={farmerId}
                readOnly
                aria-readonly="true"
                disabled
                className="animal-registration__readonly-field"
              />

              <div className="animal-registration__context-grid">
                {isFarmResolved ? (
                  <div className="animal-registration__farm-resolved">
                    <TextField
                      id="farmRegNumber"
                      name="farmRegNumber"
                      label="Farm Registration Number"
                      value={farmRegNumber}
                      readOnly
                      aria-readonly="true"
                      helperText="The animal is registered against this farm."
                      className="animal-registration__readonly-field"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={handleChangeFarm}
                      disabled={isSubmitting}
                      className="animal-registration__change-farm-btn"
                    >
                      Change farm
                    </Button>
                  </div>
                ) : (
                  <div className="animal-registration__lookup-row">
                    <TextField
                      id="farmLookupValue"
                      name="farmLookupValue"
                      label="Farm Registration Number"
                      placeholder="e.g. P-0001"
                      helperText="Enter the farm's registration number and choose Find — the animal details below open once the farm is found."
                      value={farmLookupValue}
                      onChange={handleLookupChange}
                      onKeyDown={handleLookupKeyDown}
                      error={errors.farmRegNumber}
                      disabled={farmLookupStatus === 'searching'}
                      className="animal-registration__lookup-field"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={handleFindFarm}
                      loading={farmLookupStatus === 'searching'}
                      loadingText="Finding…"
                      disabled={farmLookupStatus === 'searching'}
                      className="animal-registration__lookup-btn"
                    >
                      Find
                    </Button>
                  </div>
                )}

                <TextField
                  id="officerNumber"
                  name="officerNumber"
                  label="Officer Number"
                  placeholder="Auto-filled from signed-in user"
                  helperText="Auto-filled from your account and cannot be changed."
                  value={officerNumber}
                  readOnly
                  aria-readonly="true"
                  className="animal-registration__readonly-field"
                />
              </div>

              {farmLookupStatus === 'not-found' && (
                <Alert variant="error" className="animal-registration__lookup-alert">
                  No farm found with that registration number. Check the number, or register the
                  farm first.
                </Alert>
              )}

              {!isFarmResolved && farmLookupStatus === 'idle' && !errors.farmRegNumber && (
                <p className="animal-registration__lookup-hint">
                  Farm lookup first: an animal can only be registered against a farm that is
                  already in the system.
                </p>
              )}
            </section>

            {/* ── Section B: Animal Details (only once the farm is resolved) ── */}
            {isFarmResolved && (
              <>
                <section
                  className="animal-registration__section"
                  aria-labelledby="animal-details-heading"
                >
                  <h3 id="animal-details-heading" className="animal-registration__section-heading">
                    Animal Details
                  </h3>
                  <div className="animal-registration__fields-grid">
                    <TextField
                      id="earMark"
                      name="earMark"
                      label="Ear Mark"
                      placeholder="e.g. EM-1024"
                      helperText="The animal's unique 5-digit tag number. The system checks it for duplicates before saving."
                      value={form.earMark}
                      onChange={handleChange}
                      error={errors.earMark}
                      required
                      inputMode="numeric"
                      maxLength={5}
                      autoComplete="off"
                      disabled={isSubmitting}
                    />

                    <TextField
                      id="name"
                      name="name"
                      label="Animal Name"
                      placeholder="e.g. Nandi"
                      helperText="Optional."
                      value={form.name}
                      onChange={handleChange}
                      error={errors.name}
                      disabled={isSubmitting}
                    />

                    <DateField
                      id="birthDate"
                      name="birthDate"
                      label="Birth Date"
                      value={form.birthDate}
                      onChange={handleChange}
                      error={errors.birthDate}
                      max={todayISO()}
                      helperText="Cannot be a future date."
                      required
                      disabled={isSubmitting}
                    />

                    <div className="animal-registration__radio-field">
                      <RadioGroup
                        name="gender"
                        label="Gender"
                        hint="Required. The gender you choose determines the available categories."
                        value={form.gender}
                        onChange={handleGenderChange}
                        options={GENDER_OPTIONS}
                        disabled={isSubmitting}
                        className="animal-registration__gender-group"
                      />
                      {errors.gender && (
                        <p className="animal-registration__field-error" role="alert">
                          {errors.gender}
                        </p>
                      )}
                    </div>

                    <div className="animal-registration__radio-field">
                      <RadioGroup
                        name="category"
                        label="Category"
                        hint={categoryHint}
                        value={form.category}
                        onChange={handleChange}
                        options={categoryOptions}
                        disabled={isSubmitting || !form.gender}
                        className="animal-registration__category-group"
                      />
                      {errors.category && (
                        <p className="animal-registration__field-error" role="alert">
                          {errors.category}
                        </p>
                      )}
                    </div>

                    <div className="animal-registration__radio-field animal-registration__radio-field--wide">
                      <RadioGroup
                        name="breed"
                        label="Breed"
                        hint="Required."
                        value={form.breed}
                        onChange={handleBreedChange}
                        options={BREED_OPTIONS}
                        disabled={isSubmitting}
                        className="animal-registration__breed-group"
                      />
                      {errors.breed && (
                        <p className="animal-registration__field-error" role="alert">
                          {errors.breed}
                        </p>
                      )}
                    </div>

                    {form.breed === 'Hybrid' && (
                      <div className="animal-registration__radio-field animal-registration__radio-field--wide">
                        <RadioGroup
                          name="breedDetail"
                          label="Breed Details"
                          hint="Required for Hybrid animals."
                          value={form.breedDetail}
                          onChange={handleChange}
                          options={BREED_DETAIL_OPTIONS}
                          disabled={isSubmitting}
                          className="animal-registration__breed-detail-group"
                        />
                        {errors.breedDetail && (
                          <p className="animal-registration__field-error" role="alert">
                            {errors.breedDetail}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </section>

                {/* ── Section C: For Office Use / confirmation ── */}
                <section
                  className="animal-registration__section animal-registration__confirm-section"
                  aria-labelledby="office-use-heading"
                >
                  <h3 id="office-use-heading" className="animal-registration__section-heading">
                    For Office Use
                  </h3>
                  <div className="animal-registration__confirm-group">
                    <Checkbox
                      id="confirmed"
                      name="confirmed"
                      label="All details are correct"
                      checked={form.confirmed}
                      onChange={handleChange}
                      disabled={isSubmitting}
                      aria-describedby={
                        confirmHint && !form.confirmed ? 'confirmed-hint' : undefined
                      }
                    />
                    {confirmHint && !form.confirmed && (
                      <p id="confirmed-hint" className="animal-registration__confirm-hint">
                        Please confirm before submitting.
                      </p>
                    )}
                  </div>
                </section>

                {/* ── Action row ── */}
                <div className="animal-registration__actions">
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
                    disabled={isSubmitting || !isFormComplete}
                    loading={isSubmitting}
                    loadingText="Registering…"
                  >
                    Register Animal
                  </Button>
                </div>

              </>
            )}

          </form>
        </Card>
      </div>
    </div>
  );
}

