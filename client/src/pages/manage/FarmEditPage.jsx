import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Card from '../../components/ui/Card';
import TextField from '../../components/ui/TextField';
import Textarea from '../../components/ui/Textarea';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import { getFarm, updateFarm } from '../../api/farmersEditApi';
import {
  farmToForm,
  buildFarmUpdate,
  normalizePhone,
  isValidCount,
  hasAnyAnimalCount,
  isValidMongoId,
} from '../../utils/editMappers';
import '../FarmRegistrationPage.css';
import './manage.css';

/**
 * FarmEditPage — edit a registered farm. Same sections, labels, validation
 * wording and counts matrix as FarmRegistrationPage. Farm Registration Number
 * and NIC cannot be changed (read-only). Only changed fields are sent.
 */

const BREEDS = ['european', 'indian', 'local'];
const BREED_LABELS = { european: 'European', indian: 'Indian', local: 'Local' };
const CATEGORIES = ['milking', 'heifers', 'femaleCalves', 'male'];
const COW_CATEGORY_LABELS = {
  milking: 'Milking cows',
  heifers: 'Heifers',
  femaleCalves: 'Female calves (under 1 year)',
  male: 'Male animals',
};
const BUFFALO_CATEGORY_LABELS = {
  milking: 'Milking buffaloes',
  heifers: 'Heifers',
  femaleCalves: 'Female calves (under 1 year)',
  male: 'Male animals',
};
const SPECIES_LABELS = { cows: 'Cows', buffalos: 'Buffalos' };
const DISTRICTS = ['Badulla'];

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

function validate(form, counts) {
  const errors = {};

  if (!form.farmerName.trim()) {
    errors.farmerName = 'Farmer name is required.';
  } else if (form.farmerName.trim().length < 2) {
    errors.farmerName = 'Name must be at least 2 characters.';
  }

  if (!form.farmAddress.trim()) {
    errors.farmAddress = 'Farm address is required.';
  }

  const normalizedPhone = normalizePhone(form.contactNumber.trim());
  if (!form.contactNumber.trim()) {
    errors.contactNumber = 'Contact number is required.';
  } else if (!/^\d{10}$/.test(normalizedPhone)) {
    errors.contactNumber = 'Enter a valid Sri Lankan phone number (e.g. 0771234567 or +94771234567).';
  }

  if (!form.district) {
    errors.district = 'Please select a district.';
  }

  if (!form.dsDivision.trim()) {
    errors.dsDivision = 'D/S Division is required.';
  }

  if (!form.veterinaryDivision.trim()) {
    errors.veterinaryDivision = 'Veterinary division is required.';
  }

  if (!form.gnDivision.trim()) {
    errors.gnDivision = 'G/N Division is required.';
  }

  ['cows', 'buffalos'].forEach((species) => {
    CATEGORIES.forEach((cat) => {
      BREEDS.forEach((breed) => {
        if (!isValidCount(counts[species][cat][breed])) {
          errors[`${species}.${cat}.${breed}`] = 'Enter a whole number (0 or more).';
        }
      });
    });
  });

  if (!hasAnyAnimalCount(counts)) {
    errors.form = 'Enter at least one animal count before submitting.';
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

export default function FarmEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const validId = isValidMongoId(id);

  const [farm, setFarm] = useState(null);
  const [form, setForm] = useState(null);
  const [counts, setCounts] = useState(null);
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

  // ----- Load the farm -----
  useEffect(() => {
    if (!validId) return undefined;
    let cancelled = false;

    setLoading(true);
    setLoadError('');

    getFarm(id)
      .then((body) => {
        if (cancelled) return;
        const record = body?.data ?? body?.farmer ?? null;
        if (!record) {
          setLoadError('Farm not found.');
        } else {
          const values = farmToForm(record);
          setFarm(record);
          setCounts(values.counts);
          setForm({
            farmerName: values.farmerName,
            farmAddress: values.farmAddress,
            contactNumber: values.contactNumber,
            district: values.district,
            dsDivision: values.dsDivision,
            veterinaryDivision: values.veterinaryDivision,
            gnDivision: values.gnDivision,
            farmRegNumber: values.farmRegNumber,
            nic: values.nic,
          });
        }
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 401) {
          window.location.assign('/login');
          return;
        }
        setLoadError(err.status === 404 ? err.message || 'Farm not found.' : err.message || 'Unable to load the farm.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, validId]);

  // ----- Field handlers -----
  const updateField = useCallback((name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
    setServerError('');
    setNoChanges(false);
  }, []);

  const handleChange = useCallback((e) => updateField(e.target.name, e.target.value), [updateField]);

  const handleCountChange = useCallback((species, cat, breed, value) => {
    setCounts((prev) => ({
      ...prev,
      [species]: { ...prev[species], [cat]: { ...prev[species][cat], [breed]: value } },
    }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[`${species}.${cat}.${breed}`];
      delete next.form;
      return next;
    });
    setServerError('');
    setNoChanges(false);
  }, []);

  // ----- Submit -----
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    const validationErrors = validate(form, counts);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    const changed = buildFarmUpdate(farm, form, counts);
    if (!changed) {
      setNoChanges(true);
      return;
    }

    setSaving(true);
    setServerError('');
    setNoChanges(false);
    try {
      await updateFarm(id, changed);
      if (!mountedRef.current) return;
      navigate('/farms/manage', { state: { notice: `Farm ${form.farmRegNumber} was updated.` } });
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

  // ----- Derived totals -----
  const toInt = (raw) => {
    const n = parseInt(raw, 10);
    return Number.isNaN(n) ? 0 : n;
  };
  const rowTotal = (species, cat) =>
    BREEDS.reduce((sum, breed) => sum + toInt(counts[species][cat][breed]), 0);
  const speciesTotal = (species) => CATEGORIES.reduce((sum, cat) => sum + rowTotal(species, cat), 0);
  const catLabel = (species, cat) =>
    (species === 'cows' ? COW_CATEGORY_LABELS : BUFFALO_CATEGORY_LABELS)[cat];

  const renderMatrix = (species) => (
    <div className="farm-registration__matrix-scroll">
      <table className="counts-matrix">
        <thead>
          <tr>
            <th scope="col" className="counts-matrix__category-head">Category</th>
            {BREEDS.map((breed) => (
              <th key={breed} scope="col">{BREED_LABELS[breed]}</th>
            ))}
            <th scope="col" className="counts-matrix__total-head">Total</th>
          </tr>
        </thead>
        <tbody>
          {CATEGORIES.map((cat) => (
            <tr key={cat}>
              <th scope="row" className="counts-matrix__category-cell">{catLabel(species, cat)}</th>
              {BREEDS.map((breed) => {
                const cellId = `count-${species}-${cat}-${breed}`;
                return (
                  <td key={breed} className="counts-matrix__cell">
                    <TextField
                      id={cellId}
                      name={cellId}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={1}
                      label={catLabel(species, cat)}
                      aria-label={`${SPECIES_LABELS[species]}, ${catLabel(species, cat)}, ${BREED_LABELS[breed]}`}
                      value={counts[species][cat][breed]}
                      onChange={(e) => handleCountChange(species, cat, breed, e.target.value)}
                      error={errors[`${species}.${cat}.${breed}`]}
                      disabled={saving}
                      className="counts-matrix__input-field"
                    />
                  </td>
                );
              })}
              <td className="counts-matrix__total-cell">
                <span className="counts-matrix__total-mobile-label">Total</span>
                <strong className="counts-matrix__row-total-value">{rowTotal(species, cat)}</strong>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const backLink = (
    <Link to="/farms/manage" className="manage-edit__back">
      &larr; Back to Manage Farms
    </Link>
  );

  // ----- Standalone states -----
  if (!validId || loading || loadError || !form) {
    return (
      <div className="farm-registration">
        <div className="farm-registration__container">
          <div className="farm-registration__header">
            <h2 className="farm-registration__heading">Edit Farm</h2>
          </div>
          {!validId ? (
            <Alert variant="error">This farm id is not valid.</Alert>
          ) : loading ? (
            <Card className="farm-registration__card">
              <p className="manage__status" role="status" aria-live="polite">Loading farm…</p>
            </Card>
          ) : (
            <Alert variant="error">{loadError || 'Farm not found.'}</Alert>
          )}
          {!loading && backLink}
        </div>
      </div>
    );
  }

  const totalCows = speciesTotal('cows');
  const totalBuffalos = speciesTotal('buffalos');
  const districtOptions =
    !form.district || DISTRICTS.includes(form.district) ? DISTRICTS : [form.district, ...DISTRICTS];
  const metaLine = registeredLine(farm);

  return (
    <div className="farm-registration">
      <div className="farm-registration__container">
        <div className="farm-registration__header">
          <h2 className="farm-registration__heading">Edit Farm</h2>
          <p className="farm-registration__subtext">
            Update the farmer's details, the farm's administrative information and the animal counts.
          </p>
        </div>

        {metaLine && <p className="manage-edit__meta">{metaLine}</p>}

        {serverError && (
          <Alert variant="error" className="farm-registration__server-error">
            {serverError}
          </Alert>
        )}

        <Card className="farm-registration__card">
          <form onSubmit={handleSubmit} noValidate>
            {noChanges && (
              <Alert variant="info" role="status" className="manage-edit__note">
                No changes to save.
              </Alert>
            )}

            {/* ── Farmer Details ── */}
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
                  disabled={saving}
                />
                <ReadOnlyField label="NIC" value={form.nic} />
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
                  disabled={saving}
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
                  disabled={saving}
                />
                <Select
                  id="district"
                  name="district"
                  label="District"
                  value={form.district}
                  onChange={(e) => updateField('district', e.target.value)}
                  options={districtOptions}
                  placeholder="Select district…"
                  error={errors.district}
                  required
                  disabled={saving}
                />
                <TextField
                  id="dsDivision"
                  name="dsDivision"
                  label="Divisional Secretariat Division (D/S Division)"
                  placeholder="e.g. Haliela D/S Division"
                  value={form.dsDivision}
                  onChange={handleChange}
                  error={errors.dsDivision}
                  required
                  disabled={saving}
                />
                <TextField
                  id="veterinaryDivision"
                  name="veterinaryDivision"
                  label="Veterinary Division"
                  placeholder="e.g. Haliela Veterinary Division"
                  value={form.veterinaryDivision}
                  onChange={handleChange}
                  error={errors.veterinaryDivision}
                  required
                  disabled={saving}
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
                  disabled={saving}
                />
              </div>
            </section>

            {/* ── Animal Registration (counts) ── */}
            <section className="farm-registration__section" aria-labelledby="animal-registration-heading">
              <h3 id="animal-registration-heading" className="farm-registration__section-heading">
                Animal Registration
              </h3>
              <p className="farm-registration__step-hint">
                Enter the number of animals in each category and breed. Fill in cows, buffalos, or both.
              </p>

              {errors.form && (
                <p className="farm-registration__form-error" role="alert">
                  {errors.form}
                </p>
              )}

              <div className="farm-registration__animal-step" aria-labelledby="cows-heading">
                <h4 id="cows-heading" className="farm-registration__step-heading">Cows</h4>
                {renderMatrix('cows')}
                <p className="counts-matrix__species-total">
                  <span className="counts-matrix__species-total-label">Total cows</span>
                  <strong className="counts-matrix__species-total-value">{totalCows}</strong>
                </p>
              </div>
              <div className="farm-registration__animal-step" aria-labelledby="buffalos-heading">
                <h4 id="buffalos-heading" className="farm-registration__step-heading">Buffalos</h4>
                {renderMatrix('buffalos')}
                <p className="counts-matrix__species-total">
                  <span className="counts-matrix__species-total-label">Total buffalos</span>
                  <strong className="counts-matrix__species-total-value">{totalBuffalos}</strong>
                </p>
              </div>

              <p className="counts-matrix__grand-total">
                <span className="counts-matrix__grand-total-label">Total animals on this farm</span>
                <strong className="counts-matrix__grand-total-value">{totalCows + totalBuffalos}</strong>
              </p>
            </section>

            {/* ── For Office Use ── */}
            <section className="farm-registration__office-section" aria-labelledby="office-use-heading">
              <h3 id="office-use-heading" className="farm-registration__section-heading">
                For Office Use
              </h3>
              <div className="farm-registration__office-grid">
                <ReadOnlyField label="Farm Registration Number" value={form.farmRegNumber} />
              </div>
            </section>

            <div className="farm-registration__actions">
              <Button
                type="button"
                variant="ghost"
                onClick={() => navigate('/farms/manage')}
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
