const BASE = import.meta.env.VITE_API_URL ?? '/api';

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details ?? [];
  }
}

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(BASE + path, { headers: { 'Content-Type': 'application/json' }, ...options });
  } catch {
    throw new ApiError('Cannot reach the server. Check that the backend is running, then try again.', 0);
  }
  if (res.status === 204) return null;
  let body = null;
  try {
    body = await res.json();
  } catch {
    /* non-JSON response */
  }
  if (!res.ok) throw new ApiError(body?.error?.message ?? `The server returned an error (${res.status}).`, res.status, body?.error?.details);
  return body;
}

const toQuery = (params = {}) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== false) qs.set(k, String(v));
  });
  const s = qs.toString();
  return s ? `?${s}` : '';
};

export const getMovies = (params) => request(`/movies${toQuery(params)}`);
export const getMovie = (id) => request(`/movies/${encodeURIComponent(id)}`);
export const createMovie = (data) => request('/movies', { method: 'POST', body: JSON.stringify(data) });
export const updateMovie = (id, data) => request(`/movies/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteMovie = (id) => request(`/movies/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const getStatistics = () => request('/statistics');
