import { Film, Search, SearchX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MovieGrid } from '../components/MovieCard.jsx';
import { EmptyState, ErrorState, PageHeader, Spinner } from '../components/ui.jsx';
import { useApp } from '../context/AppContext.jsx';
import { getMovies, getStatistics } from '../lib/api.js';
import { STATUS_LABELS, plural } from '../lib/format.js';
import { useFetch } from '../lib/useFetch.js';

const SORTS = [
  ['addedDate:desc', 'Recently added'],
  ['title:asc', 'Title A to Z'],
  ['rating:desc', 'Highest rated'],
  ['releaseYear:desc', 'Newest release'],
  ['watchedDate:desc', 'Recently watched'],
];

export default function MoviesPage({
  title, description, preset = {}, defaultSort = 'addedDate:desc',
  emptyTitle = 'No movies yet', emptyText = 'Add a movie to start your collection.',
}) {
  const { openAddMovie } = useApp();
  const [params, setParams] = useSearchParams();
  const get = (k) => params.get(k) ?? '';
  const [searchText, setSearchText] = useState(get('search'));

  // The debounced search fires later than the render that scheduled it, so read the
  // latest params from a ref. Otherwise it would overwrite a filter changed in the meantime.
  const live = useRef({ params, setParams });
  live.current = { params, setParams };
  const update = (key, value) => {
    const next = new URLSearchParams(live.current.params);
    if (value) next.set(key, value); else next.delete(key);
    live.current.setParams(next, { replace: true });
  };

  // Debounce the search box, and keep it in sync when filters are cleared.
  useEffect(() => {
    const t = setTimeout(() => { if (searchText !== get('search')) update('search', searchText.trim()); }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText]);
  const searchParam = params.get('search') ?? '';
  useEffect(() => { setSearchText(searchParam); }, [searchParam]);

  const sortValue = get('sort') || defaultSort;
  const [sort, order] = sortValue.split(':');
  const query = {
    ...preset,
    search: get('search'),
    genre: get('genre'),
    year: get('year'),
    status: preset.status ?? get('status'),
    minRating: get('minRating'),
    favorite: preset.favorite ?? (get('favorite') === 'true' ? 'true' : ''),
    sort,
    order,
  };

  const options = useFetch(getStatistics);
  const movies = useFetch(() => getMovies(query), [JSON.stringify(query)]);

  const filtersActive = ['search', 'genre', 'year', 'status', 'minRating', 'favorite'].some((k) => get(k));
  const clearFilters = () => { setSearchText(''); setParams(new URLSearchParams(), { replace: true }); };

  const select = (id, label, key, items) => (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-muted">{label}</label>
      <select id={id} className="field" value={get(key)} onChange={(e) => update(key, e.target.value)}>
        {items}
      </select>
    </div>
  );

  return (
    <>
      <PageHeader title={title} description={description} />

      <form role="search" aria-label={`Filter ${title.toLowerCase()}`} onSubmit={(e) => e.preventDefault()} className="mb-6 rounded-lg border border-line bg-panel p-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
          <div className="col-span-2 md:col-span-6">
            <label htmlFor="search" className="mb-1 block text-xs font-medium text-muted">Search by title</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input id="search" type="search" className="field pl-9" placeholder="Start typing a movie title" value={searchText} onChange={(e) => setSearchText(e.target.value)} />
            </div>
          </div>
          {select('genre', 'Genre', 'genre', <><option value="">Any genre</option>{options.data?.availableGenres.map((g) => <option key={g}>{g}</option>)}</>)}
          {select('year', 'Release year', 'year', <><option value="">Any year</option>{options.data?.availableYears.map((y) => <option key={y}>{y}</option>)}</>)}
          {!preset.status && select('status', 'Status', 'status', <><option value="">Any status</option>{Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</>)}
          {select('minRating', 'Rating', 'minRating', <><option value="">Any rating</option>{[9, 8, 7, 6, 5].map((n) => <option key={n} value={n}>{n} or higher</option>)}</>)}
          {select('sort', 'Sort by', 'sort', SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>))}
          {!preset.favorite && (
            <div className="flex items-end pb-2">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                <input type="checkbox" className="h-4 w-4 accent-[#E50914]" checked={get('favorite') === 'true'} onChange={(e) => update('favorite', e.target.checked ? 'true' : '')} />
                Favorites only
              </label>
            </div>
          )}
        </div>
      </form>

      {movies.loading && !movies.data ? <Spinner /> : movies.error ? (
        <ErrorState error={movies.error} onRetry={movies.retry} title="Couldn't load movies" />
      ) : movies.data.length === 0 ? (
        filtersActive ? (
          <EmptyState icon={SearchX} title="No movies match these filters" action={<button type="button" className="btn-quiet" onClick={clearFilters}>Clear filters</button>}>
            Try a different title or loosen a filter.
          </EmptyState>
        ) : (
          <EmptyState icon={Film} title={emptyTitle} action={<button type="button" className="btn-primary" onClick={openAddMovie}>Add movie</button>}>
            {emptyText}
          </EmptyState>
        )
      ) : (
        <>
          <p className="mb-4 text-sm text-muted" aria-live="polite">{plural(movies.data.length, 'movie')}</p>
          <MovieGrid movies={movies.data} />
        </>
      )}
    </>
  );
}
