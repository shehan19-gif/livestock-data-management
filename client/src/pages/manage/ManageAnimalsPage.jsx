import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import TextField from '../../components/ui/TextField';
import { listAnimals, searchAnimals } from '../../api/animalsEditApi';
import { deleteAnimal } from '../../api/manageApi';
import { breedLabel, formatDateGB } from '../../utils/editMappers';
import './manage.css';

/**
 * ManageAnimalsPage — list, search, view every stored detail, edit and delete
 * registered animals. The animal API is Technician only: an Admin gets 403 and
 * the server's message is shown in the error alert.
 */

const PAGE_SIZE = 10;
const SEARCH_DELAY_MS = 400;
const COLUMN_COUNT = 9;

// Stored category values vary (Milking, Heifer/Heifers, Cub/Cubs/Calf, Bull/Bulls/Male).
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
const CATEGORY_TEXT = {
  milking: 'Milking cow',
  heifers: 'Heifers',
  femaleCalf: 'Female calf (under a year old)',
  male: 'Male animals',
};

function categoryLabel(value) {
  if (value === undefined || value === null || String(value).trim() === '') return '—';
  const key = CATEGORY_KEY[String(value).trim().toLowerCase()];
  return key ? CATEGORY_TEXT[key] : String(value);
}

function genderLabel(value) {
  const g = value == null ? '' : String(value).trim().toLowerCase();
  if (g === 'male') return 'Male';
  if (g === 'female') return 'Female';
  return value ? String(value) : '—';
}

function extractList(body) {
  const raw = body?.data ?? body?.animals ?? body;
  return Array.isArray(raw) ? raw : [];
}

function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Colombo',
  });
}

function textOrDash(value) {
  return value === undefined || value === null || String(value).trim() === '' ? '—' : String(value);
}

// farmerId / technicianId arrive populated in GET responses. The list endpoint
// currently populates "farmRegnumber" (lowercase n), so both spellings are read.
function farmOf(animal) {
  return animal?.farmerId && typeof animal.farmerId === 'object' ? animal.farmerId : null;
}

function farmRegOf(animal) {
  const farm = farmOf(animal);
  return farm?.farmRegNumber ?? farm?.farmRegnumber ?? '';
}

function AnimalDetails({ animal, panelId }) {
  const farm = farmOf(animal);
  const registeredBy =
    animal?.technicianId && typeof animal.technicianId === 'object' ? animal.technicianId.username : '';
  const isHybrid = String(animal?.breed ?? '').toLowerCase() === 'hybrid';
  const items = [
    ['Ear Mark', textOrDash(animal.earMark)],
    ['Name', textOrDash(animal.name)],
    ['Gender', genderLabel(animal.gender)],
    ['Category', categoryLabel(animal.category)],
    ['Breed', textOrDash(animal.breed)],
    ['Breed Details', isHybrid ? textOrDash(animal.breedDetail) : '—'],
    ['Birth Date', formatDateGB(animal.birthDate)],
    ['Farm Reg. No.', textOrDash(farmRegOf(animal))],
    ['Farmer Name', textOrDash(farm?.farmerName)],
    ['GS Division', textOrDash(farm?.gsDivision)],
    ['Registered by', textOrDash(registeredBy)],
    ['Date Registered', formatDateTime(animal.createdAt)],
    ['Last updated', formatDateTime(animal.updatedAt)],
  ];
  return (
    <div id={panelId} className="manage-details">
      <h4 className="manage-details__title">Animal details</h4>
      <dl className="manage-details__list">
        {items.map(([label, value]) => (
          <div key={label} className="manage-details__item">
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function ManageAnimalsPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [query, setQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [animals, setAnimals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [visible, setVisible] = useState(PAGE_SIZE);

  const [openId, setOpenId] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // ----- Notice handed over from the edit page -----
  useEffect(() => {
    if (location.state?.notice) {
      setNotice(location.state.notice);
      navigate(location.pathname, { replace: true });
    }
  }, [location.state, location.pathname, navigate]);

  // ----- Debounced search -----
  useEffect(() => {
    const t = setTimeout(() => setActiveQuery(query.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(t);
  }, [query]);

  const handleSearchKeyDown = (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    setActiveQuery(query.trim());
  };

  // ----- Load the list (all animals, or search results) -----
  useEffect(() => {
    let ignore = false;

    setLoading(true);
    setError('');

    const request = activeQuery
      ? searchAnimals({ query: activeQuery })
      : listAnimals().then(extractList);

    request
      .then((list) => {
        if (ignore) return;
        setAnimals(list);
        setVisible(PAGE_SIZE);
        setOpenId(null);
        setConfirmId(null);
        setDeleteError('');
        setLoading(false);
      })
      .catch((err) => {
        if (ignore) return;
        if (err.status === 401) {
          window.location.assign('/login');
          return;
        }
        setError(err.message || 'Unable to load animals. Please try again.');
        setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [activeQuery, reloadKey]);

  // ----- Row actions -----
  const toggleDetails = (id) => {
    setOpenId((current) => (current === id ? null : id));
  };

  const openConfirm = (id) => {
    setConfirmId(id);
    setDeleteError('');
  };

  const closeConfirm = () => {
    setConfirmId(null);
    setDeleteError('');
  };

  const handleDelete = useCallback(async (animal) => {
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteAnimal(animal._id);
      if (!mountedRef.current) return;
      setAnimals((prev) => prev.filter((a) => a._id !== animal._id));
      setConfirmId(null);
      setOpenId((current) => (current === String(animal._id) ? null : current));
      setNotice(`Animal ${animal.earMark} was deleted.`);
    } catch (err) {
      if (!mountedRef.current) return;
      setDeleteError(err.message || 'Unable to delete the animal. Please try again.');
    } finally {
      if (mountedRef.current) setDeleting(false);
    }
  }, []);

  const rows = animals.slice(0, visible);
  const remaining = animals.length - rows.length;

  return (
    <div className="manage">
      <div className="manage__container">
        <div className="manage__header">
          <h2 className="manage__heading">Manage Animals</h2>
          <p className="manage__subtext">View, edit or delete registered animals.</p>
        </div>

        {notice && (
          <Alert variant="success" className="manage__notice">
            {notice}
          </Alert>
        )}

        <div className="manage__search">
          <TextField
            id="animal-search"
            name="animal-search"
            type="search"
            label="Search animals"
            placeholder="Ear mark or name"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            autoComplete="off"
          />
        </div>

        {error && (
          <Alert variant="error" className="manage__notice">
            {error}{' '}
            <button type="button" className="manage__retry" onClick={() => setReloadKey((k) => k + 1)}>
              Try again
            </button>
          </Alert>
        )}

        {!error && (
          <Card className="manage__card">
            {loading ? (
              <p className="manage__status" role="status" aria-live="polite">
                Loading animals…
              </p>
            ) : animals.length === 0 ? (
              <p className="manage__status" role="status">
                No animals found.
              </p>
            ) : (
              <>
                <div className="manage__table-scroll">
                  <table className="manage-table">
                    <thead>
                      <tr>
                        <th scope="col">Ear Mark</th>
                        <th scope="col">Name</th>
                        <th scope="col">Farm Reg. No.</th>
                        <th scope="col">Farmer</th>
                        <th scope="col">Category</th>
                        <th scope="col">Gender</th>
                        <th scope="col">Breed</th>
                        <th scope="col">Birth Date</th>
                        <th scope="col" className="manage-table__actions-head">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((animal) => {
                        const id = String(animal._id);
                        const panelId = `animal-details-${id}`;
                        const isOpen = openId === id;
                        const isConfirming = confirmId === id;
                        return (
                          <React.Fragment key={id}>
                            <tr className="manage-table__row">
                              <th scope="row" className="manage-table__key-cell">
                                {textOrDash(animal.earMark)}
                              </th>
                              <td className="manage-table__cell" data-label="Name">
                                {textOrDash(animal.name)}
                              </td>
                              <td className="manage-table__cell" data-label="Farm Reg. No.">
                                {textOrDash(farmRegOf(animal))}
                              </td>
                              <td className="manage-table__cell" data-label="Farmer">
                                {textOrDash(farmOf(animal)?.farmerName)}
                              </td>
                              <td className="manage-table__cell" data-label="Category">
                                {categoryLabel(animal.category)}
                              </td>
                              <td className="manage-table__cell" data-label="Gender">
                                {genderLabel(animal.gender)}
                              </td>
                              <td className="manage-table__cell" data-label="Breed">
                                {breedLabel(animal.breed, animal.breedDetail)}
                              </td>
                              <td className="manage-table__cell" data-label="Birth Date">
                                {formatDateGB(animal.birthDate)}
                              </td>
                              <td className="manage-table__actions-cell">
                                <div className="manage-table__actions">
                                  <button
                                    type="button"
                                    className="manage-table__action"
                                    aria-expanded={isOpen}
                                    aria-controls={panelId}
                                    onClick={() => toggleDetails(id)}
                                  >
                                    {isOpen ? 'Hide details' : 'Details'}
                                  </button>
                                  <Link to={`/animals/${id}/edit`} className="manage-table__action">
                                    Edit
                                  </Link>
                                  <button
                                    type="button"
                                    className="manage-table__action manage-table__action--danger"
                                    onClick={() => openConfirm(id)}
                                  >
                                    Delete
                                  </button>
                                </div>
                              </td>
                            </tr>

                            {isOpen && (
                              <tr className="manage-table__panel-row">
                                <td className="manage-table__panel-cell" colSpan={COLUMN_COUNT}>
                                  <AnimalDetails animal={animal} panelId={panelId} />
                                </td>
                              </tr>
                            )}

                            {isConfirming && (
                              <tr className="manage-table__panel-row">
                                <td className="manage-table__panel-cell" colSpan={COLUMN_COUNT}>
                                  <div className="manage-confirm" role="group" aria-label="Confirm delete">
                                    <p className="manage-confirm__text">
                                      Delete animal <strong>{textOrDash(animal.earMark)}</strong>? This
                                      cannot be undone.
                                    </p>
                                    {deleteError && (
                                      <p className="manage-confirm__error" role="alert">
                                        {deleteError}
                                      </p>
                                    )}
                                    <div className="manage-confirm__actions">
                                      <Button
                                        variant="secondary"
                                        onClick={closeConfirm}
                                        disabled={deleting}
                                      >
                                        Cancel
                                      </Button>
                                      <button
                                        type="button"
                                        className="manage-confirm__delete"
                                        onClick={() => handleDelete(animal)}
                                        disabled={deleting}
                                      >
                                        {deleting ? 'Deleting…' : 'Yes, delete'}
                                      </button>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {remaining > 0 && (
                  <div className="manage__more">
                    <Button variant="secondary" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                      Show more ({remaining} remaining)
                    </Button>
                  </div>
                )}
              </>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
