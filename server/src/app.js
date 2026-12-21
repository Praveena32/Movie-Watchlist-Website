import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import { HttpError } from './errors.js';
import { queryMovies } from './filters.js';
import { computeStatistics } from './stats.js';
import { isoDate, validateMovie } from './validate.js';

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export function createApp({ store, clientDist = null }) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '100kb' }));

  const api = express.Router();

  api.get('/health', (_req, res) => res.json({ status: 'ok' }));

  api.get('/movies', wrap(async (req, res) => {
    res.json(queryMovies(await store.all(), req.query));
  }));

  api.get('/movies/:id', wrap(async (req, res) => {
    const movie = (await store.all()).find((m) => m.id === req.params.id);
    if (!movie) throw new HttpError(404, 'Movie not found. It may have been deleted.');
    res.json(movie);
  }));

  api.post('/movies', wrap(async (req, res) => {
    const { errors, value } = validateMovie(req.body);
    if (errors.length) throw new HttpError(400, errors[0].message, errors);
    const movie = await store.transaction((movies) => {
      const record = { id: crypto.randomUUID(), ...value, addedDate: isoDate() };
      movies.push(record);
      return { result: record, changed: true };
    });
    res.status(201).location(`/api/movies/${movie.id}`).json(movie);
  }));

  api.put('/movies/:id', wrap(async (req, res) => {
    const movie = await store.transaction((movies) => {
      const index = movies.findIndex((m) => m.id === req.params.id);
      if (index === -1) throw new HttpError(404, 'Movie not found. It may have been deleted.');
      const { errors, value } = validateMovie(req.body, movies[index]);
      if (errors.length) throw new HttpError(400, errors[0].message, errors);
      const updated = { id: movies[index].id, ...value, addedDate: movies[index].addedDate };
      movies[index] = updated;
      return { result: updated, changed: true };
    });
    res.json(movie);
  }));

  api.delete('/movies/:id', wrap(async (req, res) => {
    await store.transaction((movies) => {
      const index = movies.findIndex((m) => m.id === req.params.id);
      if (index === -1) throw new HttpError(404, 'Movie not found. It may have been deleted already.');
      movies.splice(index, 1);
      return { result: null, changed: true };
    });
    res.status(204).end();
  }));

  api.get('/statistics', wrap(async (_req, res) => {
    res.json(computeStatistics(await store.all()));
  }));

  api.use((_req, _res, next) => next(new HttpError(404, 'API route not found.')));
  app.use('/api', api);

  // Serve the built React app when available (production: one process, one port).
  if (clientDist && fs.existsSync(path.join(clientDist, 'index.html'))) {
    app.use(express.static(clientDist));
    app.get(/^(?!\/api\/).*/, (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
  }

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: { message: 'Request body contains invalid JSON.' } });
    }
    if (err.type === 'entity.too.large') {
      return res.status(413).json({ error: { message: 'Request body is too large.' } });
    }
    if (err instanceof HttpError) {
      return res.status(err.status).json({ error: { message: err.message, details: err.details } });
    }
    console.error(err);
    res.status(500).json({ error: { message: 'Something went wrong on the server. Please try again.' } });
  });

  return app;
}
