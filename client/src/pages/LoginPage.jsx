import React, { useState, useCallback } from 'react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import TextField from '../components/ui/TextField';
import PasswordField from '../components/ui/PasswordField';
import Alert from '../components/ui/Alert';
import * as authApi from '../api/authApi';
import logo from '../assets/vet logo.png';
import './LoginPage.css';

/**
 * LoginPage — Handles authentication for both Officer and Admin roles.
 * No role-specific branching exists here; a single login() call is made,
 * and the backend determines role-based routing after authentication.
 *
 * Auth is cookie-based (httpOnly cookies set by the API), so no token is kept
 * in the client. The role returned by the backend ('Admin' | 'Technician') is
 * passed through untouched — the consuming code decides what to do with it.
 */
export default function LoginPage({ onLogin }) {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [loading, setLoading] = useState(false);

  // Inline view state for the card: 'signin' | 'forgot' | 'forgot-success'
  const [view, setView] = useState('signin');

  // Forgot-password (reset request) form state — separate from the sign-in form
  const [resetUsername, setResetUsername] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetSubmitting, setResetSubmitting] = useState(false);
  const [resetSubmitError, setResetSubmitError] = useState('');

  const handleChange = useCallback((field) => (e) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
    // Clear field error on change
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    // Clear submit error on any change
    if (submitError) setSubmitError('');
  }, [errors, submitError]);

  const validate = useCallback(() => {
    const newErrors = {};
    if (!formData.username.trim()) {
      newErrors.username = 'Username or Employee ID is required.';
    }
    if (!formData.password) {
      newErrors.password = 'Password is required.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setSubmitError('');

    try {
      // Cookie-based login: the API sets httpOnly cookies and returns
      // { success: true, user: { id, username, role } } — no token in the body.
      const data = await authApi.login(formData.username, formData.password);

      const user = data?.user;
      if (!user) {
        setSubmitError('Something went wrong. Please try again.');
        return;
      }

      // Pass the backend's user object through untouched; `role` is 'Admin' or
      // 'Technician' and the consuming code decides how to use it.
      if (onLogin) {
        onLogin(user);
      }
    } catch (err) {
      if (err.status === 401) {
        // 401 — invalid credentials. Never reveal which field was wrong.
        setSubmitError('Incorrect username or password.');
      } else if (err.status === 400) {
        // 400 — the backend rejected the payload (e.g. a missing field).
        setSubmitError(err.message || 'Something went wrong. Please try again.');
      } else {
        // Any other status (e.g. 500) or a network/CORS failure.
        setSubmitError('Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResetUsernameChange = useCallback((e) => {
    setResetUsername(e.target.value);
    // Clear field error on change
    if (resetError) setResetError('');
    // Clear submit error on change
    if (resetSubmitError) setResetSubmitError('');
  }, [resetError, resetSubmitError]);

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    if (!resetUsername.trim()) {
      setResetError('Username or Employee ID is required.');
      return;
    }

    setResetSubmitting(true);
    setResetSubmitError('');

    try {
      // POST /api/auth/forgot-password — asks the backend to raise a reset
      // request for this account.
      await authApi.forgotPassword(resetUsername.trim());
      setView('forgot-success');
    } catch (err) {
      // A 404 ("no account found with this username") is shown as the same
      // neutral confirmation as a success, so the UI never reveals whether a
      // username exists. Anything else is a real error.
      if (err.status === 404) {
        setView('forgot-success');
      } else if (err.status) {
        // HTTP error (e.g. 400 missing username, 500) — surface the backend's
        // message when it sent one.
        setResetSubmitError(
          err.message || 'Unable to send your request. Please try again.'
        );
      } else {
        // Network/CORS failure — no HTTP status on the error.
        setResetSubmitError(
          'Unable to send your request. Please check your connection and try again.'
        );
      }
    } finally {
      setResetSubmitting(false);
    }
  };

  const handleBackToSignIn = useCallback(() => {
    setView('signin');
    // Clear the reset form's local state so it doesn't carry over if reopened
    setResetUsername('');
    setResetError('');
    setResetSubmitError('');
  }, []);

  return (
    <div className="login-page">
      <Card className="login-card">
        {/* Logo / Icon */}
        <div className="login-card__icon">
          <img
            src={logo}
            alt="Department of Animal Production and Health logo"
            className="login-card__logo"
          />
        </div>

        {/* ── Sign-in view (default) ─────────────────────────────── */}
        {view === 'signin' && (
          <>
            {/* Heading */}
            <h2 className="login-card__heading">Sign in</h2>
            <p className="login-card__subtext">Enter your credentials to continue</p>

            {/* Submit-level error banner */}
            {submitError && (
              <Alert variant="error" className="login-card__error-banner">
                {submitError}
              </Alert>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} noValidate>
              <div className="login-card__fields">
                <TextField
                  id="username"
                  label="Username or Employee ID"
                  type="text"
                  value={formData.username}
                  onChange={handleChange('username')}
                  placeholder="Enter your NIC or Employee ID"
                  error={errors.username}
                  autoComplete="username"
                  required
                  disabled={loading}
                />

                <PasswordField
                  id="password"
                  label="Password"
                  value={formData.password}
                  onChange={handleChange('password')}
                  error={errors.password}
                  autoComplete="current-password"
                  required
                  disabled={loading}
                />
              </div>

              {/* Forgot password trigger — toggles the inline reset-request view */}
              <div className="login-card__options">
                <button
                  type="button"
                  className="login-card__forgot-link"
                  onClick={() => setView('forgot')}
                  disabled={loading}
                >
                  Forgot password?
                </button>
              </div>

              {/* Submit button */}
              <Button
                type="submit"
                variant="primary"
                fullWidth
                loading={loading}
                disabled={loading}
              >
                Sign in
              </Button>
            </form>

            {/* Footer */}
            <p className="login-card__help">
              Need help accessing your account? Contact your system administrator.
            </p>
          </>
        )}

        {/* ── Reset-request view ─────────────────────────────────── */}
        {view === 'forgot' && (
          <>
            {/* Heading */}
            <h2 className="login-card__heading">Reset your password</h2>
            <p className="login-card__subtext">
              Enter your username or employee ID. Your system administrator will be
              notified and will send you a new password.
            </p>

            {/* Submit-level error banner */}
            {resetSubmitError && (
              <Alert variant="error" className="login-card__error-banner">
                {resetSubmitError}
              </Alert>
            )}

            {/* Form */}
            <form onSubmit={handleForgotSubmit} noValidate>
              <div className="login-card__fields">
                <TextField
                  id="reset-username"
                  label="Username or Employee ID"
                  type="text"
                  value={resetUsername}
                  onChange={handleResetUsernameChange}
                  placeholder="Enter your NIC or Employee ID"
                  error={resetError}
                  autoComplete="username"
                  required
                  disabled={resetSubmitting}
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                fullWidth
                loading={resetSubmitting}
                disabled={resetSubmitting}
              >
                Send request
              </Button>
            </form>

            {/* Back to sign in */}
            <div className="login-card__back-row">
              <button
                type="button"
                className="login-card__forgot-link"
                onClick={handleBackToSignIn}
                disabled={resetSubmitting}
              >
                Back to sign in
              </button>
            </div>
          </>
        )}

        {/* ── Request-success view ───────────────────────────────── */}
        {view === 'forgot-success' && (
          <>
            {/* Heading */}
            <h2 className="login-card__heading">Reset your password</h2>

            <Alert variant="success" className="login-card__success-banner">
              Request sent. If this account exists, your administrator will email you a
              new password shortly.
            </Alert>

            {/* Back to sign in */}
            <div className="login-card__back-row">
              <button
                type="button"
                className="login-card__forgot-link"
                onClick={handleBackToSignIn}
              >
                Back to sign in
              </button>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}