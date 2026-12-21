import { HttpError } from './errors.js';
import { STATUSES } from './validate.js';

const SORT_FIELDS = ['addedDate', 'title', 'rating', 'releaseYear', 'watchedDate', 'duration'];

const first = (v) => (Array.isArray(v) ? v[0] : v);

/** Filter, sort and limit movies from query-string parameters. */
export function queryMovies(movies, query) {
  const search = first(query.search)?.trim().toLowerCase();
  const genre = first(query.genre)?.trim().toLowerCase();
  const status = first(query.status)?.trim().toUpperCase();
  const year = first(query.year);
  const minRating = first(query.minRating);
  const favorite = first(query.favorite);
  const sort = first(query.sort) ?? 'addedDate';
  const order = (first(query.order) ?? (sort === 'title' ? 'asc' : 'desc')).toLowerCase();
  const limit = first(query.limit);

  if (status && !STATUSES.includes(status)) throw new HttpError(400, `Status filter must be one of ${STATUSES.join(', ')}.`);
  if (year !== undefined && year !== '' && !/^\d{4}$/.test(year)) throw new HttpError(400, 'Year filter must be a four-digit year.');
  if (minRating !== undefined && minRating !== '' && !/^([1-9]|10)$/.test(minRating)) throw new HttpError(400, 'Minimum rating must be a whole number from 1 to 10.');
  if (favorite !== undefined && favorite !== '' && !['true', 'false'].includes(favorite)) throw new HttpError(400, 'Favorite filter must be true or false.');
  if (!SORT_FIELDS.includes(sort)) throw new HttpError(400, `Sort must be one of ${SORT_FIELDS.join(', ')}.`);
  if (!['asc', 'desc'].includes(order)) throw new HttpError(400, 'Order must be asc or desc.');
  if (limit !== undefined && limit !== '' && !/^[1-9]\d{0,3}$/.test(limit)) throw new HttpError(400, 'Limit must be a positive whole number.');

  let result = movies.filter((m) => {
    if (search && !m.title.toLowerCase().includes(search)) return false;
    if (genre && (m.genre || '').toLowerCase() !== genre) return false;
    if (status && m.status !== status) return false;
    if (year && m.releaseYear !== Number(year)) return false;
    if (minRating && !(m.rating >= Number(minRating))) return false;
    if (favorite === 'true' && !m.isFavorite) return false;
    if (favorite === 'false' && m.isFavorite) return false;
    return true;
  });

  const dir = order === 'asc' ? 1 : -1;
  result = result.sort((a, b) => {
    const x = a[sort];
    const y = b[sort];
    const xMissing = x === null || x === undefined || x === '';
    const yMissing = y === null || y === undefined || y === '';
    if (xMissing && yMissing) return a.title.localeCompare(b.title);
    if (xMissing) return 1; // missing values always last
    if (yMissing) return -1;
    const cmp = typeof x === 'string' ? x.localeCompare(y) : x - y;
    return cmp * dir || a.title.localeCompare(b.title);
  });

  return limit ? result.slice(0, Number(limit)) : result;
}
