/**
 * Shared API helper for calling the Express backend.
 */
const API_BASE = '/api';

export function getAuthToken() {
  return localStorage.getItem('gp_token');
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem('gp_token', token);
  } else {
    localStorage.removeItem('gp_token');
  }
}

export function getAuthUser() {
  const raw = localStorage.getItem('gp_user');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setAuthUser(user) {
  if (user) {
    localStorage.setItem('gp_user', JSON.stringify(user));
  } else {
    localStorage.removeItem('gp_user');
  }
}

export function logout() {
  localStorage.removeItem('gp_token');
  localStorage.removeItem('gp_user');
}

export async function apiFetch(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = getAuthToken();

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  // Only set JSON content-type when body is not FormData
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message = (data && data.error) || `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}
