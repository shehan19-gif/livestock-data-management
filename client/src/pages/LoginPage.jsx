import React, { useState, useCallback } from 'react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import TextField from '../components/ui/TextField';
import PasswordField from '../components/ui/PasswordField';
import Checkbox from '../components/ui/Checkbox';
import Alert from '../components/ui/Alert';
import logo from '../assets/vet logo.png';
import './LoginPage.css';

const API_BASE_URL = 'https://livestock-data-management.vercel.app';

/**
 * LoginPage — Handles authentication for both Officer and Admin roles.
 * No role-specific branching exists here; a single login() call is made,
 * and the backend determines role-based routing after authentication.
 */
export default function LoginPage({ onLogin }) {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    role: 'Officer', // Default role; backend will determine actual role
    rememberMe: false,
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = useCallback((field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setFormData((prev) => ({ ...prev, [field]: value }));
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
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: formData.username,
          password: formData.password,
        }),
      });

      const data = await response.json().catch(() => null);

      // response.ok එක true නම් (HTTP status 200-299) පමණක් පරීක්ෂා කිරීම සිදුකරයි
      if (!response.ok) {
        setSubmitError(
          data?.message || 'Incorrect username or password. Please try again.'
        );
        return;
      }

      // Success logic - Backend response එකෙන් user details නැතත් fallback values භාවිතා කරයි
      const userData = {
        id: data?.user?.id || data?.id,
        username: data?.user?.username || formData.username,
        role: data?.user?.role || data?.role || 'Officer',
        token: data?.accessToken || data?.token,
      };

      if (onLogin) {
        onLogin(userData);
      }
    } catch (err) {
      setSubmitError(
        'Unable to reach the server. Please check your connection and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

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

          {/* Remember me + Forgot password row */}
          <div className="login-card__options">
            <Checkbox
              id="remember-me"
              label="Remember me"
              checked={formData.rememberMe}
              onChange={handleChange('rememberMe')}
              disabled={loading}
            />
            <a href="#forgot-password" className="login-card__forgot-link">
              Forgot password?
            </a>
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
      </Card>
    </div>
  );
}