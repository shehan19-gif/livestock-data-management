import { apiRequest } from './client';

/**
 * User management endpoints (all Admin-only per the API guide).
 *
 * Built on the same `apiRequest` client as `authApi.js`, so errors arrive as
 * `Error` objects carrying the backend's `message` and a numeric `.status`
 * (400 / 403 / 404 / 409 / 500) — the pages key their error handling off that.
 *
 * The backend's documented contract for the update route is to send ONLY the
 * fields that actually changed, so `updateUser` takes a plain object of the
 * changed fields rather than the whole form.
 */

// POST /users/create - Create an user account
export const createUser = (userData) => apiRequest(`/users/create`, {
  method: 'POST',
  body: JSON.stringify(userData),
});

// GET /users/ — every user account (Admins and Technicians).
export const getUsers = () => apiRequest('/users/', { method: 'GET' });

// GET /users/:id — a single user account.
export const getUserById = (id) => apiRequest(`/users/${id}`, { method: 'GET' });

// PUT /users/update/:id — send ONLY the changed fields.
export const updateUser = (id, changedFields) =>
  apiRequest(`/users/update/${id}`, {
    method: 'PUT',
    body: JSON.stringify(changedFields),
  });

// DELETE /users/delete/:id
export const deleteUser = (id) =>
  apiRequest(`/users/delete/${id}`, { method: 'DELETE' });

// PATCH /users/reactivate/:id
export const reactivateUser = (id) =>
  apiRequest(`/users/reactivate/${id}`, { method: 'PATCH' });