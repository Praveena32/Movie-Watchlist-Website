import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test } from 'vitest';
import { validateForm } from '../components/MovieFormModal.jsx';
import { errorResponse, mockApi, movie, renderApp, stats } from './helpers.jsx';

describe('form validation', () => {
  const ok = { title: 'X', releaseYear: '', duration: '', posterUrl: '', rating: '' };
  test('requires a title', () => expect(validateForm({ ...ok, title: '  ' }).title).toBeTruthy());
  test('rejects bad year, duration and poster link', () => {
    expect(validateForm({ ...ok, releaseYear: '20' }).releaseYear).toBeTruthy();
    expect(validateForm({ ...ok, duration: '0' }).duration).toBeTruthy();
    expect(validateForm({ ...ok, posterUrl: 'ftp://x' }).posterUrl).toBeTruthy();
  });
  test('accepts a valid form', () => expect(validateForm({ ...ok, releaseYear: '2010', duration: '148', posterUrl: 'https://a.b/c.jpg' })).toEqual({}));
});

describe('dashboard', () => {
  test('shows summary numbers and recently added movies', async () => {
    mockApi({
      'GET /api/statistics': stats(),
      'GET /api/movies': [movie(), movie({ id: 'm2', title: 'Parasite', status: 'PLANNED', rating: null })],
    });
    renderApp('/');
    expect(await screen.findByText('Your movie collection')).toBeInTheDocument();
    expect(screen.getByText('Total movies').nextSibling).toHaveTextContent('3');
    expect(screen.getByText('Average rating').nextSibling).toHaveTextContent('8.5');
    expect(screen.getByRole('link', { name: /Parasite/ })).toBeInTheDocument();
  });

  test('shows an empty state with an add button when there are no movies', async () => {
    mockApi({ 'GET /api/statistics': stats({ totalMovies: 0 }), 'GET /api/movies': [] });
    renderApp('/');
    expect(await screen.findByText('Your collection is empty')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Add your first movie/ })).toBeInTheDocument();
  });

  test('shows a clear error and recovers on retry', async () => {
    let fail = true;
    mockApi({
      'GET /api/statistics': () => (fail ? errorResponse(500, 'Something went wrong on the server. Please try again.') : stats()),
      'GET /api/movies': [movie()],
    });
    renderApp('/');
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong on the server');
    fail = false;
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Your movie collection')).toBeInTheDocument();
  });

  test('explains when the backend cannot be reached', async () => {
    globalThis.fetch = () => Promise.reject(new TypeError('Failed to fetch'));
    renderApp('/');
    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server');
  });
});

describe('add movie', () => {
  test('blocks submit without a title, then posts a valid movie', async () => {
    const calls = mockApi({
      'GET /api/statistics': stats(),
      'GET /api/movies': [movie()],
      'POST /api/movies': (_u, init) => ({ id: 'new', ...JSON.parse(init.body) }),
    });
    const user = userEvent.setup();
    renderApp('/');
    await screen.findByText('Your movie collection');

    await user.click(screen.getByRole('button', { name: /Add movie/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Add movie' });
    await user.click(within(dialog).getByRole('button', { name: 'Add movie' }));
    expect(within(dialog).getByText('Enter a title.')).toBeInTheDocument();
    expect(calls.some((c) => c.method === 'POST')).toBe(false);

    await user.type(within(dialog).getByLabelText(/Title/), 'Heat');
    await user.type(within(dialog).getByLabelText('Release year'), '1995');
    await user.selectOptions(within(dialog).getByLabelText('Status'), 'WATCHED');
    await user.selectOptions(within(dialog).getByLabelText('Your rating'), '9');
    await user.click(within(dialog).getByRole('button', { name: 'Add movie' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    const post = calls.find((c) => c.method === 'POST');
    expect(post.body).toMatchObject({ title: 'Heat', releaseYear: 1995, status: 'WATCHED', rating: 9, isFavorite: false });
    expect(post.body.watchedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(await screen.findByText(/Added “Heat”/)).toBeInTheDocument();
  });

  test('shows server-side validation messages on the field', async () => {
    mockApi({
      'GET /api/statistics': stats(),
      'GET /api/movies': [movie()],
      'POST /api/movies': () => errorResponse(400, 'Poster URL must be a valid http or https link.', [{ field: 'posterUrl', message: 'Poster URL must be a valid http or https link.' }]),
    });
    const user = userEvent.setup();
    renderApp('/');
    await screen.findByText('Your movie collection');
    await user.click(screen.getByRole('button', { name: /Add movie/ }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/Title/), 'Heat');
    await user.click(within(dialog).getByRole('button', { name: 'Add movie' }));
    expect(await within(dialog).findByText('Poster URL must be a valid http or https link.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

describe('movies list', () => {
  test('search and filters are sent to the API', async () => {
    const calls = mockApi({ 'GET /api/statistics': stats(), 'GET /api/movies': [movie()] });
    const user = userEvent.setup();
    renderApp('/movies');
    await screen.findByText('1 movie');

    await user.type(screen.getByLabelText('Search by title'), 'incep');
    await user.selectOptions(screen.getByLabelText('Status'), 'WATCHED');
    await waitFor(() => {
      const last = calls.filter((c) => c.url.startsWith('/api/movies?')).at(-1).url;
      expect(last).toContain('search=incep');
      expect(last).toContain('status=WATCHED');
    });
  });

  test('shows a no-results state with a way to clear filters', async () => {
    mockApi({ 'GET /api/statistics': stats(), 'GET /api/movies': [] });
    renderApp('/movies?search=zzz');
    expect(await screen.findByText('No movies match these filters')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear filters' })).toBeInTheDocument();
  });

  test('favorites page requests only favorites', async () => {
    const calls = mockApi({ 'GET /api/statistics': stats(), 'GET /api/movies': [movie({ isFavorite: true })] });
    renderApp('/favorites');
    await screen.findByText('1 movie');
    expect(calls.find((c) => c.url.startsWith('/api/movies?')).url).toContain('favorite=true');
  });
});

describe('movie details', () => {
  test('shows rating, review and status', async () => {
    mockApi({ 'GET /api/movies/m1': movie() });
    renderApp('/movies/m1');
    expect(await screen.findByRole('heading', { name: 'Inception' })).toBeInTheDocument();
    expect(screen.getByText('Loved it.')).toBeInTheDocument();
    expect(screen.getByText('Directed by Christopher Nolan')).toBeInTheDocument();
  });

  test('a missing movie shows a clear message', async () => {
    mockApi({ 'GET /api/movies/nope': () => errorResponse(404, 'Movie not found. It may have been deleted.') });
    renderApp('/movies/nope');
    expect(await screen.findByText('Movie not found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to all movies' })).toBeInTheDocument();
  });

  test('delete asks for confirmation before calling the API', async () => {
    const calls = mockApi({
      'GET /api/movies/m1': movie(),
      'GET /api/movies': [],
      'GET /api/statistics': stats(),
      'DELETE /api/movies/m1': () => new Response(null, { status: 204 }),
    });
    const user = userEvent.setup();
    renderApp('/movies/m1');
    await user.click(await screen.findByRole('button', { name: /Delete/ }));
    expect(calls.some((c) => c.method === 'DELETE')).toBe(false);
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete movie' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'DELETE')).toBe(true));
    expect(await screen.findByRole('heading', { name: 'All movies' })).toBeInTheDocument();
  });
});
