import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Card from '../../components/ui/Card';
import TextField from '../../components/ui/TextField';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import DeleteAccountConfirm from '../../components/ui/DeleteAccountConfirm';
import useDeleteUser from './useDeleteUser';
import * as usersApi from '../../api/usersApi';
import './UserDetailPage.css';

/**
 * UserDetailPage — View B: read/edit a single account, reached from the list
 * or via /admin/users/:id.
 *
 * Read-mode first (never a form straight away). "Edit" reveals the same fields
 * as a form; on save only the changed fields are sent to PUT /users/update/:id.
 * The Admin's own record has its Role field disabled and its Delete action
 * disabled — mirroring the backend's `403 changing own role` / `403 deleting
 * own account` safeguards so the error is caught client-side.
 */

const ROLE_OPTIONS = [
  { value: 'Admin', label: 'Admin' },
  { value: 'Technician', label: 'Technician' },
];

const pickId = (u) => u?.id ?? u?._id;

// Accept the common single-user envelope shapes:
// { user: {...} }, { data: {...} }, { data: { user: {...} } }, or the raw user.
function extractUser(body) {
  const raw = body?.user ?? body?.data ?? body;
  return raw?.user ?? raw ?? null;
}

function validate(form) {
  const errors = {};

  if (!form.username.trim()) {
    errors.username = 'Username is required.';
  }

  if (!form.email.trim()) {
    errors.email = 'Email is required.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }

  if (form.contactNumber.trim() && !/^\d{10}$/.test(form.contactNumber.trim())) {
    errors.contactNumber = 'Enter a 10-digit phone number (e.g. 0771234567).';
  }

  if (!form.role) {
    errors.role = 'Role is required.';
  }

  return errors;
}

// Best-effort mapping of a 409 message onto the field it concerns.
function conflictField(message = '') {
  const m = message.toLowerCase();
  if (m.includes('email')) return 'email';
  if (m.includes('username') || m.includes('user name')) return 'username';
  return null;
}

export default function UserDetailPage({ user: currentUser = {}, onLogout }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const currentUserId = currentUser?.id ?? currentUser?._id;

  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notFound, setNotFound] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({ username: '', email: '', contactNumber: '', role: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState('');

  const deleteFlow = useDeleteUser(currentUserId);
  const isSelf = deleteFlow.isSelf(account);

  // ----- Route guard (defensive — AdminRoute already handles this) -----
  useEffect(() => {
    if (!currentUser || currentUser.role !== 'Admin') {
      navigate('/login', { replace: true });
    }
  }, [currentUser, navigate]);

  // ----- Fetch the single user, keyed off the route's :id -----
  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setLoadError('');
    setNotFound(false);
    setAccount(null);
    setIsEditing(false);
    setSaveSuccess('');

    usersApi
      .getUserById(id)
      .then((body) => {
        if (cancelled) return;
        const u = extractUser(body);
        if (!u || !pickId(u)) {
          setNotFound(true);
        } else {
          setAccount(u);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 404) {
          setNotFound(true);
        } else {
          setLoadError(err.message || 'Unable to load this account. Please try again.');
        }
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  // ----- Derived: is there anything to save? -----
  const hasChanges = useMemo(() => {
    if (!account) return false;
    if (form.username.trim() !== (account.username ?? '')) return true;
    if (form.email.trim() !== (account.email ?? '')) return true;
    if (!isSelf && form.role !== (account.role ?? '')) return true;
    if (form.contactNumber.trim() !== (account.contactNumber ?? '')) return true;
    return false;
  }, [form, account, isSelf]);

  // ----- Handlers -----
  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));

    setFieldErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
    setServerError('');
  }, []);

  // The shared <Select> doesn't expose a `name` attribute, so the Role change
  // is handled explicitly rather than through handleChange's `e.target.name`.
  const handleRoleChange = useCallback((e) => {
    const { value } = e.target;
    setForm((prev) => ({ ...prev, role: value }));
    setFieldErrors((prev) => {
      if (!prev.role) return prev;
      const next = { ...prev };
      delete next.role;
      return next;
    });
    setServerError('');
  }, []);

  const startEdit = useCallback(() => {
    if (!account) return;
    setForm({
      username: account.username ?? '',
      email: account.email ?? '',
      contactNumber: account.contactNumber ?? '',
      role: account.role ?? '',
    });
    setFieldErrors({});
    setServerError('');
    setSaveSuccess('');
    setIsEditing(true);
  }, [account]);

  const cancelEdit = useCallback(() => {
    setIsEditing(false);
    setFieldErrors({});
    setServerError('');
  }, []);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();

      const validationErrors = validate(form);
      setFieldErrors(validationErrors);
      if (Object.keys(validationErrors).length > 0) return;

      // Build the request body from ONLY the fields that actually changed.
      const changed = {};
      if (form.username.trim() !== (account.username ?? '')) {
        changed.username = form.username.trim();
      }
      if (form.email.trim() !== (account.email ?? '')) {
        changed.email = form.email.trim();
      }
      if (form.contactNumber.trim() !== (account.contactNumber ?? '')) {
        changed.contactNumber = form.contactNumber.trim();
      }
      if (!isSelf && form.role !== (account.role ?? '')) {
        changed.role = form.role;
      }

      if (Object.keys(changed).length === 0) return;

      setIsSubmitting(true);
      setServerError('');

      try {
        await usersApi.updateUser(pickId(account), changed);
        setAccount((prev) => ({ ...prev, ...changed }));
        setFieldErrors({});
        setIsEditing(false);
        setSaveSuccess('Your changes were saved.');
      } catch (err) {
        if (err.status === 409) {
          // Username/email already exists → field-level error, not a banner.
          const field = conflictField(err.message);
          if (field) {
            setFieldErrors({ [field]: err.message });
          } else {
            setServerError(err.message || 'That username or email is already taken.');
          }
        } else if (err.status === 404) {
          setNotFound(true);
        } else if (err.status === 403) {
          setServerError(err.message || "You can't change your own role.");
        } else if (err.status === 400) {
          setServerError(err.message || 'Please check the form and try again.');
        } else {
          setServerError(err.message || 'Unable to save changes. Please try again.');
        }
      } finally {
        setIsSubmitting(false);
      }
    },
    [form, account, isSelf]
  );

  const handleConfirmDelete = useCallback(async () => {
    const gone = await deleteFlow.confirmDelete();
    if (gone) {
      navigate('/admin/users', {
        state: { deletedUsername: gone.username },
      });
    }
  }, [deleteFlow, navigate]);

  
  const handleReactivate = useCallback(async () => {
    setServerError('');
    try {
      await usersApi.reactivateUser(pickId(account));
      setAccount((prev) => ({ ...prev, isActive: true }));
      setSaveSuccess('Account reactivated.');
    } catch (err) {
      setServerError(err.message || 'Unable to reactivate this account.');
    }
  }, [account]);


  // ----- Back link shared by the loading/error/not-found states -----
  const backLink = (
    <Link to="/admin/users" className="user-detail__back">
      &larr; Back to user list
    </Link>
  );

  // ----- Standalone states -----
  if (loading) {
    return (
      <div className="user-detail">
        <div className="user-detail__container">
          {backLink}
          <Card className="user-detail__card">
            <p className="user-detail__status" role="status" aria-live="polite">
              Loading account…
            </p>
          </Card>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="user-detail">
        <div className="user-detail__container">
          {backLink}
          <Card className="user-detail__card">
            <p className="user-detail__status" role="status">
              This user no longer exists.
            </p>
          </Card>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="user-detail">
        <div className="user-detail__container">
          {backLink}
          <Alert variant="error" className="user-detail__notice">
            {loadError}
          </Alert>
        </div>
      </div>
    );
  }


  // ----- Loaded -----
  return (
    <div className="user-detail">
      <div className="user-detail__container">
        {backLink}

        <div className="user-detail__header">
          <h2 className="user-detail__heading">
            {account.username || 'Account'}
          </h2>
          <p className="user-detail__subtext">
            View or update this account&rsquo;s details.
          </p>
        </div>

        {saveSuccess && !isEditing && (
          <Alert variant="success" className="user-detail__notice">
            {saveSuccess}
          </Alert>
        )}

        {serverError && !isEditing && (
          <Alert variant="error" className="user-detail__notice">
            {serverError}
          </Alert>
        )}

        <Card className="user-detail__card">
          {!isEditing ? (
            /* ── Read mode ── */
            <div className="user-detail__read">
              <dl className="user-detail__fields">
                <div className="user-detail__field">
                  <dt className="user-detail__label">Username</dt>
                  <dd className="user-detail__value">{account.username || '—'}</dd>
                </div>
                <div className="user-detail__field">
                  <dt className="user-detail__label">Email</dt>
                  <dd className="user-detail__value">{account.email || '—'}</dd>
                </div>
                <div className="user-detail__field">
                  <dt className="user-detail__label">Contact number</dt>
                  <dd className="user-detail__value">{account.contactNumber || '—'}</dd>
                </div>
                <div className="user-detail__field">
                  <dt className="user-detail__label">Role</dt>
                  <dd className="user-detail__value">{account.role || '—'}</dd>
                </div>
                <div className="user-detail__field">
                  <dt className="user-detail__label">Status</dt>
                  <dd className="user-detail__value">
                    {account.isActive === false ? 'Inactive' : 'Active'}
                  </dd>
                </div>
              </dl>

              <div className="user-detail__actions">
                <Button variant="secondary" onClick={startEdit}>
                  Edit
                </Button>

                {account.isActive === false ? (
                  <Button variant="secondary" onClick={handleReactivate}>
                    Reactivate Account
                  </Button>
                ) : isSelf ? (
                  <div className="user-detail__delete-block">
                    <Button
                      variant="secondary"
                      className="user-detail__delete-btn"
                      disabled
                      aria-disabled="true"
                      aria-describedby="user-detail-delete-self-note"
                      title="You can't deactivate your own account"
                    >
                      Deactivate Account
                    </Button>
                    <p
                      id="user-detail-delete-self-note"
                      className="user-detail__self-note"
                    >
                      You can&rsquo;t deactivate your own account.
                    </p>
                  </div>
                ) : !deleteFlow.confirmingUser ? (
                  <Button
                    variant="secondary"
                    className="user-detail__delete-btn"
                    onClick={() => deleteFlow.openConfirm(account)}
                  >
                    Deactivate Account
                  </Button>
                ) : null}
              </div>

              {deleteFlow.confirmingUser && (
                <DeleteAccountConfirm
                  user={deleteFlow.confirmingUser}
                  deleting={deleteFlow.deleting}
                  error={deleteFlow.error}
                  onCancel={deleteFlow.closeConfirm}
                  onConfirm={handleConfirmDelete}
                  className="user-detail__confirm"
                />
              )}
            </div>
          ) : (

            /* ── Edit mode ── */
            <form className="user-detail__form" onSubmit={handleSubmit} noValidate>
              <div className="user-detail__form-grid">
                <TextField
                  id="edit-username"
                  name="username"
                  label="Username"
                  value={form.username}
                  onChange={handleChange}
                  error={fieldErrors.username}
                  required
                  disabled={isSubmitting}
                />
                <TextField
                  id="edit-email"
                  name="email"
                  type="email"
                  label="Email"
                  value={form.email}
                  onChange={handleChange}
                  error={fieldErrors.email}
                  required
                  disabled={isSubmitting}
                />
                <TextField
                  id="edit-contact"
                  name="contactNumber"
                  type="tel"
                  label="Contact number (optional)"
                  placeholder="e.g. 0771234567"
                  value={form.contactNumber}
                  onChange={handleChange}
                  error={fieldErrors.contactNumber}
                  disabled={isSubmitting}
                />

                {isSelf ? (
                  /* Own record → Role is not editable. A disabled, read-only
                     TextField announces the disabled state natively and links
                     the explanatory note via aria-describedby (helperText). */
                  <TextField
                    id="edit-role"
                    name="role"
                    label="Role"
                    value={account.role || ''}
                    readOnly
                    disabled
                    aria-disabled="true"
                    helperText="You can't change your own role."
                  />
                ) : (
                  <Select
                    id="edit-role"
                    label="Role"
                    value={form.role}
                    onChange={handleRoleChange}
                    options={ROLE_OPTIONS}
                    error={fieldErrors.role}
                    required
                    disabled={isSubmitting}
                  />
                )}
              </div>

              {serverError && (
                <Alert variant="error" className="user-detail__notice">
                  {serverError}
                </Alert>
              )}

              <div className="user-detail__actions">
                <Button
                  variant="ghost"
                  type="button"
                  onClick={cancelEdit}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  type="submit"
                  disabled={isSubmitting || !hasChanges}
                  loading={isSubmitting}
                  loadingText="Saving…"
                >
                  Save changes
                </Button>
              </div>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}

