import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import DeleteAccountConfirm from '../../components/ui/DeleteAccountConfirm';
import useDeleteUser from './useDeleteUser';
import * as usersApi from '../../api/usersApi';
import * as authApi from '../../api/authApi';
import './UserManagementPage.css';

/**
 * UserManagementPage — View A: the Admin-only Technician/account list.
 *
 * Shows every account returned by GET /users/ (both Admins and Technicians,
 * each with a Role column so the two are distinguishable), links through to the
 * detail/edit view, offers a quick per-row Delete that reuses the SAME shared
 * confirm/delete logic as the detail page, and derives a small per-month
 * "accounts added" summary from the same fetched list — nothing extra fetched.
 *
 * `createdAt` is not guaranteed to be in the API response, so the Date Added
 * column and the monthly summary render only when the field is actually present;
 * when it isn't, an explanatory note is shown instead of fabricated numbers.
 */

const pickId = (u) => u?.id ?? u?._id;

// The list endpoint's envelope isn't fully documented, so accept the common
// shapes: [{...}], { users: [...] }, or { data: [...] } / { data: { users: [...] } }.
function extractUsers(body) {
  const raw = body?.users ?? body?.data ?? body;
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.users)) return raw.users;
  return [];
}

function formatDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// GET /auth/reset-requests → { success, data: [...] } (newest first); accept a bare array too.
function extractResetRequests(body) {
  const raw = body?.data ?? body;
  return Array.isArray(raw) ? raw : [];
}

// Reset request time, shown in Sri Lanka time.
function formatRequestedAt(value) {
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

export default function UserManagementPage({ user: currentUser = {}, onLogout }) {
  const navigate = useNavigate();
  const location = useLocation();
  const currentUserId = currentUser?.id ?? currentUser?._id;

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const deleteFlow = useDeleteUser(currentUserId);

  // ----- Route guard (defensive — AdminRoute already handles this) -----
  useEffect(() => {
    if (!currentUser || currentUser.role !== 'Admin') {
      navigate('/login', { replace: true });
    }
  }, [currentUser, navigate]);

  // ----- Success message handed over from the detail page's delete -----
  useEffect(() => {
    if (location.state?.deletedUsername) {
      setSuccessMessage(`${location.state.deletedUsername}'s account was deactivated.`);
      // Clear the history state so a refresh doesn't re-show the message.
      navigate(location.pathname, { replace: true });
    }
  }, [location.state, location.pathname, navigate]);

  // ----- Fetch the user list once on mount -----
  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError('');

    usersApi
      .getUsers()
      .then((body) => {
        if (cancelled) return;
        setUsers(extractUsers(body));
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || 'Unable to load users. Please try again.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // ----- Password reset requests: fetched on mount and every time the panel opens -----
  const [resetRequests, setResetRequests] = useState(null);
  const [resetLoading, setResetLoading] = useState(true);
  const [resetError, setResetError] = useState('');
  const [resetOpen, setResetOpen] = useState(false);
  const [resetFetchKey, setResetFetchKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    setResetLoading(true);
    setResetError('');

    authApi
      .getResetRequests()
      .then((body) => {
        if (cancelled) return;
        setResetRequests(extractResetRequests(body));
        setResetLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setResetRequests(null);
        setResetError(err.message || 'Unable to load password reset requests.');
        setResetLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [resetFetchKey]);

  const resetCount =
    !resetLoading && !resetError && resetRequests ? resetRequests.length : null;

  const knownUserIds = useMemo(
    () => new Set(users.map((u) => String(pickId(u)))),
    [users]
  );

  const toggleResetPanel = () => {
    const next = !resetOpen;
    setResetOpen(next);
    if (next) setResetFetchKey((k) => k + 1);
  };

  // ----- Derived: does the API actually give us createdAt? -----
  const hasCreatedAt = useMemo(
    () => users.some((u) => !!u.createdAt),
    [users]
  );

  // ----- Derived: accounts added per month, last 6 months -----
  const monthlyCounts = useMemo(() => {
    if (!hasCreatedAt) return [];

    const now = new Date();
    const buckets = [];
    for (let i = 0; i < 6; i += 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      buckets.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        label: d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
        count: 0,
      });
    }

    const byKey = Object.fromEntries(buckets.map((b) => [b.key, b]));
    users.forEach((u) => {
      if (!u.createdAt) return;
      const d = new Date(u.createdAt);
      if (Number.isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      if (byKey[key]) byKey[key].count += 1;
    });

    return buckets.filter((b) => b.count > 0);
  }, [users, hasCreatedAt]);

  // ----- Handlers -----
   const handleConfirmDelete = useCallback(async () => {
    const gone = await deleteFlow.confirmDelete();
    if (!gone) return;

    const goneId = String(pickId(gone));
    setUsers((prev) =>
      prev.map((u) => (String(pickId(u)) === goneId ? { ...u, isActive: false } : u))
    );
    setSuccessMessage(`${gone.username}'s account was deactivated.`);
  }, [deleteFlow]);

  const handleReactivate = useCallback(async (u) => {
    setError('');
    setSuccessMessage('');
    try {
      await usersApi.reactivateUser(pickId(u));
      const id = String(pickId(u));
      setUsers((prev) =>
        prev.map((x) => (String(pickId(x)) === id ? { ...x, isActive: true } : x))
      );
      setSuccessMessage(`${u.username}'s account was reactivated.`);
    } catch (err) {
      setError(err.message || 'Unable to reactivate this account.');
    }
  }, []);

  const columnsCount = hasCreatedAt ? 6 : 5;


  return (
    <div className="user-management">
      <div className="user-management__container">
        {/* ── Header ── */}
        <div className="user-management__header">
          <div className="user-management__heading-group">
            <h2 className="user-management__heading">User Management</h2>
            <p className="user-management__subtext">
              View and manage Technician and Admin accounts. Open an account to
              view or edit its details.
            </p>
          </div>
          <div className="user-management__header-actions">
          <Button
            variant="primary"
            className="user-management__add-btn"
            onClick={() => navigate('/admin/users/new')}
          >
            + Add Technician
          </Button>
          <Button
            variant="primary"
            className="reset-requests-btn"
            onClick={toggleResetPanel}
            aria-expanded={resetOpen}
            aria-controls="reset-requests-panel"
            aria-label={
              resetCount === null
                ? 'Password reset requests'
                : `Password reset requests, ${resetCount} pending`
            }
          >
            Password Reset Requests
            {resetCount !== null && (
              <span
                className={`reset-requests-btn__count ${
                  resetCount > 0
                    ? 'reset-requests-btn__count--active'
                    : 'reset-requests-btn__count--muted'
                }`}
                aria-hidden="true"
              >
                {resetCount}
              </span>
            )}
          </Button>
          </div>
        </div>

        {/* ── Password reset requests panel (view only) ── */}
        {resetOpen && (
          <section
            id="reset-requests-panel"
            className="reset-requests"
            aria-labelledby="reset-requests-title"
          >
            <Card className="user-management__card reset-requests__card">
              <div className="reset-requests__head">
                <h3 id="reset-requests-title" className="reset-requests__title">
                  Password reset requests
                </h3>
                <Button
                  variant="ghost"
                  className="reset-requests__close"
                  onClick={() => setResetOpen(false)}
                >
                  Close
                </Button>
              </div>

              {resetLoading ? (
                <p className="user-management__status" role="status" aria-live="polite">
                  Loading requests…
                </p>
              ) : resetError ? (
                <Alert variant="error" className="reset-requests__alert">
                  {resetError}{' '}
                  <button
                    type="button"
                    className="reset-requests__retry"
                    onClick={() => setResetFetchKey((k) => k + 1)}
                  >
                    Try again
                  </button>
                </Alert>
              ) : !resetRequests || resetRequests.length === 0 ? (
                <p className="user-management__status" role="status">
                  No password reset requests.
                </p>
              ) : (
                <div className="user-management__table-scroll">
                  <table className="users-table reset-requests__table">
                    <thead>
                      <tr>
                        <th scope="col">Username</th>
                        <th scope="col">Email</th>
                        <th scope="col">Role</th>
                        <th scope="col">Requested on</th>
                        <th scope="col" className="users-table__actions-head">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {resetRequests.map((r, i) => {
                        const id = r?._id ?? r?.id;
                        const linkable = id != null && knownUserIds.has(String(id));
                        return (
                          <tr key={id != null ? String(id) : `req-${i}`} className="users-table__row">
                            <th
                              scope="row"
                              className="users-table__username-cell"
                              data-label="Username"
                            >
                              {linkable ? (
                                <Link
                                  to={`/admin/users/${id}`}
                                  className="users-table__username-link"
                                >
                                  {r.username || '—'}
                                </Link>
                              ) : (
                                r.username || '—'
                              )}
                            </th>
                            <td className="users-table__cell" data-label="Email">
                              {r.email || '—'}
                            </td>
                            <td className="users-table__cell" data-label="Role">
                              <span
                                className={`role-badge role-badge--${
                                  r.role === 'Admin' ? 'admin' : 'technician'
                                }`}
                              >
                                {r.role || '—'}
                              </span>
                            </td>
                            <td className="users-table__cell" data-label="Requested on">
                              {formatRequestedAt(r.passwordResetRequestedAt)}
                            </td>
                            <td className="users-table__actions-cell">
                              {id != null && (
                                <a
                                  href={`/admin/users/${encodeURIComponent(String(id))}/reset-password`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="users-table__view-link"
                                  aria-label={`View password reset request for ${r.username || 'this account'} (opens in a new tab)`}
                                >
                                  View
                                </a>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </section>
        )}

        {/* ── Notifications ── */}
        {successMessage && (
          <Alert variant="success" className="user-management__notice">
            {successMessage}
          </Alert>
        )}
        {error && (
          <Alert variant="error" className="user-management__notice">
            {error}
          </Alert>
        )}

        {/* ── List ── */}
        <Card className="user-management__card">
          {loading ? (
            <p className="user-management__status" role="status" aria-live="polite">
              Loading users…
            </p>
          ) : users.length === 0 ? (
            <p className="user-management__status" role="status">
              No accounts yet. Use “Add Technician” to create the first one.
            </p>
          ) : (
            <div className="user-management__table-scroll">
              <table className="users-table">
                <thead>
                  <tr>
                    <th scope="col">Username</th>
                    <th scope="col">Email</th>
                    <th scope="col">Role</th>
                    <th scope="col">Status</th>
                    {hasCreatedAt && <th scope="col">Date Added</th>}
                    <th scope="col" className="users-table__actions-head">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>

                  {users.map((u) => {
                    const id = pickId(u);
                    const isConfirming =
                      !!deleteFlow.confirmingUser &&
                      String(pickId(deleteFlow.confirmingUser)) === String(id);
                    const self = deleteFlow.isSelf(u);

                    return (
                      <React.Fragment key={String(id)}>
                        <tr className="users-table__row">
                          <th
                            scope="row"
                            className="users-table__username-cell"
                            data-label="Username"
                          >
                            <Link
                              to={`/admin/users/${id}`}
                              className="users-table__username-link"
                            >
                              {u.username || '—'}
                            </Link>
                          </th>
                          <td className="users-table__cell" data-label="Email">
                            {u.email || '—'}
                          </td>
                          <td className="users-table__cell" data-label="Role">
                            <span
                              className={`role-badge role-badge--${
                                u.role === 'Admin' ? 'admin' : 'technician'
                              }`}
                            >
                              {u.role || '—'}
                            </span>
                          </td>
                          <td className="users-table__cell" data-label="Status">
                            <span
                              className={`status-badge status-badge--${
                                u.isActive === false ? 'inactive' : 'active'
                              }`}
                            >
                              {u.isActive === false ? 'Inactive' : 'Active'}
                            </span>
                          </td>
                          {hasCreatedAt && (
                            <td className="users-table__cell" data-label="Date Added">
                              {formatDate(u.createdAt)}
                            </td>
                          )}
                          <td className="users-table__actions-cell">
                            <Link
                              to={`/admin/users/${id}`}
                              className="users-table__view-link"
                            >
                              View
                            </Link>
                            {self ? (
                              <button
                                type="button"
                                className="users-table__delete users-table__delete--disabled"
                                disabled
                                aria-label="You can't deactivate your own account"
                                title="You can't deactivate your own account"
                              >
                                Deactivate
                              </button>
                            ) : u.isActive === false ? (
                              <button
                                type="button"
                                className="users-table__view-link"
                                onClick={() => handleReactivate(u)}
                              >
                                Reactivate
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="users-table__delete"
                                onClick={() => deleteFlow.openConfirm(u)}
                              >
                                Deactivate
                              </button>
                            )}
                          </td>
                        </tr>


                        {isConfirming && (
                          <tr className="users-table__confirm-row">
                            <td
                              className="users-table__confirm-cell"
                              colSpan={columnsCount}
                            >
                              <DeleteAccountConfirm
                                user={deleteFlow.confirmingUser}
                                deleting={deleteFlow.deleting}
                                error={deleteFlow.error}
                                onCancel={deleteFlow.closeConfirm}
                                onConfirm={handleConfirmDelete}
                              />
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* ── Monthly added-count summary ── */}
        <section
          className="user-management__summary"
          aria-labelledby="user-management-summary-title"
        >
          <h3
            id="user-management-summary-title"
            className="user-management__summary-title"
          >
            Accounts added per month
          </h3>
          <Card className="user-management__summary-card">
            {loading ? (
              <p className="user-management__summary-empty" role="status" aria-live="polite">
                Loading…
              </p>
            ) : users.length === 0 ? (
              <p className="user-management__summary-empty">
                No accounts added yet.
              </p>
            ) : !hasCreatedAt ? (
              <p className="user-management__summary-empty">
                Monthly totals aren&rsquo;t available — the user API response
                doesn&rsquo;t include a creation date.
              </p>
            ) : monthlyCounts.length === 0 ? (
              <p className="user-management__summary-empty">
                No accounts added in the last 6 months.
              </p>
            ) : (
              <ul className="user-management__summary-list">
                {monthlyCounts.map((m) => (
                  <li key={m.key} className="user-management__summary-item">
                    <span className="user-management__summary-month">{m.label}</span>
                    <span className="user-management__summary-count">
                      {m.count} added
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>
      </div>
    </div>
  );
}

