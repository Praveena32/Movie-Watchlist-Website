# Movie Watchlist & Review Management

A personal, single-user web app for organising movies, tracking what you've watched, and recording ratings and reviews.

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, React Router, Recharts, Lucide React |
| Backend | Node.js, Express |
| Storage | Local JSON file (`server/data/movies.json`), written atomically |
| Tests | `node:test` (API), Vitest + Testing Library (UI) |

No database, authentication or external movie API is used. Movie details are entered manually.

## Quick start

Requires Node.js 18 or newer.

```bash
npm run install:all     # installs root, server and client dependencies
npm run dev             # API on :4000, web app on http://localhost:5173
```

The first start creates `server/data/movies.json` from `movies.seed.json` (12 sample movies). Delete that file to reset, or replace the seed with `[]` for an empty start.

### Single-process production run

```bash
npm run build           # builds client/dist
npm start               # http://localhost:4000 serves the API and the built app
```

### Tests

```bash
npm test                # server (23 tests) then client (15 tests)
```

## Screenshots

### Dashboard

![Movie watchlist dashboard](screenshots/dashboard.png)

### Movie library

![Movie library](screenshots/movies.png)

### Statistics

![Movie viewing statistics](screenshots/statistics.png)

### Configuration

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `4000` | API port |
| `DATA_FILE` | `server/data/movies.json` | Where records are stored |
| `VITE_API_URL` | `/api` | Client API base (set only if the API is on another origin) |

## Features

- **Movies**: add, view, edit and delete. Poster is optional; a generated title card is shown without one.
- **Watchlist**: Planned and Watching sections, with "Start watching" and "Mark watched" actions.
- **Ratings and reviews**: whole-number rating 1 to 10 plus a written review.
- **Favorites** and **Watched** views, each with the same search and filters.
- **Watch history**: marking a movie watched records the date (editable).
- **Search and filters**: title search, genre, year, status, minimum rating, favorites only and sorting. Filters live in the URL, so views survive refresh.
- **Dashboard**: collection size, watched count, watchlist size, average rating, recently added.
- **Statistics**: genre distribution, ratings given, viewing activity for the last 12 months, total watch time.
- Responsive layout (bottom navigation on phones), keyboard accessible, loading, empty and error states.

## REST API

Base path `/api`. Errors are always `{ "error": { "message": "...", "details": [{ "field", "message" }] } }`.

| Method and route | Purpose | Notes |
|---|---|---|
| `GET /movies` | List movies | Query: `search`, `genre`, `year`, `status`, `minRating`, `favorite`, `sort`, `order`, `limit` |
| `GET /movies/:id` | One movie | `404` if missing |
| `POST /movies` | Create | `201`; only `title` is required |
| `PUT /movies/:id` | Update | Send only the fields that change; `id` and `addedDate` are immutable |
| `DELETE /movies/:id` | Delete | `204`; `404` if missing |
| `GET /statistics` | Calculated statistics | Totals, averages, genre and rating distributions, 12-month activity |

### Movie record

```json
{
  "id": "uuid",
  "title": "Inception",
  "releaseYear": 2010,
  "genre": "Sci-Fi",
  "duration": 148,
  "director": "Christopher Nolan",
  "posterUrl": "https://...",
  "description": "",
  "status": "PLANNED | WATCHING | WATCHED",
  "rating": 9,
  "review": "",
  "isFavorite": false,
  "addedDate": "2026-01-04",
  "watchedDate": "2026-01-09"
}
```

### Validation rules

- `title` is required (max 200 characters).
- `rating` is null or a whole number 1 to 10.
- `status` must be `PLANNED`, `WATCHING` or `WATCHED`.
- `releaseYear` 1888 to current year + 10; `duration` 1 to 1000 minutes; `posterUrl` must be http(s).
- `watchedDate` applies only to `WATCHED` movies. It defaults to today when a movie becomes watched, is cleared when the status changes away from watched, and cannot be in the future.

## Design notes

- **Safe persistence**: every read and write goes through one promise queue, and each write goes to a temp file, is flushed with `fsync`, then renamed over the real file. A crash cannot leave a half-written file. A test fires 25 parallel creates and checks none are lost.
- **Partial updates**: `PUT` merges the body over the stored record and validates the result, so quick actions (toggle favorite, start watching) send one field.
- **One place for filtering**: the server does all search, filtering and sorting. Genre and year dropdowns are filled from `/api/statistics`.
- **Colour tokens** follow the proposal: primary `#E50914`, background `#101827`, surface `#243044`, text `#F9FAFB`, rating `#FACC15`.

## Project structure

```
server/
  src/        app.js (routes) · store.js (JSON file) · validate.js · filters.js · stats.js
  data/       movies.seed.json (movies.json is created on first run)
  tests/      api.test.js
client/
  src/
    pages/        Dashboard, MoviesPage (All / Watched / Favorites), Watchlist, MovieDetails, Statistics
    components/   Layout, MovieCard, MovieFormModal, Modal, ConfirmDialog, Poster, ui
    lib/          api.js, format.js, useFetch.js
    test/         app.test.jsx
```
