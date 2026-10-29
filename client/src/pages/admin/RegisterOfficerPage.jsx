import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../../components/ui/Card';
import TextField from '../../components/ui/TextField';
import PasswordField from '../../components/ui/PasswordField';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import './RegisterOfficerPage.css';
import { createUser } from '../../api/usersApi';

const INITIAL_FORM = {
  fullName: '',
  username: '',
  nicNumber: '',
  contactNumber: '',
  email: '',
  role: 'Technician',
  password: '',
  confirmPassword: '',
};

function generatePassword() {
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const lowercase = 'abcdefghijklmnopqrstuvwxyz';
  const digits = '0123456789';
  const special = '!@#$%&*';
  const all = uppercase + lowercase + digits + special;

  let pwd = '';
  pwd += uppercase[Math.floor(Math.random() * uppercase.length)];
  pwd += lowercase[Math.floor(Math.random() * lowercase.length)];
  pwd += digits[Math.floor(Math.random() * digits.length)];
  pwd += special[Math.floor(Math.random() * special.length)];

  for (let i = 0; i < 8; i++) {
    pwd += all[Math.floor(Math.random() * all.length)];
  }

  // Shuffle
  return pwd
    .split('')
    .sort(() => Math.random() - 0.5)
    .join('');
}

function validate(form) {
  const errors = {};

  // Full name
  if (!form.fullName.trim()) {
    errors.fullName = 'Full name is required.';
  } else if (form.fullName.trim().length < 2) {
    errors.fullName = 'Name must be at least 2 characters.';
  }

  // Username
  if (!form.username.trim()) {
    errors.username = 'Username is required.';
  }

  // NIC / Employee number
  if (!form.nicNumber.trim()) {
    errors.nicNumber = 'Employee / NIC number is required.';
  } else {
    const nicRegex = /^(\d{9}[VvXx]|\d{12})$/;
    if (!nicRegex.test(form.nicNumber.trim())) {
      errors.nicNumber = 'Enter a valid NIC number (9 digits + V/X or 12 digits).';
    }
  }

  // Contact number
  if (!form.contactNumber.trim()) {
    errors.contactNumber = 'Contact number is required.';
  } else {
    const phoneRegex = /^(?:\+94|0)[1-9]\d{8}$/;
    if (!phoneRegex.test(form.contactNumber.trim())) {
      errors.contactNumber = 'Enter a valid Sri Lankan phone number (e.g. 0771234567 or +94771234567).';
    }
  }

  // Email (optional)
  if (form.email.trim()) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
  }

  // Role
  if (!['Admin', 'Technician'].includes(form.role)) {
    errors.role = "Please select a role";
  }

  // Password
  if (!form.password) {
    errors.password = 'Temporary password is required.';
  } else if (form.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(form.password)) {
    errors.password = 'Password must include uppercase, lowercase, and a number.';
  }

  // Confirm password
  if (!form.confirmPassword) {
    errors.confirmPassword = 'Please confirm the password.';
  } else if (form.password !== form.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

export default function RegisterOfficerPage({ user = { role: 'Admin' }, onLogout }) {
  const navigate = useNavigate();

  const [form, setForm] = useState({ ...INITIAL_FORM });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState('idle'); // 'idle' | 'success' | 'error'
  const [serverError, setServerError] = useState('');
  const [createdOfficer, setCreatedOfficer] = useState(null);

  // ----- Route guard -----
  useEffect(() => {
    if (!user || user.role !== 'Admin') {
      navigate('/login', { replace: true });
    }
  }, [user, navigate]);

  // ----- Handlers -----
  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));

    // Clear field-level error when user edits the field
    setErrors((prev) => {
      if (prev[name]) {
        const next = { ...prev };
        delete next[name];
        return next;
      }
      return prev;
    });

    // Reset submit status if user makes changes after success/error
    setSubmitStatus('idle');
    setServerError('');
  }, []);

  const handleGeneratePassword = useCallback(() => {
    const pwd = generatePassword();
    setForm((prev) => ({ ...prev, password: pwd, confirmPassword: pwd }));
    // Clear any existing password errors
    setErrors((prev) => {
      const next = { ...prev };
      delete next.password;
      delete next.confirmPassword;
      return next;
    });
  }, []);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();

      // Validate
      const validationErrors = validate(form);
      setErrors(validationErrors);
      if (Object.keys(validationErrors).length > 0) {
        return;
      }

      setIsSubmitting(true);
      setServerError('');
      setSubmitStatus('idle');

      try {
        // Simulate API call — replace with real fetch/axios to backend
        /* const response = await new Promise((resolve, reject) => {
          setTimeout(() => {
            // Simulate duplicate NIC check
            if (form.nicNumber.trim().toLowerCase() === '990990990v') {
              reject({ type: 'duplicate', field: 'nicNumber', message: 'An account with this Employee / NIC number already exists.' });
            } else if (form.nicNumber.trim() === '999999999v') {
              reject({ type: 'server', message: 'Unable to connect to the server. Please try again later.' });
            } else {
              resolve({
                id: 'OFF-' + Date.now().toString().slice(-6),
                name: form.fullName.trim(),
                nicNumber: form.nicNumber.trim(),
              }); 
            }
          }, 1500);
        }); */

        const userData = {
          fullname: form.fullName,
          username: form.username,
          nic: form.nicNumber,
          email: form.email,
          role: form.role,
          password: form.confirmPassword
        }

        console.log(userData)

        createUser(userData)
        .then(response => {
          console.log(response);
          // Success
          setCreatedOfficer({ id: response.user.id, name: response.user.fullname, nicNumber: response.user.nicNumber, username: response.user.username, role: response.user.role });
          setSubmitStatus('success');
        
        })
        .catch(err => {
          setErrors(err.message || 'Unable to create a user. Please try again.');
        });

      } catch (err) {
        if (err.type === 'duplicate') {
          setErrors((prev) => ({ ...prev, [err.field]: err.message }));
        } else {
          setServerError(err.message || 'An unexpected error occurred. Please try again later.');
          setSubmitStatus('error');
        }
      } finally {
        setIsSubmitting(false);
      }
    },
    [form]
  );

  const handleReset = useCallback(() => {
    setForm({ ...INITIAL_FORM });
    setErrors({});
    setSubmitStatus('idle');
    setServerError('');
    setCreatedOfficer(null);
  }, []);

  const handleBackToUserList = useCallback(() => {
    navigate('/admin/users');
  }, [navigate]);

  // ----- Success state -----
  if (submitStatus === 'success' && createdOfficer) {
    return (
      <div className="register-officer">
        <div className="register-officer__container">
          <div className="register-officer__header">
            <h2 className="register-officer__heading">Register New Officer</h2>
          </div>
          <Card className="register-officer__card">
            <Alert variant="success" className="register-officer__success-alert">
              <p className="register-officer__success-title">Officer account created successfully</p>
              <p className="register-officer__success-detail">
                <strong>Name:</strong> {createdOfficer.name}
              </p>
              <p className="register-officer__success-detail">
                <strong>Employee / NIC:</strong> {createdOfficer.nicNumber}
              </p>
              <p className="register-officer__success-detail">
                <strong>Username:</strong> {createdOfficer.username}
              </p>
              <p className="register-officer__success-detail">
                <strong>Role:</strong> {createdOfficer.role}
              </p>
              <p className="register-officer__success-detail">
                <strong>Officer ID:</strong> {createdOfficer.id}
              </p>
            </Alert>
            <div className="register-officer__success-actions">
              <Button variant="primary" onClick={handleReset}>
                Register another officer
              </Button>
              <Button variant="secondary" onClick={handleBackToUserList}>
                Back to user list
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  // ----- Form state -----
  return (
    <div className="register-officer">
      <div className="register-officer__container">
        <div className="register-officer__header">
          <h2 className="register-officer__heading">Register New Officer</h2>
          <p className="register-officer__subtext">
            Create a login account for a veterinary officer. The officer will use these credentials to sign in.
          </p>
        </div>

        {serverError && (
          <Alert variant="error" className="register-officer__server-error">
            {serverError}
          </Alert>
        )}

        <Card className="register-officer__card">
          <form onSubmit={handleSubmit} noValidate>
            <div className="register-officer__form-grid">
              {/* --- Column 1: Identity fields --- */}
              <div className="register-officer__form-column">
                <div className="register-officer__column-heading">Identity Information</div>
                <TextField
                  id="fullName"
                  name="fullName"
                  label="Full name"
                  placeholder="e.g. Gihan Harsha Perera"
                  value={form.fullName}
                  onChange={handleChange}
                  error={errors.fullName}
                  required
                  disabled={isSubmitting}
                />
                <TextField
                  id="username"s
                  name="username"
                  label="Username"
                  placeholder="e.g. BD-120"
                  value={form.username}
                  onChange={handleChange}
                  error={errors.username}
                  autoComplete="off"
                  required
                  disabled={isSubmitting}
                />
                <TextField
                  id="nicNumber"
                  name="nicNumber"
                  label="Employee / NIC number"
                  placeholder="e.g. 199012345678 or 901234567V"
                  value={form.nicNumber}
                  onChange={handleChange}
                  error={errors.nicNumber}
                  required
                  disabled={isSubmitting}
                />
                <TextField
                  id="contactNumber"
                  name="contactNumber"
                  label="Contact number"
                  placeholder="e.g. 0771234567"
                  value={form.contactNumber}
                  onChange={handleChange}
                  error={errors.contactNumber}
                  required
                  disabled={isSubmitting}
                />
                <TextField
                  id="email"
                  name="email"
                  label="Email (optional)"
                  type="email"
                  placeholder="e.g. officer@example.com"
                  value={form.email}
                  onChange={handleChange}
                  error={errors.email}
                  disabled={isSubmitting}
                />
              </div>

              {/* --- Column 2: Account / Credential fields --- */}
              <div className="register-officer__form-column">
                <div className="register-officer__column-heading">Account & Credentials</div>
                <div className="register-officer__role-display">
                  <label htmlFor="role" className="register-officer__role-label">
                    Role <span aria-hidden="true">*</span>
                  </label>
                  <select
                    id="role"
                    name="role"
                    className="register-officer__role-select"
                    value={form.role}
                    onChange={handleChange}
                    disabled={isSubmitting}
                    required
                  >
                    <option value="Technician">Technician</option>
                    <option value="Admin">Admin</option>
                  </select>
                  {errors.role && (
                    <span className="register-officer__role-error">{errors.role}</span>
                  )}
                </div>
                <div className="register-officer__password-row">
                  <div className="register-officer__password-field-wrapper">
                    <PasswordField
                      id="password"
                      name="password"
                      label="Temporary password"
                      placeholder="Enter or generate a password"
                      value={form.password}
                      onChange={handleChange}
                      error={errors.password}
                      disabled={isSubmitting}
                      required
                    />
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    className="register-officer__generate-btn"
                    onClick={handleGeneratePassword}
                    disabled={isSubmitting}
                  >
                    Generate
                  </Button>
                </div>
                <PasswordField
                  id="confirmPassword"
                  name="confirmPassword"
                  label="Confirm password"
                  placeholder="Re-enter the password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  error={errors.confirmPassword}
                  disabled={isSubmitting}
                  required
                />
                <p className="register-officer__password-note">
                  Share this password with the officer through a secure channel. They will be required to change it on first login. (Backend requirement: enforce password change on first login.)
                </p>
              </div>
            </div>

            {/* --- Action row --- */}
            <div className="register-officer__actions">
              <Button
                type="button"
                variant="ghost"
                onClick={handleBackToUserList}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={isSubmitting}
                loading={isSubmitting}
                loadingText="Creating account…"
              >
                Create account
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}