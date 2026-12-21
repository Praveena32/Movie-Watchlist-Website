import { Bookmark, Check, Play } from 'lucide-react';
import { MovieGrid } from '../components/MovieCard.jsx';
import { EmptyState, ErrorState, PageHeader, Spinner } from '../components/ui.jsx';
import { useApp } from '../context/AppContext.jsx';
import { getMovies, updateMovie } from '../lib/api.js';
import { useFetch } from '../lib/useFetch.js';

export default function Watchlist() {
  const { openAddMovie, openEditMovie, notifyChanged, toast } = useApp();
  const watching = useFetch(() => getMovies({ status: 'WATCHING', sort: 'addedDate' }));
  const planned = useFetch(() => getMovies({ status: 'PLANNED', sort: 'addedDate' }));

  async function startWatching(movie) {
    try {
      await updateMovie(movie.id, { status: 'WATCHING' });
      toast(`Started “${movie.title}”.`);
      notifyChanged();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  if ((watching.loading && !watching.data) || (planned.loading && !planned.data)) return <Spinner />;
  const error = watching.error ?? planned.error;
  if (error) return <ErrorState error={error} onRetry={() => { watching.retry(); planned.retry(); }} title="Couldn't load your watchlist" />;

  const markWatched = (m) => (
    <button type="button" className="btn-quiet w-full" onClick={() => openEditMovie(m, { status: 'WATCHED' })}>
      <Check className="h-4 w-4" aria-hidden="true" />Mark watched
    </button>
  );
  const start = (m) => (
    <div className="flex flex-col gap-2">
      <button type="button" className="btn-quiet w-full" onClick={() => startWatching(m)}><Play className="h-4 w-4" aria-hidden="true" />Start watching</button>
    </div>
  );

  const nothing = watching.data.length === 0 && planned.data.length === 0;

  return (
    <>
      <PageHeader title="Watchlist" description="Movies you're watching now and the ones you plan to see." />
      {nothing ? (
        <EmptyState icon={Bookmark} title="Your watchlist is empty" action={<button type="button" className="btn-primary" onClick={openAddMovie}>Add movie</button>}>
          Add a movie and leave its status as Planned to queue it up.
        </EmptyState>
      ) : (
        <div className="space-y-10">
          <section aria-labelledby="watching-h">
            <h2 id="watching-h" className="mb-4 text-xl font-semibold">Watching now</h2>
            {watching.data.length ? <MovieGrid movies={watching.data} renderActions={markWatched} /> : <p className="text-sm text-muted">Nothing in progress. Start one from your planned list.</p>}
          </section>
          <section aria-labelledby="planned-h">
            <h2 id="planned-h" className="mb-4 text-xl font-semibold">Planned</h2>
            {planned.data.length ? (
              <MovieGrid
                movies={planned.data}
                renderActions={(m) => <div className="flex flex-col gap-2">{start(m)}</div>}
              />
            ) : <p className="text-sm text-muted">No planned movies.</p>}
          </section>
        </div>
      )}
    </>
  );
}
