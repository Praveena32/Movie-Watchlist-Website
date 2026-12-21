import { Clapperboard, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MovieGrid } from '../components/MovieCard.jsx';
import { EmptyState, ErrorState, PageHeader, Spinner } from '../components/ui.jsx';
import { useApp } from '../context/AppContext.jsx';
import { getMovies, getStatistics } from '../lib/api.js';
import { useFetch } from '../lib/useFetch.js';

function Summary({ label, value, hint }) {
  return (
    <div className="px-5 py-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-3xl font-semibold tabular-nums">{value}</dd>
      {hint && <dd className="mt-0.5 text-xs text-muted">{hint}</dd>}
    </div>
  );
}

export default function Dashboard() {
  const { openAddMovie } = useApp();
  const stats = useFetch(getStatistics);
  const recent = useFetch(() => getMovies({ sort: 'addedDate', order: 'desc', limit: 6 }));

  if ((stats.loading && !stats.data) || (recent.loading && !recent.data)) return <Spinner />;
  const error = stats.error ?? recent.error;
  if (error) return <ErrorState error={error} onRetry={() => { stats.retry(); recent.retry(); }} title="Couldn't load your dashboard" />;

  const s = stats.data;
  if (s.totalMovies === 0) {
    return (
      <EmptyState
        icon={Clapperboard}
        title="Your collection is empty"
        action={<button type="button" className="btn-primary" onClick={openAddMovie}><Plus className="h-4 w-4" aria-hidden="true" />Add your first movie</button>}
      >
        Add movies you've seen or want to see, then rate and review them.
      </EmptyState>
    );
  }

  return (
    <>
      <PageHeader title="Your movie collection" />

      <dl className="grid grid-cols-2 divide-x divide-y divide-line overflow-hidden rounded-lg border border-line bg-panel lg:grid-cols-4 lg:divide-y-0">
        <Summary label="Total movies" value={s.totalMovies} />
        <Summary label="Watched" value={s.watchedCount} hint={`${s.favoritesCount} favorite${s.favoritesCount === 1 ? '' : 's'}`} />
        <Summary label="Watchlist" value={s.plannedCount + s.watchingCount} hint={s.watchingCount ? `${s.watchingCount} watching now` : 'Nothing in progress'} />
        <Summary label="Average rating" value={s.averageRating ?? '–'} hint={s.ratedCount ? `from ${s.ratedCount} rating${s.ratedCount === 1 ? '' : 's'}` : 'No ratings yet'} />
      </dl>

      <section className="mt-10" aria-labelledby="recent-heading">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 id="recent-heading" className="text-xl font-semibold">Recently added</h2>
          <Link to="/movies" className="text-sm text-muted underline underline-offset-4 hover:text-fg">View all movies</Link>
        </div>
        <MovieGrid movies={recent.data} />
      </section>
    </>
  );
}
