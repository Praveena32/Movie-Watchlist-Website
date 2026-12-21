import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { createApp } from '../src/app.js';
import { JsonStore } from '../src/store.js';

let dir;
let file;
let server;
let base;

async function startServer() {
  const store = new JsonStore(file);
  await store.init();
  const s = createApp({ store }).listen(0);
  await new Promise((r) => s.once('listening', r));
  return { s, url: `http://127.0.0.1:${s.address().port}/api` };
}

const call = async (method, url, body, raw) => {
  const res = await fetch(base + url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
};
const create = async (movie) => (await call('POST', '/movies', movie)).body;

before(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'watchlist-'));
  file = path.join(dir, 'movies.json');
  ({ s: server, url: base } = await startServer());
});
after(async () => {
  server.close();
  await fs.rm(dir, { recursive: true, force: true });
});

describe('create, read, update, delete', () => {
  let id;

  test('POST creates a movie with defaults', async () => {
    const res = await call('POST', '/movies', { title: '  Heat  ', releaseYear: 1995, genre: 'Crime', duration: 170 });
    assert.equal(res.status, 201);
    assert.equal(res.body.title, 'Heat');
    assert.equal(res.body.status, 'PLANNED');
    assert.equal(res.body.isFavorite, false);
    assert.equal(res.body.rating, null);
    assert.equal(res.body.watchedDate, null);
    assert.match(res.body.addedDate, /^\d{4}-\d{2}-\d{2}$/);
    id = res.body.id;
  });

  test('GET /movies/:id returns the movie', async () => {
    const res = await call('GET', `/movies/${id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.title, 'Heat');
  });

  test('PUT updates status, rating and favourite; watchedDate is filled in', async () => {
    const res = await call('PUT', `/movies/${id}`, { status: 'WATCHED', rating: 9, isFavorite: true, review: 'Great.' });
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'WATCHED');
    assert.equal(res.body.rating, 9);
    assert.equal(res.body.isFavorite, true);
    assert.equal(res.body.title, 'Heat');
    assert.match(res.body.watchedDate, /^\d{4}-\d{2}-\d{2}$/);
  });

  test('moving a movie off WATCHED clears the watched date', async () => {
    const res = await call('PUT', `/movies/${id}`, { status: 'WATCHING' });
    assert.equal(res.body.watchedDate, null);
  });

  test('PUT cannot change id or addedDate', async () => {
    const before = (await call('GET', `/movies/${id}`)).body;
    const res = await call('PUT', `/movies/${id}`, { id: 'hacked', addedDate: '1999-01-01' });
    assert.equal(res.body.id, id);
    assert.equal(res.body.addedDate, before.addedDate);
  });

  test('DELETE removes the movie, then it is 404', async () => {
    assert.equal((await call('DELETE', `/movies/${id}`)).status, 204);
    assert.equal((await call('GET', `/movies/${id}`)).status, 404);
    assert.equal((await call('DELETE', `/movies/${id}`)).status, 404);
  });
});

describe('validation', () => {
  const bad = async (body, field) => {
    const res = await call('POST', '/movies', body);
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.ok(res.body.error.message);
    assert.ok(res.body.error.details.some((d) => d.field === field), `expected error on ${field}`);
  };

  test('rejects missing or blank title', async () => {
    await bad({}, 'title');
    await bad({ title: '   ' }, 'title');
    await bad({ title: 42 }, 'title');
  });

  test('rejects invalid ratings', async () => {
    for (const rating of [0, 11, -3, 7.5, 'abc']) await bad({ title: 'X', rating }, 'rating');
  });

  test('rejects invalid statuses', async () => {
    await bad({ title: 'X', status: 'DONE' }, 'status');
    await bad({ title: 'X', status: 'watched' }, 'status');
  });

  test('rejects bad year, duration, poster URL, favourite and date', async () => {
    await bad({ title: 'X', releaseYear: 1700 }, 'releaseYear');
    await bad({ title: 'X', duration: 0 }, 'duration');
    await bad({ title: 'X', posterUrl: 'javascript:alert(1)' }, 'posterUrl');
    await bad({ title: 'X', isFavorite: 'yes' }, 'isFavorite');
    await bad({ title: 'X', status: 'WATCHED', watchedDate: '2026-02-31' }, 'watchedDate');
    await bad({ title: 'X', status: 'WATCHED', watchedDate: '2999-01-01' }, 'watchedDate');
  });

  test('rejects an invalid update without changing the record', async () => {
    const movie = await create({ title: 'Keep me', rating: 6 });
    const res = await call('PUT', `/movies/${movie.id}`, { rating: 99 });
    assert.equal(res.status, 400);
    assert.equal((await call('GET', `/movies/${movie.id}`)).body.rating, 6);
  });

  test('rejects malformed JSON and non-object bodies', async () => {
    assert.equal((await call('POST', '/movies', undefined, '{ nope')).status, 400);
    assert.equal((await call('POST', '/movies', [1, 2])).status, 400);
  });

  test('unknown API routes return a JSON 404', async () => {
    const res = await call('GET', '/nothing-here');
    assert.equal(res.status, 404);
    assert.ok(res.body.error.message);
  });

  test('updating a missing movie returns 404', async () => {
    assert.equal((await call('PUT', '/movies/missing', { title: 'X' })).status, 404);
  });
});

describe('search, filters and sorting', () => {
  before(async () => {
    await create({ title: 'Alien', releaseYear: 1979, genre: 'Horror', status: 'WATCHED', rating: 9, isFavorite: true, duration: 117 });
    await create({ title: 'Aliens', releaseYear: 1986, genre: 'Action', status: 'WATCHED', rating: 8, duration: 137 });
    await create({ title: 'Paddington', releaseYear: 2014, genre: 'Family', status: 'PLANNED' });
    await create({ title: 'Zodiac', releaseYear: 2007, genre: 'Thriller', status: 'WATCHING' });
  });
  const titles = async (qs) => (await call('GET', `/movies?${qs}`)).body.map((m) => m.title);

  test('search by title is case-insensitive', async () => {
    const t = await titles('search=ALIEN');
    assert.deepEqual(t.sort(), ['Alien', 'Aliens']);
  });
  test('filters by genre, year, status, rating and favourite', async () => {
    assert.deepEqual(await titles('genre=horror'), ['Alien']);
    assert.deepEqual(await titles('year=2014'), ['Paddington']);
    assert.deepEqual(await titles('status=WATCHING'), ['Zodiac']);
    assert.deepEqual(await titles('minRating=9'), ['Alien']);
    assert.deepEqual(await titles('favorite=true'), ['Alien']);
  });
  test('combines filters', async () => {
    assert.deepEqual(await titles('search=alien&status=WATCHED&minRating=9'), ['Alien']);
    assert.deepEqual(await titles('search=alien&genre=Family'), []);
  });
  test('sorts and limits', async () => {
    const t = await titles('sort=releaseYear&order=asc&limit=2');
    assert.deepEqual(t, ['Alien', 'Aliens']);
    const byTitle = await titles('status=WATCHED&sort=title');
    assert.deepEqual(byTitle, ['Alien', 'Aliens']);
  });
  test('rejects invalid filter values', async () => {
    for (const qs of ['status=NOPE', 'year=abc', 'minRating=11', 'sort=colour', 'favorite=maybe', 'limit=0']) {
      assert.equal((await call('GET', `/movies?${qs}`)).status, 400, qs);
    }
  });
});

describe('statistics', () => {
  test('reflect stored records', async () => {
    const all = (await call('GET', '/movies')).body;
    const stats = (await call('GET', '/statistics')).body;
    const watched = all.filter((m) => m.status === 'WATCHED');
    const rated = all.filter((m) => m.rating);
    assert.equal(stats.totalMovies, all.length);
    assert.equal(stats.watchedCount, watched.length);
    assert.equal(stats.totalWatchMinutes, watched.reduce((s, m) => s + (m.duration ?? 0), 0));
    assert.equal(stats.averageRating, Math.round((rated.reduce((s, m) => s + m.rating, 0) / rated.length) * 10) / 10);
    assert.equal(stats.genreDistribution.reduce((s, g) => s + g.count, 0), all.length);
    assert.equal(stats.viewingActivity.length, 12);
    assert.equal(stats.ratingDistribution.length, 10);
    assert.ok(stats.availableGenres.includes('Horror'));
  });

  test('are empty-safe', async () => {
    const empty = path.join(dir, 'empty.json');
    const store = new JsonStore(empty);
    await store.init();
    const s = createApp({ store }).listen(0);
    await new Promise((r) => s.once('listening', r));
    const res = await fetch(`http://127.0.0.1:${s.address().port}/api/statistics`);
    const stats = await res.json();
    s.close();
    assert.equal(stats.totalMovies, 0);
    assert.equal(stats.averageRating, null);
    assert.equal(stats.highestRated, null);
  });
});

describe('persistence', () => {
  test('records survive a backend restart', async () => {
    const created = await create({ title: 'Persistent', genre: 'Drama' });
    server.close();
    ({ s: server, url: base } = await startServer());
    const res = await call('GET', `/movies/${created.id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.title, 'Persistent');
  });

  test('parallel writes are serialised and none are lost', async () => {
    const before = (await call('GET', '/movies')).body.length;
    await Promise.all(Array.from({ length: 25 }, (_, i) => create({ title: `Parallel ${i}` })));
    const after = (await call('GET', '/movies')).body;
    assert.equal(after.length, before + 25);
    JSON.parse(await fs.readFile(file, 'utf8')); // file is still valid JSON
    assert.deepEqual((await fs.readdir(dir)).filter((f) => f.endsWith('.tmp')), []);
  });
});
