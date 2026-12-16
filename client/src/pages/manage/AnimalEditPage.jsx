import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Card from '../../components/ui/Card';
import TextField from '../../components/ui/TextField';
import DateField from '../../components/ui/DateField';
import RadioGroup from '../../components/ui/RadioGroup';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import { getAnimal, updateAnimal } from '../../api/animalsEditApi';
import { ANIMAL_CONSTANTS } from '../../api/animalsApi';
import { buildAnimalUpdate, isValidMongoId } from '../../utils/editMappers';
import '../AnimalRegistrationPage.css';
import './manage.css';

/**
 * AnimalEditPage — edit a registered animal. Same fields, controls, labels and
 * validation wording as AnimalRegistrationPage. Ear Mark and the owning farm
 * cannot be changed (read-only). Only changed fields are sent.
 */

const COLOMBO_OFFSET_MS = (5 * 60 + 30) * 60 * 1000; // UTC+05:30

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

// Same rule as the registration page: gender drives the category options.
const CATEGORY_OPTIONS_BY_GENDER = {
  female: [
    { value: 'milking', label: 'Milking cow' },
    { value: 'heifers', label: 'Heifers' },
    { value: 'femaleCalf', label: 'Female calf (under a year old)' },
  ],
  male: [{ value: 'male', label: 'Male animals' }],
};

// Stored category values vary; map them case-insensitively to the form keys.
const CATEGORY_KEY = {
  milking: 'milking',
  heifer: 'heifers',
  heifers: 'heifers',
  cub: 'femaleCalf',
  cubs: 'femaleCalf',
  calf: 'femaleCalf',
  femalecalf: 'femaleCalf',
  bull: 'male',
  bulls: 'male',
  male: 'male',
};

function lower(value) {
  return value == null ? '' : String(value).trim().toLowerCase();
}

function resolveCategoryForGender(gender, currentCategory) {
  const options = CATEGORY_OPTIONS_BY_GENDER[gender] || [];
  if (options.length === 1) return options[0].value;
  return options.some((opt) => opt.value === currentCategory) ? currentCategory : '';
}

function resolveBreedDetailForBreed(breed, currentBreedDetail) {
  if (breed === 'Local') return '';
  return breed === 'Hybrid' ? '' : currentBreedDetail;
}

function todayISO() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

// ISO timestamp → YYYY-MM-DD as the date was in Sri Lanka.
function toColomboDate(value) {
  if (!value) return '';
  const t = new Date(value).getTime();
  if (Number.isNaN(t)) return '';
  const d = new Date(t + COLOMBO_OFFSET_MS);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

function formatDateTime(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Colombo',
  });
}

function registeredLine(record) {
  const username =
    record?.technicianId && typeof record.technicianId === 'object' ? record.technicianId.username : '';
  const date = formatDateTime(record?.createdAt);
  if (username && date) return `Registered by ${username} on ${date}`;
  if (username) return `Registered by ${username}`;
  if (date) return `Registered on ${date}`;
  return '';
}

/**
 * Stored record → { form, original }. `original` is the record with the
 * stored values normalised to what buildAnimalUpdate compares against, so an
 * unchanged birth date / gender / category / breed is not sent.
 */
function normaliseAnimal(animal) {
  const gender = lower(animal.gender) === 'male' || lower(animal.gender) === 'female' ? lower(animal.gender) : '';
  const categoryKey = CATEGORY_KEY[lower(animal.category)] || '';
  const categoryAllowed = (CATEGORY_OPTIONS_BY_GENDER[gender] || []).some((o) => o.value === categoryKey);
  const breed = lower(animal.breed) === 'hybrid' ? 'Hybrid' : lower(animal.breed) === 'local' ? 'Local' : '';
  const detailKey = lower(animal.breedDetail);
  const breedDetail =
    breed === 'Hybrid' && (detailKey === 'european' || detailKey === 'indian')
      ? detailKey.charAt(0).toUpperCase() + detailKey.slice(1)
      : '';
  const birthDate = toColomboDate(animal.birthDate);
  const name = animal.name == null ? '' : String(animal.name).trim();

  return {
    form: {
      name,
      birthDate,
      gender,
      category: categoryAllowed ? categoryKey : '',
      breed,
      breedDetail,
    },
    original: {
      ...animal,
      name,
      birthDate,
      gender: gender ? ANIMAL_CONSTANTS.GENDER_TO_API[gender] : animal.gender,
      category: categoryKey ? ANIMAL_CONSTANTS.CATEGORY_TO_API[categoryKey] : animal.category,
      breed: breed || animal.breed,
      breedDetail: breedDetail || animal.breedDetail,
    },
  };
}

function validate(form) {
  const errors = {};

  if (!form.birthDate) {
    errors.birthDate = 'Birth date is required.';
  } else if (form.birthDate > todayISO()) {
    errors.birthDate = 'Birth date cannot be in the future.';
  }

  if (!form.gender) {
    errors.gender = 'Please select a gender.';
  }

  if (form.gender && !form.category) {
    errors.category = 'Please select a category.';
  }

  if (!form.breed) {
    errors.breed = 'Please select a breed.';
  }

  if (form.breed === 'Hybrid' && !form.breedDetail) {
    errors.breedDetail = 'Please select the breed details.';
  }

  return errors;
}

function ReadOnlyField({ label, value }) {
  return (
    <div className="manage-readonly">
      <span className="manage-readonly__label">{label}</span>
      <span className="manage-readonly__value">{value || '—'}</span>
      <span className="manage-readonly__hint">Cannot be changed.</span>
    </div>
  );
}

export default function AnimalEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const validId = isValidMongoId(id);

  const [animal, setAnimal] = useState(null);
  const [original, setOriginal] = useState(null);
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(validId);
  const [loadError, setLoadError] = useState('');

  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState('');
  const [noChanges, setNoChanges] = useState(false);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // ----- Load the animal -----
  useEffect(() => {
    if (!validId) return undefined;
    let cancelled = false;

    setLoading(true);
    setLoadError('');

    getAnimal(id)
      .then((body) => {
        if (cancelled) return;
        const record = body?.data ?? body?.animal ?? null;
        if (!record) {
          setLoadError('Animal not found.');
        } else {
          const { form: values, original: normalised } = normaliseAnimal(record);
          setAnimal(record);
          setOriginal(normalised);
          setForm(values);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 401) {
          window.location.assign('/login');
          return;
        }
        setLoadError(err.message || 'Unable to load the animal.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, validId]);

  // ----- Field handlers -----
  const clearErrors = useCallback((...names) => {
    setErrors((prev) => {
      if (!names.some((n) => prev[n])) return prev;
      const next = { ...prev };
      names.forEach((n) => delete next[n]);
      return next;
    });
    setServerError('');
    setNoChanges(false);
  }, []);

  const handleChange = useCallback(
    (e) => {
      const { name, value } = e.target;
      setForm((prev) => ({ ...prev, [name]: value }));
      clearErrors(name);
    },
    [clearErrors]
  );

  const handleGenderChange = useCallback(
    (e) => {
      const nextGender = e.target.value;
      setForm((prev) => ({
        ...prev,
        gender: nextGender,
        category: resolveCategoryForGender(nextGender, prev.category),
      }));
      clearErrors('gender', 'category');
    },
    [clearErrors]
  );

  const handleBreedChange = useCallback(
    (e) => {
      const nextBreed = e.target.value;
      setForm((prev) => ({
        ...prev,
        breed: nextBreed,
        breedDetail: resolveBreedDetailForBreed(nextBreed, prev.breedDetail),
      }));
      clearErrors('breed', 'breedDetail');
    },
    [clearErrors]
  );

  // ----- Submit -----
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    const validationErrors = validate(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    const built = buildAnimalUpdate(original, form);
    if (!built) {
      setNoChanges(true);
      return;
    }

    const changed = { ...built };
    // Local must not send a breed detail.
    if (changed.breed === 'Local') delete changed.breedDetail;
    // The backend applies breedDetail only together with breed, so a
    // European ↔ Indian change on a Hybrid animal also sends breed: 'Hybrid'.
    if (changed.breedDetail !== undefined && changed.breed === undefined && form.breed === 'Hybrid') {
      changed.breed = 'Hybrid';
    }

    setSaving(true);
    setServerError('');
    setNoChanges(false);
    try {
      await updateAnimal(id, changed);
      if (!mountedRef.current) return;
      navigate('/animals/manage', { state: { notice: `Animal ${animal.earMark} was updated.` } });
    } catch (err) {
      if (!mountedRef.current) return;
      if (err.status === 401) {
        window.location.assign('/login');
        return;
      }
      setServerError(err.message || 'Unable to save the changes. Please try again.');
      setSaving(false);
    }
  };

  const backLink = (
    <Link to="/animals/manage" className="manage-edit__back">
      &larr; Back to Manage Animals
    </Link>
  );

  // ----- Standalone states -----
  if (!validId || loading || loadError || !form) {
    return (
      <div className="animal-registration">
        <div className="animal-registration__container">
          <div className="animal-registration__header">
            <h2 className="animal-registration__heading">Edit Animal</h2>
          </div>
          {!validId ? (
            <Alert variant="error">This animal id is not valid.</Alert>
          ) : loading ? (
            <Card className="animal-registration__card">
              <p className="manage__status" role="status" aria-live="polite">Loading animal…</p>
            </Card>
          ) : (
            <Alert variant="error">{loadError || 'Animal not found.'}</Alert>
          )}
          {!loading && backLink}
        </div>
      </div>
    );
  }

  const farm = animal?.farmerId && typeof animal.farmerId === 'object' ? animal.farmerId : null;
  const farmRegNumber = farm?.farmRegNumber ?? farm?.farmRegnumber ?? '';
  const categoryOptions = CATEGORY_OPTIONS_BY_GENDER[form.gender] || [];
  const categoryHint = !form.gender
    ? 'Select gender first.'
    : form.gender === 'male'
      ? 'Only one category applies to male animals, so it is selected automatically.'
      : 'Required. Choose the category that matches the animal.';
  const metaLine = registeredLine(animal);

  return (
    <div className="animal-registration">
      <div className="animal-registration__container">
        <div className="animal-registration__header">
          <h2 className="animal-registration__heading">Edit Animal</h2>
          <p className="animal-registration__subtext">
            Update this animal's details. The ear mark and the farm it belongs to cannot be changed.
          </p>
        </div>

        {metaLine && <p className="manage-edit__meta">{metaLine}</p>}

        {serverError && (
          <Alert variant="error" className="animal-registration__server-error">
            {serverError}
          </Alert>
        )}

        <Card className="animal-registration__card">
          <form onSubmit={handleSubmit} noValidate>
            {noChanges && (
              <Alert variant="info" role="status" className="manage-edit__note">
                No changes to save.
              </Alert>
            )}

            {/* ── Farm (read-only) ── */}
            <section
              className="animal-registration__section animal-registration__context-section"
              aria-labelledby="farm-context-heading"
            >
              <h3 id="farm-context-heading" className="animal-registration__section-heading">
                Farm
              </h3>
              <div className="animal-registration__context-grid">
                <ReadOnlyField label="Farm Registration Number" value={farmRegNumber} />
                <ReadOnlyField label="Farmer Name" value={farm?.farmerName} />
              </div>
            </section>

            {/* ── Animal Details ── */}
            <section className="animal-registration__section" aria-labelledby="animal-details-heading">
              <h3 id="animal-details-heading" className="animal-registration__section-heading">
                Animal Details
              </h3>
              <div className="animal-registration__fields-grid">
                <ReadOnlyField label="Ear Mark" value={animal.earMark} />

                <TextField
                  id="name"
                  name="name"
                  label="Animal Name"
                  placeholder="e.g. Nandi"
                  helperText="Optional."
                  value={form.name}
                  onChange={handleChange}
                  error={errors.name}
                  disabled={saving}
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
                  disabled={saving}
                />

                <div className="animal-registration__radio-field">
                  <RadioGroup
                    name="gender"
                    label="Gender"
                    hint="Required. The gender you choose determines the available categories."
                    value={form.gender}
                    onChange={handleGenderChange}
                    options={GENDER_OPTIONS}
                    disabled={saving}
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
                    disabled={saving || !form.gender}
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
                    disabled={saving}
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
                      disabled={saving}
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

            <div className="animal-registration__actions">
              <Button
                type="button"
                variant="ghost"
                onClick={() => navigate('/animals/manage')}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={saving} loadingText="Saving…">
                Save changes
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
