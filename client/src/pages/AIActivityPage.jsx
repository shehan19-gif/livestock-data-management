import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/ui/Card';
import TextField from '../components/ui/TextField';
import DateField from '../components/ui/DateField';
import RadioGroup from '../components/ui/RadioGroup';
import Checkbox from '../components/ui/Checkbox';
import Button from '../components/ui/Button';
import Alert from '../components/ui/Alert';
import './AIActivityPage.css';

/**
 * AIActivityPage — records one artificial insemination (AI) event for a specific
 * animal: technician, date, certificate and PUNGAWA (semen/sire source)
 * references, plus the animal's previous birth record when one exists.
 *
 * Flow (same lookup pattern as the farm lookup on AnimalRegistrationPage):
 * the Animal ID is looked up first with an input + Find button; once it
 * resolves, the owning Farmer ID is auto-filled and the rest of the form
 * becomes available. Nothing beyond the lookup renders or submits until an
 * animal is resolved.
 */

// Flat form object for the fields the officer types in; the animal identity
// (animalId / farmerId) and the officer's own name are separate state.
const INITIAL_FORM = {
  technicianId: '',
  aiDate: '',
  certificateNumber: '',
  pungawaNumber: '',
  pastBirthDate: '',
  pastBirthGender: '',
  confirmed: false,
};

const PAST_BIRTH_GENDER_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
];

// TODO: replace with a real API call — temporary mock animals for testing the
// lookup flow without a backend. `farmerId` uses the same identifier style as
// AnimalRegistrationPage's MOCK_FARMS (the farm registration number, e.g.
// P-0001), so the two mock datasets are consistent across pages. EM-1024 and
// EM-1030 deliberately share one farmer, so an auto-filled Farmer ID can be
// seen resolving to the same farmer for more than one animal.
const MOCK_ANIMALS = [
  { animalId: 'EM-1024', farmerId: 'P-0001' }, // W. A. S. Perera
  { animalId: 'EM-1025', farmerId: 'P-0002' }, // K. D. Silva
  { animalId: 'EM-1030', farmerId: 'P-0001' }, // W. A. S. Perera
];

// Sentinels for the simulated certificate uniqueness check / server failure
// (same idea as the Farm and Animal Registration pages' simulated responses).
const DUPLICATE_CERTIFICATE_SENTINEL = 'AI-0001';
const SUBMIT_SERVER_FAILURE_SENTINEL = 'AI-9999';

/**
 * Today as a local `YYYY-MM-DD` string (not toISOString(), which is UTC and can
 * be a day ahead for early-morning local times in Sri Lanka), so it compares
 * lexicographically with the native date inputs' values and can be passed
 * straight to DateField's `max`.
 */
function todayISO() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/**
 * Temporary animal lookup against MOCK_ANIMALS — this is what the "Find" button
 * searches. Keeps the async shape of the real endpoint it stands in for, plus a
 * short artificial delay so the button's loading state is visible and testable:
 *   TODO: replace with a real API call, e.g. GET /api/animals/:animalId
 * Resolves `null` when no animal matches (the page then shows its "No animal
 * found with this ID" field error). The owning farmer rides along on the record
 * so the Farmer ID can be auto-filled.
 */
function lookupAnimal(animalId) {
  return new Promise((resolve) => {
    setTimeout(() => {
      const searchValue = animalId.trim();
      const foundAnimal = MOCK_ANIMALS.find(
        (a) => a.animalId.toLowerCase() === searchValue.toLowerCase()
      );

      resolve(foundAnimal || null);
    }, 800);
  });
}

/**
 * Plain synchronous validation — same pattern as every other form in this
 * system (no validation library). The AI Certificate Number uniqueness check is
 * NOT done here: like every other certificate/registration number in this
 * system it stays server-side and comes back as a field-level error.
 */
function validate(form, isAnimalResolved) {
  const errors = {};

  // Animal must be resolved first
  if (!isAnimalResolved) {
    errors.animalId = 'Look up the animal before recording an AI activity.';
  }

  // Technician ID — deliberately typed in, never auto-filled from the session
  if (!form.technicianId.trim()) {
    errors.technicianId = 'Technician ID is required.';
  }

  // AI Date — required, never in the future
  if (!form.aiDate) {
    errors.aiDate = 'AI date is required.';
  } else if (form.aiDate > todayISO()) {
    errors.aiDate = 'AI date cannot be in the future.';
  }

  // AI Certificate Number — required; duplicates come back from the server
  if (!form.certificateNumber.trim()) {
    errors.certificateNumber = 'AI certificate number is required.';
  }

  // PUNGAWA number (semen/sire source)
  if (!form.pungawaNumber.trim()) {
    errors.pungawaNumber = 'PUNGAWA number is required.';
  }

  // Section B — genuinely optional, but internally consistent once filled in
  if (form.pastBirthDate) {
    if (form.pastBirthDate > todayISO()) {
      errors.pastBirthDate = 'Past birth date cannot be in the future.';
    } else if (form.aiDate && form.pastBirthDate > form.aiDate) {
      errors.pastBirthDate = 'Past birth date cannot be after the AI date.';
    }

    if (!form.pastBirthGender) {
      errors.pastBirthGender = 'Please select the calf gender.';
    }
  }

  // Confirmation checkbox
  if (!form.confirmed) {
    errors.confirmed = 'Please confirm before submitting.';
  }

  return errors;
}

/**
 * Simulated AI-activity submission — replace with a real POST. The certificate
 * uniqueness check MUST stay server-side (never a client-side-only check), so
 * the simulated response rejects on a duplicate certificate number.
 */
function recordAiActivity(payload) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const certificate = payload.certificateNumber.toUpperCase();

      if (certificate === DUPLICATE_CERTIFICATE_SENTINEL) {
        reject({
          type: 'duplicate',
          field: 'certificateNumber',
          message: 'This AI certificate number is already recorded.',
        });
        return;
      }

      if (certificate === SUBMIT_SERVER_FAILURE_SENTINEL) {
        reject({ type: 'server', message: 'Unable to connect to the server. Please try again later.' });
        return;
      }

      resolve({
        id: 'AI-' + Date.now().toString().slice(-6),
        animalId: payload.animalId,
        certificateNumber: payload.certificateNumber,
      });
    }, 1500);
  });
}

export default function AIActivityPage({ user = { role: 'Technician' } }) {
  const navigate = useNavigate();

  // ── Animal lookup / identity ──
  const [animalId, setAnimalId] = useState('');
  const [animalLookupStatus, setAnimalLookupStatus] = useState('idle'); // 'idle' | 'searching' | 'found' | 'not-found'
  const [farmerId, setFarmerId] = useState('');

  // ── Flat form object for the officer-entered AI fields ──
  const [form, setForm] = useState({ ...INITIAL_FORM });

  // ── Officer accountability (read-only, filled on mount) ──
  const [officerName, setOfficerName] = useState('');

  // ── Submission state ──
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState('idle'); // 'idle' | 'success' | 'error'
  const [serverError, setServerError] = useState('');
  const [confirmHint, setConfirmHint] = useState(false);
  const [recordedActivity, setRecordedActivity] = useState(null);

  // Pre-fill the read-only Officer Name from the signed-in user's profile — the
  // only mount effect this page needs (same as Farm/Animal Registration).
  useEffect(() => {
    setOfficerName(user?.name || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateField = useCallback((name, value) => {
    setForm((prev) => {
      const next = { ...prev, [name]: value };

      // Clearing the past birth date must reset the calf gender too, so the
      // optional section can never hold a gender without a date.
      if (name === 'pastBirthDate' && !value) {
        next.pastBirthGender = '';
      }

      return next;
    });

    // Clear the field-level error as soon as the user edits the field (clearing
    // the date also clears its dependent gender error)
    setErrors((prev) => {
      const next = { ...prev };
      let changed = false;

      if (next[name]) {
        delete next[name];
        changed = true;
      }
      if (name === 'pastBirthDate' && !value && next.pastBirthGender) {
        delete next.pastBirthGender;
        changed = true;
      }

      return changed ? next : prev;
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

  // ── Animal lookup ──
  const handleAnimalIdChange = useCallback((e) => {
    setAnimalId(e.target.value);
    setAnimalLookupStatus('idle');
    setErrors((prev) => {
      if (!prev.animalId) return prev;
      const next = { ...prev };
      delete next.animalId;
      return next;
    });
  }, []);

  // Enter inside the Animal ID field runs the lookup instead of submitting.
  const handleFindAnimal = useCallback(async () => {
    const value = animalId.trim();

    if (!value) {
      setAnimalLookupStatus('idle');
      setErrors((prev) => ({ ...prev, animalId: 'Animal ID is required.' }));
      return;
    }

    setErrors((prev) => {
      const next = { ...prev };
      delete next.animalId;
      return next;
    });
    setAnimalLookupStatus('searching');
    setServerError('');

    try {
      const animal = await lookupAnimal(value);

      if (!animal) {
        // Field-level error on the Animal ID itself; the rest of the form stays
        // hidden because no animal is resolved.
        setAnimalLookupStatus('not-found');
        setFarmerId('');
        setErrors((prev) => ({ ...prev, animalId: 'No animal found with this ID.' }));
        return;
      }

      setAnimalId(animal.animalId);
      setFarmerId(animal.farmerId);
      setAnimalLookupStatus('found');
    } catch (err) {
      // Left in place for the real endpoint: the MOCK_ANIMALS lookup above never
      // rejects, so this branch only triggers once lookupAnimal is a real fetch.
      setAnimalLookupStatus('idle');
      setServerError(err.message || 'Unable to connect to the server. Please try again later.');
    }
  }, [animalId]);

  // Enter inside the Animal ID field runs the lookup instead of submitting the
  // form (mirrors the farm lookup on Animal Registration).
  const handleLookupKeyDown = useCallback(
    (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      handleFindAnimal();
    },
    [handleFindAnimal]
  );

  // Deliberate small addition (mirrors "Change farm" on Animal Registration):
  // lets the officer back out of a wrongly resolved animal. Only the animal
  // identity is cleared — the entered AI fields are kept.
  const handleChangeAnimal = useCallback(() => {
    setAnimalId('');
    setFarmerId('');
    setAnimalLookupStatus('idle');
    setErrors((prev) => {
      const next = { ...prev };
      delete next.animalId;
      return next;
    });
  }, []);

  // ── Derived during render, never stored in state ──
  const isAnimalResolved = animalLookupStatus === 'found';

  // The calf gender is only usable once a past birth date exists (derived
  // condition, exactly like Gender → Category on Animal Registration).
  const isPastBirthGenderEnabled = Boolean(form.pastBirthDate);

  const pastBirthGenderHint = !isPastBirthGenderEnabled
    ? 'Enter past birth date first.'
    : errors.pastBirthGender
      ? undefined
      : 'Required once a past birth date is entered.';

  // Drives the Record AI Activity button: the animal is resolved and every
  // required field is filled in, with the confirmation checkbox ticked.
  const isFormComplete =
    isAnimalResolved &&
    form.technicianId.trim() !== '' &&
    form.aiDate !== '' &&
    form.certificateNumber.trim() !== '' &&
    form.pungawaNumber.trim() !== '' &&
    (!form.pastBirthDate || form.pastBirthGender !== '') &&
    form.confirmed;

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();

      // Nothing beyond the animal lookup can submit before an animal resolves
      if (!isAnimalResolved) {
        setErrors({ animalId: 'Look up the animal before recording an AI activity.' });
        return;
      }

      // The Record AI Activity button is disabled until the confirmation checkbox
      // is checked; this guard also catches Enter-key submissions.
      if (!form.confirmed) {
        setConfirmHint(true);
        return;
      }

      const validationErrors = validate(form, isAnimalResolved);
      setErrors(validationErrors);
      if (Object.keys(validationErrors).length > 0) {
        return;
      }

      setIsSubmitting(true);
      setServerError('');
      setSubmitStatus('idle');

      try {
        const response = await recordAiActivity({
          animalId,
          farmerId,
          technicianId: form.technicianId.trim(),
          aiDate: form.aiDate,
          certificateNumber: form.certificateNumber.trim(),
          pungawaNumber: form.pungawaNumber.trim(),
          pastBirthDate: form.pastBirthDate,
          pastBirthGender: form.pastBirthGender,
          officerName,
        });

        setRecordedActivity({
          id: response.id,
          animalId: response.animalId,
          certificateNumber: response.certificateNumber,
        });
        setSubmitStatus('success');
      } catch (err) {
        if (err.type === 'duplicate') {
          // Field-level error on the certificate number itself
          setErrors((prev) => ({ ...prev, [err.field]: err.message }));
        } else {
          setServerError(err.message || 'An unexpected error occurred. Please try again later.');
          setSubmitStatus('error');
        }
      } finally {
        setIsSubmitting(false);
      }
    },
    [form, animalId, farmerId, officerName, isAnimalResolved]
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
      if (target.id === 'animalIdInput') return; // handled by handleLookupKeyDown
      e.preventDefault();
      handleSubmit(e);
    },
    [handleSubmit]
  );

  /**
   * "Record another AI activity" resets the WHOLE form, including the Animal ID
   * lookup — the next AI event is normally for a different animal. Officer Name
   * is re-filled from the session.
   */
  const handleReset = useCallback(() => {
    setAnimalId('');
    setFarmerId('');
    setAnimalLookupStatus('idle');
    setForm({ ...INITIAL_FORM });
    setErrors({});
    setSubmitStatus('idle');
    setServerError('');
    setConfirmHint(false);
    setRecordedActivity(null);
  }, []);

  const handleBackToDashboard = useCallback(() => {
    navigate('/dashboard');
  }, [navigate]);

  // ----- Success state (replaces the form) -----
  if (submitStatus === 'success' && recordedActivity) {
    return (
      <div className="ai-activity">
        <div className="ai-activity__container">
          <div className="ai-activity__header">
            <h2 className="ai-activity__heading">Record AI Activity</h2>
          </div>
          <Card className="ai-activity__card">
            <Alert variant="success" className="ai-activity__success-alert">
              AI activity recorded for Animal <strong>{recordedActivity.animalId}</strong> —
              Certificate <strong>{recordedActivity.certificateNumber}</strong>.
            </Alert>
            <p className="ai-activity__success-note">
              The certificate number is now committed to the register. Use “Record another AI
              activity” to enter the next animal.
            </p>
            <div className="ai-activity__success-actions">
              <Button variant="primary" onClick={handleReset}>
                Record another AI activity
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
    <div className="ai-activity">
      <div className="ai-activity__container">
        <div className="ai-activity__header">
          <h2 className="ai-activity__heading">Record AI Activity</h2>
          <p className="ai-activity__subtext">
            Record an artificial insemination event for one animal — the technician, the
            certificate and PUNGAWA references, and the animal's previous birth if there is one.
          </p>
        </div>

        {/* Generic server / network error — every entered value stays on screen */}
        {serverError && (
          <Alert variant="error" className="ai-activity__server-error">
            {serverError}
          </Alert>
        )}

        <Card className="ai-activity__card">
          <form onSubmit={handleSubmit} onKeyDown={handleFormKeyDown} noValidate>
            {/* ── Section A: AI Activity Details ── */}
            <section className="ai-activity__section" aria-labelledby="ai-details-heading">
              <h3 id="ai-details-heading" className="ai-activity__section-heading">
                AI Activity Details
              </h3>

              <div className="ai-activity__fields-grid">
                {isAnimalResolved ? (
                  <div className="ai-activity__animal-resolved ai-activity__span-all">
                    <TextField
                      id="animalId"
                      label="Animal ID"
                      value={animalId}
                      readOnly
                      aria-readonly="true"
                      helperText="The AI activity is recorded against this animal."
                      className="ai-activity__readonly-field"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={handleChangeAnimal}
                      disabled={isSubmitting}
                      className="ai-activity__change-animal-btn"
                    >
                      Change animal
                    </Button>
                  </div>
                ) : (
                  <div className="ai-activity__lookup-row ai-activity__span-all">
                    <TextField
                      id="animalIdInput"
                      label="Animal ID"
                      placeholder="e.g. EM-1024"
                      helperText="Enter the animal's ID (ear mark) and choose Find — the rest of the form opens once the animal is found."
                      value={animalId}
                      onChange={handleAnimalIdChange}
                      onKeyDown={handleLookupKeyDown}
                      error={errors.animalId}
                      disabled={animalLookupStatus === 'searching'}
                      className="ai-activity__lookup-field"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={handleFindAnimal}
                      loading={animalLookupStatus === 'searching'}
                      loadingText="Finding…"
                      disabled={animalLookupStatus === 'searching'}
                      className="ai-activity__lookup-btn"
                    >
                      Find
                    </Button>
                  </div>
                )}

                {isAnimalResolved && (
                  <TextField
                    id="farmerId"
                    label="Farmer ID"
                    value={farmerId}
                    readOnly
                    aria-readonly="true"
                    helperText="The owning farmer, taken from the animal's record."
                    className="ai-activity__readonly-field"
                  />
                )}

                <TextField
                  id="officerName"
                  label="Officer Name"
                  placeholder="Auto-filled from signed-in user"
                  value={officerName}
                  readOnly
                  aria-readonly="true"
                  helperText="Auto-filled from your account and cannot be changed."
                  className="ai-activity__readonly-field"
                />

                {isAnimalResolved && (
                  <>
                    <TextField
                      id="technicianId"
                      name="technicianId"
                      label="Technician ID"
                      placeholder="e.g. AI-TECH-14"
                      helperText="The technician who performed this insemination — entered manually, not taken from your login."
                      value={form.technicianId}
                      onChange={handleChange}
                      error={errors.technicianId}
                      required
                      disabled={isSubmitting}
                    />

                    <DateField
                      id="aiDate"
                      name="aiDate"
                      label="AI Date"
                      value={form.aiDate}
                      onChange={handleChange}
                      error={errors.aiDate}
                      max={todayISO()}
                      helperText="Cannot be a future date."
                      required
                      disabled={isSubmitting}
                    />

                    <TextField
                      id="certificateNumber"
                      name="certificateNumber"
                      label="AI Certificate Number"
                      placeholder="e.g. AI-2024-0451"
                      helperText="The system checks it for duplicates before saving."
                      value={form.certificateNumber}
                      onChange={handleChange}
                      error={errors.certificateNumber}
                      required
                      disabled={isSubmitting}
                    />

                    <TextField
                      id="pungawaNumber"
                      name="pungawaNumber"
                      label="PUNGAWA Number"
                      placeholder="e.g. PG-3182"
                      helperText="The sire / semen source reference used for this insemination."
                      value={form.pungawaNumber}
                      onChange={handleChange}
                      error={errors.pungawaNumber}
                      required
                      disabled={isSubmitting}
                    />
                  </>
                )}

              </div>

              {!isAnimalResolved && animalLookupStatus !== 'not-found' && !errors.animalId && (
                <p className="ai-activity__lookup-hint">
                  Animal lookup first: an AI activity is always recorded against a specific
                  animal.
                </p>
              )}
            </section>

            {/* ── Section B: Previous Birth Record (optional) ── */}
            {isAnimalResolved && (
              <>
                <section className="ai-activity__section" aria-labelledby="past-birth-heading">
                  <h3 id="past-birth-heading" className="ai-activity__section-heading">
                    Previous Birth Record (optional)
                  </h3>
                  <p className="ai-activity__step-hint">
                    Leave both fields empty for an animal with no previous birth on record. If
                    this animal has an earlier birth recorded, enter its date and the calf's
                    gender.
                  </p>

                  <div className="ai-activity__past-birth-grid">
                    <DateField
                      id="pastBirthDate"
                      name="pastBirthDate"
                      label="Past Birth Date (optional)"
                      value={form.pastBirthDate}
                      onChange={handleChange}
                      error={errors.pastBirthDate}
                      max={form.aiDate || todayISO()}
                      helperText="A previous birth must predate this AI event."
                      disabled={isSubmitting}
                    />

                    <div className="ai-activity__radio-field">
                      <RadioGroup
                        name="pastBirthGender"
                        label="Past Birth — Calf Gender"
                        hint={pastBirthGenderHint}
                        value={form.pastBirthGender}
                        onChange={handleChange}
                        options={PAST_BIRTH_GENDER_OPTIONS}
                        disabled={isSubmitting || !isPastBirthGenderEnabled}
                        className="ai-activity__past-birth-gender-group"
                      />
                      {errors.pastBirthGender && (
                        <p className="ai-activity__field-error" role="alert">
                          {errors.pastBirthGender}
                        </p>
                      )}
                    </div>
                  </div>
                </section>

                {/* ── Section C: For Office Use / confirmation ── */}
                <section
                  className="ai-activity__section ai-activity__confirm-section"
                  aria-labelledby="office-use-heading"
                >
                  <h3 id="office-use-heading" className="ai-activity__section-heading">
                    For Office Use
                  </h3>
                  <div className="ai-activity__confirm-group">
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
                      <p id="confirmed-hint" className="ai-activity__confirm-hint">
                        Please confirm before submitting.
                      </p>
                    )}
                  </div>
                </section>

                {/* ── Action row ── */}
                <div className="ai-activity__actions">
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
                    loadingText="Recording…"
                  >
                    Record AI Activity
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

