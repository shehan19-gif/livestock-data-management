/**
 * Low-level API client — the single place all backend calls go through.
 *
 * Authentication on this API is **cookie-based**, not token-based: the login
 * endpoint sets `httpOnly` cookies (`accessToken`, 15 min / `refreshToken`,
 * 7 days) and the JSON body never contains a token. Every request therefore
 * has to be sent with `credentials: 'include'` so the browser attaches (and
 * stores) those cookies.
 *
 * Responses are expected to follow the backend convention:
 *   success → { success: true, ...data }
 *   failure → { success: false, message: '...' }  (with a non-2xx status)
 *
 * Usage (the pattern the rest of the app's API integration will follow):
 *   const { user } = await apiRequest('/auth/login', { method: 'POST', body });
 */

// Default is the same-origin `/api` path, which vite.config.js proxies to the
// deployed backend in development (see the note there about the API's CORS
// headers making direct cross-origin credentialed calls impossible). Override
// with VITE_API_BASE_URL when the frontend is served from the API's own origin
// or from a different host.
const BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

export async function apiRequest(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  let body;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  if (!res.ok || !body?.success) {
    const message = body?.message || `Request failed (${res.status})`;
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }

  return body;
}

export default apiRequest;
