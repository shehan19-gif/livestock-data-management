import { apiRequest } from './client';

/*
 * Delete endpoints for the Manage Farms / Manage Animals pages (API guide,
 * sections 3 and 4). Same `apiRequest` client as `farmersEditApi.js`, so errors
 * arrive as `Error` objects carrying the backend's `message` and `.status`.
 */

/** DELETE /api/farmers/:id — Admin only. 404 if not found. */
export const deleteFarm = (id) => apiRequest(`/farmers/${id}`, { method: 'DELETE' });

/** DELETE /api/animals/:id — Technician only. 404 if not found. */
export const deleteAnimal = (id) => apiRequest(`/animals/${id}`, { method: 'DELETE' });
