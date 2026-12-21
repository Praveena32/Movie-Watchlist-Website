import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import App from '../App.jsx';
import { AppProvider } from '../context/AppContext.jsx';

export const movie = (over = {}) => ({
  id: 'm1', title: 'Inception', releaseYear: 2010, genre: 'Sci-Fi', duration: 148, director: 'Christopher Nolan',
  posterUrl: '', description: 'Dreams within dreams.', status: 'WATCHED', rating: 9, review: 'Loved it.',
  isFavorite: false, addedDate: '2026-01-01', watchedDate: '2026-01-05', ...over,
});

export const stats = (over = {}) => ({
  totalMovies: 3, watchedCount: 2, watchingCount: 0, plannedCount: 1, favoritesCount: 1, ratedCount: 2, averageRating: 8.5,
  totalWatchMinutes: 300, genreDistribution: [{ genre: 'Sci-Fi', count: 3 }], viewingActivity: [], ratingDistribution: [],
  topGenre: 'Sci-Fi', highestRated: null, availableGenres: ['Sci-Fi'], availableYears: [2010], ...over,
});

/** Install a fake fetch. `routes` maps "METHOD /path" (no query) to a body or a function(url, init). */
export function mockApi(routes) {
  const calls = [];
  globalThis.fetch = vi.fn(async (url, init = {}) => {
    const method = init.method ?? 'GET';
    calls.push({ method, url, body: init.body ? JSON.parse(init.body) : undefined });
    const key = `${method} ${url.split('?')[0]}`;
    const handler = routes[key];
    if (handler === undefined) return new Response(JSON.stringify({ error: { message: `No mock for ${key}` } }), { status: 500 });
    const out = typeof handler === 'function' ? handler(url, init) : handler;
    if (out instanceof Response) return out;
    return new Response(JSON.stringify(out), { status: method === 'POST' ? 201 : 200, headers: { 'Content-Type': 'application/json' } });
  });
  return calls;
}

export const errorResponse = (status, message, details) =>
  new Response(JSON.stringify({ error: { message, details } }), { status, headers: { 'Content-Type': 'application/json' } });

export function renderApp(route = '/') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AppProvider><App /></AppProvider>
    </MemoryRouter>,
  );
}
