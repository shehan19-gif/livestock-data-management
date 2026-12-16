import React, { useState, useEffect, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import PasswordField from '../../components/ui/PasswordField';
import * as usersApi from '../../api/usersApi';
import * as authApi from '../../api/authApi';
import './PasswordResetRequestPage.css';

/**
 * PasswordResetRequestPage — Admin-only view of one account's password reset
 * request, with a form to set a new password (PUT /auth/reset-password). The
 * backend emails the new password to the account's address.
 *
 * The typed password lives only in component state: it is never logged,
 * stored, put in the URL or shown back, and it is cleared after a successful
 * reset.
 */

const MIN_PASSWORD_LENGTH = 5; // API guide: /auth/reset-password, newPassword min 5
const EMPTY_FORM = { newPassword: '', confirmPassword: '' };

// GET /users/:id → { success, data: {...} }; accept { user } / raw shapes too.
function extractUser(body) {
  const raw = body?.user ?? body?.data ?? body;
  return raw?.user ?? raw ?? null;
}

// GET /auth/reset-requests → { success, data: [...] }; accept a bare array too.
function extractRequests(body) {
  const raw = body?.data ?? body;
  return Array.isArray(raw) ? raw : [];
}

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

function validate(form) {
  const errors = {};
  if (!form.newPassword) {
    errors.newPassword = 'New password is required.';
  } else if (form.newPassword.length < MIN_PASSWORD_LENGTH) {
    errors.newPassword = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (!form.confirmPassword) {
    errors.confirmPassword = 'Please confirm the new password.';
  } else if (form.newPassword && form.confirmPassword !== form.newPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  return errors;
}

export default function PasswordResetRequestPage() {
  const { id } = useParams();

  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [request, setRequest] = useState(null);
  const [requestError, setRequestError] = useState('');

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // ----- Load the account and its pending request (independent calls) -----
  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setLoadError('');
    setRequestError('');
    setAccount(null);
    setRequest(null);

    Promise.allSettled([usersApi.getUserById(id), authApi.getResetRequests()]).then(
      ([userResult, requestsResult]) => {
        if (cancelled) return;

        if (userResult.status === 'fulfilled') {
          const u = extractUser(userResult.value);
          if (u) setAccount(u);
          else setLoadError('Account not found.');
        } else {
          setLoadError(userResult.reason?.message || 'Unable to load this account.');
        }

        if (requestsResult.status === 'fulfilled') {
          const match = extractRequests(requestsResult.value).find(
            (r) => String(r?._id ?? r?.id) === String(id)
          );
          setRequest(match || null);
        } else {
          setRequestError(
            requestsResult.reason?.message || 'Unable to load the reset request.'
          );
        }

        setLoading(false);
      }
    );

    return () => {
      cancelled = true;
    };
  }, [id]);

  // ----- Form handlers -----
  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
    setSubmitError('');
  }, []);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      if (submitting) return;

      const nextErrors = validate(form);
      setErrors(nextErrors);
      if (Object.keys(nextErrors).length > 0) return;

      setSubmitting(true);
      setSubmitError('');
      try {
        const body = await authApi.resetPassword(String(id), form.newPassword);
        setForm(EMPTY_FORM);
        setErrors({});
        setSuccessMessage(body?.message || 'Password reset successfully.');
      } catch (err) {
        setSubmitError(err.message || 'Unable to reset the password. Please try again.');
      } finally {
        setSubmitting(false);
      }
    },
    [form, id, submitting]
  );

  const backLink = (
    <Link to="/admin/users" className="reset-request__back">
      &larr; Back to User Management
    </Link>
  );

  // ----- Standalone states -----
  if (loading) {
    return (
      <div className="reset-request">
        <div className="reset-request__container">
          {backLink}
          <Card className="reset-request__card">
            <p className="reset-request__status" role="status" aria-live="polite">
              Loading…
            </p>
          </Card>
        </div>
      </div>
    );
  }

  if (loadError || !account) {
    return (
      <div className="reset-request">
        <div className="reset-request__container">
          {backLink}
          <Alert variant="error" className="reset-request__notice">
            {loadError || 'Account not found.'}
          </Alert>
        </div>
      </div>
    );
  }

  return (
    <div className="reset-request">
      <div className="reset-request__container">
        {backLink}

        <div className="reset-request__header">
          <h2 className="reset-request__heading">Password reset request</h2>
          <p className="reset-request__subtext">
            Review the request and set a new password for this account.
          </p>
        </div>

        {/* ── Account and request ── */}
        <Card className="reset-request__card">
          <dl className="reset-request__details">
            <div className="reset-request__detail">
              <dt>Username</dt>
              <dd>{account.username || '—'}</dd>
            </div>
            <div className="reset-request__detail">
              <dt>Email</dt>
              <dd>{account.email || '—'}</dd>
            </div>
            <div className="reset-request__detail">
              <dt>Role</dt>
              <dd>{account.role || '—'}</dd>
            </div>
            <div className="reset-request__detail">
              <dt>Requested on</dt>
              <dd>
                {requestError ? (
                  <span className="reset-request__inline-error">{requestError}</span>
                ) : request ? (
                  formatRequestedAt(request.passwordResetRequestedAt)
                ) : (
                  <span className="reset-request__note">
                    There is no pending reset request for this account.
                  </span>
                )}
              </dd>
            </div>
          </dl>
        </Card>

        {/* ── Reset form / success ── */}
        <Card className="reset-request__card reset-request__form-card">
          {successMessage ? (
            <div className="reset-request__success">
              <Alert variant="success" className="reset-request__notice">
                {successMessage}
              </Alert>
              <Link to="/admin/users" className="reset-request__back">
                &larr; Back to User Management
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <h3 className="reset-request__form-title">Set a new password</h3>
              <p className="reset-request__form-help">
                The new password is sent to {account.email || 'the account’s email address'}.
              </p>

              {submitError && (
                <Alert variant="error" className="reset-request__notice">
                  {submitError}
                </Alert>
              )}

              <div className="reset-request__fields">
                <PasswordField
                  id="newPassword"
                  name="newPassword"
                  label="New password"
                  value={form.newPassword}
                  onChange={handleChange}
                  error={errors.newPassword}
                  autoComplete="new-password"
                  disabled={submitting}
                  required
                />
                <PasswordField
                  id="confirmPassword"
                  name="confirmPassword"
                  label="Confirm new password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  error={errors.confirmPassword}
                  autoComplete="new-password"
                  disabled={submitting}
                  required
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                className="reset-request__submit"
                loading={submitting}
                loadingText="Resetting…"
              >
                Reset password and send to email
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
