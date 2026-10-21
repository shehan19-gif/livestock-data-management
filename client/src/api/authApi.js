import { apiRequest } from "./client";

/**
 * Auth endpoints as documented by the backend.
 *
 * Role names returned by the backend are exactly `'Admin'` and `'Technician'`
 * (case-sensitive) — role checks elsewhere in the app must use those values.
 *
 * There is currently **no "get current user" / "me" endpoint**, so the
 * logged-in user cannot be restored from the cookies alone: refreshing the
 * browser drops the in-memory session and the user appears logged out until
 * they sign in again.
 */
export const getMe = () =>
  apiRequest("/auth/me", {
    method: "GET",
  });

export const login = (username, password) =>
  apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });

export const logout = () => apiRequest("/auth/logout", { method: "POST" });

export const forgotPassword = (username) =>
  apiRequest("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ username }),
  });

export const changePassword = (currentPassword, newPassword) =>
  apiRequest("/auth/change-password", {
    method: "PUT",
    body: JSON.stringify({ currentPassword, newPassword }),
  });

// Admin only
export const getResetRequests = () =>
  apiRequest("/auth/reset-requests", { method: "GET" });

export const resetPassword = (userId, newPassword) =>
  apiRequest("/auth/reset-password", {
    method: "PUT",
    body: JSON.stringify({ userId, newPassword }),
  });
