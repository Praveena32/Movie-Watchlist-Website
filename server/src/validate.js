export const STATUSES = ['PLANNED', 'WATCHING', 'WATCHED'];

const EDITABLE = [
  'title', 'releaseYear', 'genre', 'duration', 'director', 'posterUrl',
  'description', 'status', 'rating', 'review', 'isFavorite', 'watchedDate',
];

const isEmpty = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

export const isoDate = (d = new Date()) => d.toISOString().slice(0, 10);

function isRealDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && isoDate(d) === value;
}

/**
 * Validate and normalise movie input.
 *
 * `existing` is the stored record when updating: the body is merged over it, so a
 * PUT may send only the fields that change (status, rating, favourite, ...).
 * Returns `{ errors, value }`; `value` is only meaningful when `errors` is empty.
 */
export function validateMovie(input, existing = null) {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    return { errors: [{ field: 'body', message: 'Request body must be a JSON object.' }] };
  }

  const errors = [];
  const fail = (field, message) => errors.push({ field, message });
  const defaults = {
    title: '', releaseYear: null, genre: '', duration: null, director: '', posterUrl: '',
    description: '', status: 'PLANNED', rating: null, review: '', isFavorite: false, watchedDate: null,
  };
  const merged = { ...defaults, ...(existing ?? {}) };
  for (const key of EDITABLE) if (key in input) merged[key] = input[key];

  const out = {};

  // title (required)
  if (typeof merged.title !== 'string' || merged.title.trim() === '') fail('title', 'Title is required.');
  else if (merged.title.trim().length > 200) fail('title', 'Title must be 200 characters or fewer.');
  else out.title = merged.title.trim();

  // optional text fields
  const text = (field, label, max) => {
    const v = merged[field];
    if (isEmpty(v)) { out[field] = ''; return; }
    if (typeof v !== 'string') return fail(field, `${label} must be text.`);
    if (v.trim().length > max) return fail(field, `${label} must be ${max} characters or fewer.`);
    out[field] = v.trim();
  };
  text('genre', 'Genre', 60);
  text('director', 'Director', 120);
  text('description', 'Description', 2000);
  text('review', 'Review', 5000);
  text('posterUrl', 'Poster URL', 2000);
  if (out.posterUrl) {
    try {
      const u = new URL(out.posterUrl);
      if (!['http:', 'https:'].includes(u.protocol)) throw new Error();
    } catch {
      fail('posterUrl', 'Poster URL must be a valid http or https link.');
    }
  }

  // optional whole numbers
  const whole = (field, label, min, max, message) => {
    const v = merged[field];
    if (isEmpty(v)) { out[field] = null; return; }
    const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN;
    if (!Number.isInteger(n) || n < min || n > max) return fail(field, message ?? `${label} must be a whole number from ${min} to ${max}.`);
    out[field] = n;
  };
  whole('releaseYear', 'Release year', 1888, new Date().getFullYear() + 10);
  whole('duration', 'Duration', 1, 1000, 'Duration must be a whole number of minutes from 1 to 1000.');
  whole('rating', 'Rating', 1, 10, 'Rating must be a whole number from 1 to 10.');

  // status
  if (!STATUSES.includes(merged.status)) fail('status', `Status must be one of ${STATUSES.join(', ')}.`);
  else out.status = merged.status;

  // favourite
  if (typeof merged.isFavorite !== 'boolean') fail('isFavorite', 'isFavorite must be true or false.');
  else out.isFavorite = merged.isFavorite;

  // watched date (only meaningful for WATCHED)
  const wd = merged.watchedDate;
  if (isEmpty(wd)) out.watchedDate = null;
  else if (typeof wd !== 'string' || !isRealDate(wd)) fail('watchedDate', 'Watched date must be a real date in YYYY-MM-DD format.');
  else {
    const tomorrow = isoDate(new Date(Date.now() + 86_400_000)); // tolerate time zones ahead of UTC
    if (wd > tomorrow) fail('watchedDate', 'Watched date cannot be in the future.');
    else out.watchedDate = wd;
  }

  if (errors.length === 0) {
    if (out.status === 'WATCHED') out.watchedDate ??= isoDate();
    else out.watchedDate = null;
  }
  return { errors, value: out };
}
