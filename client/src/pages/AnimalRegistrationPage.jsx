import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Card from '../components/ui/Card';
import TextField from '../components/ui/TextField';
import DateField from '../components/ui/DateField';
import RadioGroup from '../components/ui/RadioGroup';
import Checkbox from '../components/ui/Checkbox';
import Button from '../components/ui/Button';
import Alert from '../components/ui/Alert';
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
const INITIAL_FORM = {
  earMark: '',
  birthDate: '',
  gender: '',
  category: '',
  breed: '',
  confirmed: false,
};

const GENDER_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
];

const BREED_OPTIONS = [
  { value: 'european', label: 'European' },
  { value: 'indian', label: 'Indian' },
  { value: 'local', label: 'Local' },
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

  // Ear Mark — the animal's unique identifier
  if (!form.earMark.trim()) {
    errors.earMark = 'Ear mark is required.';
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

  // Confirmation checkbox
  if (!form.confirmed) {
    errors.confirmed = 'Please confirm before submitting.';
  }

  return errors;
}

// TODO: replace with a real API call — temporary mock data for testing the farm
// lookup flow without a backend (same idea as the stubbed async helpers elsewhere
// in the app while their endpoints don't exist yet).
const MOCK_FARMS = [
  {
    registrationNumber: 'P-0001',
    farmerName: 'W. A. S. Perera',
    address: 'No. 45, Temple Road, Negombo',
    nic: '198745612345',
  },
  {
    registrationNumber: 'P-0002',
    farmerName: 'K. D. Silva',
    address: 'Galle Road, Kalutara',
    nic: '905432198V',
  },
  {
    registrationNumber: 'P-0003',
    farmerName: 'M. G. Fernando',
    address: 'Main Street, Kurunegala',
    nic: '199233045678',
  },
];

// Sentinels for the simulated animal submission below (mirrors the Farm
// Registration page). The farm lookup no longer needs one: it searches
// MOCK_FARMS, so any registration number outside that list is "not found".
const DUPLICATE_EAR_MARK_SENTINEL = 'EM-0001';
const SUBMIT_SERVER_FAILURE_SENTINEL = 'EM-9999';

/**
 * Temporary farm lookup — this is what the "Find" button searches against.
 * Keeps the async shape of the real endpoint it stands in for, plus a short
 * artificial delay so the button's loading state is visible and testable:
 *   TODO: replace with a real API call, e.g. GET /api/farms/:registrationNumber
 * Resolves `null` when no farm matches (the page then shows its "no farm found"
 * alert). The matched farmer details ride along on the record, ready for use
 * when the farm summary is displayed.
 */
function lookupFarm(registrationNumber) {
  return new Promise((resolve) => {
    setTimeout(() => {
      const searchValue = registrationNumber.trim();
      const foundFarm = MOCK_FARMS.find(
        (f) => f.registrationNumber.toLowerCase() === searchValue.toLowerCase()
      );

      if (!foundFarm) {
        resolve(null);
        return;
      }

      // `farmRegNumber` is normalised on so the page's own contract does not
      // depend on the mock's field name (`registrationNumber`).
      resolve({ ...foundFarm, farmRegNumber: foundFarm.registrationNumber });
    }, 800);
  });
}

/**
 * Simulated animal registration — replace with a real POST. The ear-mark
 * uniqueness check MUST stay server-side (never a client-side-only check), so
 * the simulated response rejects on a duplicate ear mark.
 */
function registerAnimal(payload) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const mark = payload.earMark.toUpperCase();
      if (mark === DUPLICATE_EAR_MARK_SENTINEL) {
        reject({
          type: 'duplicate',
          field: 'earMark',
          message: 'This ear mark is already registered to another animal.',
        });
        return;
      }
      if (mark === SUBMIT_SERVER_FAILURE_SENTINEL) {
        reject({ type: 'server', message: 'Unable to connect to the server. Please try again later.' });
        return;
      }
      resolve({
        id: 'ANIMAL-' + Date.now().toString().slice(-6),
        earMark: payload.earMark,
        farmRegNumber: payload.farmRegNumber,
      });
    }, 1500);
  });
}

export default function AnimalRegistrationPage({ user = { role: 'Technician' } }) {
  const navigate = useNavigate();
  const location = useLocation();

  // ── Flat form state for the animal's own fields ──
  const [form, setForm] = useState({ ...INITIAL_FORM });

  // ── Farm / officer context (separate from the animal fields, so they can
  //    survive "Register another animal") ──
  const [farmRegNumber, setFarmRegNumber] = useState('');
  const [officerNumber, setOfficerNumber] = useState('');
  const [farmLookupValue, setFarmLookupValue] = useState('');
  const [farmLookupStatus, setFarmLookupStatus] = useState('idle'); // 'idle' | 'searching' | 'not-found'

  // ── Submission state ──
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState('idle'); // 'idle' | 'success' | 'error'
  const [serverError, setServerError] = useState('');
  const [confirmHint, setConfirmHint] = useState(false);
  const [registeredAnimal, setRegisteredAnimal] = useState(null);

  // Read the farm context and the officer's own number once on mount:
  //  - `?farm=P-0001` (query param) or location.state.farmRegNumber (route state
  //    from a farm's "Add Animal" link) resolves the farm without a lookup.
  //  - Officer Number is auto-filled from the signed-in user's profile and is
  //    never editable (same accountability rule as Officer Name elsewhere).
  useEffect(() => {
    setOfficerNumber(user?.employeeId || user?.employeeID || user?.username || '');

    const params = new URLSearchParams(location.search);
    const fromQuery = params.get('farm') || '';
    const fromState = location.state?.farmRegNumber || location.state?.farm || '';
    const incomingFarm = (fromState || fromQuery).trim();

    if (incomingFarm) {
      setFarmRegNumber(incomingFarm);
      setFarmLookupValue(incomingFarm);
    }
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
      updateField(name, type === 'checkbox' ? checked : value);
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

  // ── Derived during render, never stored in state ──
  const isFarmResolved = farmRegNumber !== '';
  const categoryOptions = CATEGORY_OPTIONS_BY_GENDER[form.gender] || [];
  const categoryHint = !form.gender
    ? 'Select gender first.'
    : form.gender === 'male'
      ? 'Only one category applies to male animals, so it is selected automatically.'
      : 'Required. Choose the category that matches the animal.';

  // Drives the Register Animal button: every required field is filled in and the
  // confirmation checkbox is ticked.
  const isFormComplete =
    form.earMark.trim() !== '' &&
    form.birthDate !== '' &&
    form.gender !== '' &&
    form.category !== '' &&
    form.breed !== '' &&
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
      const farm = await lookupFarm(value);

      if (!farm) {
        // No separate verify step here: a found farm goes straight into the form.
        setFarmLookupStatus('not-found');
        return;
      }

      setFarmRegNumber(farm.farmRegNumber);
      setFarmLookupValue(farm.farmRegNumber);
      setFarmLookupStatus('idle');
    } catch (err) {
      // Left in place for the real endpoint: the MOCK_FARMS lookup above never
      // rejects, so this branch only triggers once lookupFarm is a real fetch.
      setFarmLookupStatus('idle');
      setServerError(err.message || 'Unable to connect to the server. Please try again later.');
    }
  }, [farmLookupValue]);

  const handleLookupChange = useCallback((e) => {
    setFarmLookupValue(e.target.value);
    setFarmLookupStatus('idle');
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
        const response = await registerAnimal({
          earMark: form.earMark.trim(),
          birthDate: form.birthDate,
          gender: form.gender,
          category: form.category,
          breed: form.breed,
          farmRegNumber,
          officerNumber,
        });

        setRegisteredAnimal({
          id: response.id,
          earMark: response.earMark,
          farmRegNumber: response.farmRegNumber,
        });
        setSubmitStatus('success');
      } catch (err) {
        if (err.type === 'duplicate') {
          // Field-level error on the Ear Mark itself
          setErrors((prev) => ({ ...prev, [err.field]: err.message }));
        } else {
          setServerError(err.message || 'An unexpected error occurred. Please try again later.');
          setSubmitStatus('error');
        }
      } finally {
        setIsSubmitting(false);
      }
    },
    [form, farmRegNumber, officerNumber, isFarmResolved]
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
   * Registration Number and Officer Number stay filled, because the officer is
   * very likely entering a whole herd for the same farm in one visit.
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
                      helperText="Enter the farm's registration number and choose Find - the animal details below open once the farm is found."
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
                      helperText="The animal's unique tag. The system checks it for duplicates before saving."
                      value={form.earMark}
                      onChange={handleChange}
                      error={errors.earMark}
                      required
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
                        onChange={handleChange}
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

