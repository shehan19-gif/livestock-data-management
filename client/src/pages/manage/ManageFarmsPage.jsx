import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import TextField from '../../components/ui/TextField';
import { listFarms, searchFarms } from '../../api/farmersEditApi';
import { deleteFarm } from '../../api/manageApi';
import { farmToForm, formatDateGB } from '../../utils/editMappers';
import './manage.css';

/**
 * ManageFarmsPage — list, search, view every stored detail, edit and delete registered farms. Layout follows UserManagementPage.
 */

const PAGE_SIZE = 10;
const SEARCH_DELAY_MS = 400;
const COLUMN_COUNT = 6;

const BREEDS = ['european', 'indian', 'local'];
const BREED_LABELS = { european: 'European', indian: 'Indian', local: 'Local' };
const CATEGORIES = ['milking', 'heifers', 'femaleCalves', 'male'];
// Same labels as the registration page's matrices.
const CATEGORY_LABELS = {
  cows: {
    milking: 'Milking cows',
    heifers: 'Heifers',
    femaleCalves: 'Female calves (under 1 year)',
    male: 'Male animals',
  },
  buffalos: {
    milking: 'Milking buffaloes',
    heifers: 'Heifers',
    femaleCalves: 'Female calves (under 1 year)',
    male: 'Male animals',
  },
};
const SPECIES_LABELS = { cows: 'Cows', buffalos: 'Buffalos' };

function extractList(body) {
  const raw = body?.data ?? body?.farmers ?? body;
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

function toCount(raw) {
  const n = parseInt(raw, 10);
  return Number.isNaN(n) ? 0 : n;
}

function textOrDash(value) {
  return value === undefined || value === null || String(value).trim() === '' ? '—' : String(value);
}

function CountsTable({ species, matrix }) {
  const rowTotal = (cat) => BREEDS.reduce((sum, b) => sum + toCount(matrix?.[cat]?.[b]), 0);
  const total = CATEGORIES.reduce((sum, cat) => sum + rowTotal(cat), 0);
  return (
    <table className="manage-counts">
      <caption>{SPECIES_LABELS[species]}</caption>
      <thead>
        <tr>
          <th scope="col">Category</th>
          {BREEDS.map((b) => (
            <th key={b} scope="col">{BREED_LABELS[b]}</th>
          ))}
          <th scope="col">Total</th>
        </tr>
      </thead>
      <tbody>
        {CATEGORIES.map((cat) => (
          <tr key={cat}>
            <th scope="row">{CATEGORY_LABELS[species][cat]}</th>
            {BREEDS.map((b) => (
              <td key={b}>{toCount(matrix?.[cat]?.[b])}</td>
            ))}
            <td>{rowTotal(cat)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row" colSpan={BREEDS.length + 1}>Total {SPECIES_LABELS[species].toLowerCase()}</th>
          <td>{total}</td>
        </tr>
      </tfoot>
    </table>
  );
}

function FarmDetails({ farm, panelId }) {
  const counts = farmToForm(farm).counts;
  const registeredBy =
    farm?.technicianId && typeof farm.technicianId === 'object' ? farm.technicianId.username : '';
  const items = [
    ['Farm Registration Number', textOrDash(farm.farmRegNumber)],
    ['Farmer Name', textOrDash(farm.farmerName)],
    ['NIC', textOrDash(farm.nicNumber)],
    ['Address', textOrDash(farm.address)],
    ['Contact Number', textOrDash(farm.telephoneNumber)],
    ['District', textOrDash(farm.district)],
    ['Divisional Secretariat (D/S Division)', textOrDash(farm.divisionalSecretariat)],
    ['Veterinary Division', textOrDash(farm.veterinaryDivision)],
    ['Grama Niladhari (G/N) Division', textOrDash(farm.gsDivision)],
    ['Registered by', textOrDash(registeredBy)],
    ['Date Registered', formatDateTime(farm.createdAt)],
    ['Last updated', formatDateTime(farm.updatedAt)],
  ];
  return (
    <div id={panelId} className="manage-details">
      <h4 className="manage-details__title">Farm details</h4>
      <dl className="manage-details__list">
        {items.map(([label, value]) => (
          <div key={label} className="manage-details__item">
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="manage-details__counts">
        <CountsTable species="cows" matrix={counts.cows} />
        <CountsTable species="buffalos" matrix={counts.buffalos} />
      </div>
    </div>
  );
}

export default function ManageFarmsPage({ user }) {
  const navigate = useNavigate();
  const location = useLocation();
  const isAdmin = user?.role === 'Admin' || user?.role === 'Technician';

  const [query, setQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [farms, setFarms] = useState([]);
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

  // ----- Load the list (all farms, or search results) -----
  useEffect(() => {
    let ignore = false;

    setLoading(true);
    setError('');

    const request = activeQuery ? searchFarms(activeQuery) : listFarms().then(extractList);

    request
      .then((list) => {
        if (ignore) return;
        setFarms(list);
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
        setError(err.message || 'Unable to load farms. Please try again.');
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

  const handleDelete = useCallback(async (farm) => {
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteFarm(farm._id);
      if (!mountedRef.current) return;
      setFarms((prev) => prev.filter((f) => f._id !== farm._id));
      setConfirmId(null);
      setOpenId((current) => (current === farm._id ? null : current));
      setNotice(`Farm ${farm.farmRegNumber} was deleted.`);
    } catch (err) {
      if (!mountedRef.current) return;
      setDeleteError(err.message || 'Unable to delete the farm. Please try again.');
    } finally {
      if (mountedRef.current) setDeleting(false);
    }
  }, []);

  const rows = farms.slice(0, visible);
  const remaining = farms.length - rows.length;

  return (
    <div className="manage">
      <div className="manage__container">
        <div className="manage__header">
          <h2 className="manage__heading">Manage Farms</h2>
          <p className="manage__subtext">View, edit or delete registered farms.</p>
        </div>

        {notice && (
          <Alert variant="success" className="manage__notice">
            {notice}
          </Alert>
        )}

        <div className="manage__search">
          <TextField
            id="farm-search"
            name="farm-search"
            type="search"
            label="Search farms"
            placeholder="Name, registration number, NIC, GS division or district"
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
                Loading farms…
              </p>
            ) : farms.length === 0 ? (
              <p className="manage__status" role="status">
                No farms found.
              </p>
            ) : (
              <>
                <div className="manage__table-scroll">
                  <table className="manage-table">
                    <thead>
                      <tr>
                        <th scope="col">Farm Reg. No.</th>
                        <th scope="col">Farmer Name</th>
                        <th scope="col">NIC</th>
                        <th scope="col">District</th>
                        <th scope="col">Date Registered</th>
                        <th scope="col" className="manage-table__actions-head">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((farm) => {
                        const id = String(farm._id);
                        const panelId = `farm-details-${id}`;
                        const isOpen = openId === id;
                        const isConfirming = confirmId === id;
                        return (
                          <React.Fragment key={id}>
                            <tr className="manage-table__row">
                              <th scope="row" className="manage-table__key-cell">
                                {textOrDash(farm.farmRegNumber)}
                              </th>
                              <td className="manage-table__cell" data-label="Farmer Name">
                                {textOrDash(farm.farmerName)}
                              </td>
                              <td className="manage-table__cell" data-label="NIC">
                                {textOrDash(farm.nicNumber)}
                              </td>
                              <td className="manage-table__cell" data-label="District">
                                {textOrDash(farm.district)}
                              </td>
                              <td className="manage-table__cell" data-label="Date Registered">
                                {formatDateGB(farm.createdAt)}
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
                                  <Link to={`/farms/${id}/edit`} className="manage-table__action">
                                    Edit
                                  </Link>
                                  {isAdmin && (
                                    <button
                                      type="button"
                                      className="manage-table__action manage-table__action--danger"
                                      onClick={() => openConfirm(id)}
                                    >
                                      Delete
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>

                            {isOpen && (
                              <tr className="manage-table__panel-row">
                                <td className="manage-table__panel-cell" colSpan={COLUMN_COUNT}>
                                  <FarmDetails farm={farm} panelId={panelId} />
                                </td>
                              </tr>
                            )}

                            {isAdmin && isConfirming && (
                              <tr className="manage-table__panel-row">
                                <td className="manage-table__panel-cell" colSpan={COLUMN_COUNT}>
                                  <div className="manage-confirm" role="group" aria-label="Confirm delete">
                                    <p className="manage-confirm__text">
                                      Delete farm <strong>{textOrDash(farm.farmRegNumber)}</strong> (
                                      {textOrDash(farm.farmerName)})? This cannot be undone. Animals
                                      registered to this farm are not deleted automatically.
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
                                        onClick={() => handleDelete(farm)}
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
