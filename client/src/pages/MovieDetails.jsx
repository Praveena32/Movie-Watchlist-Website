import { ArrowLeft, Check, Heart, Pencil, Play, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Poster from '../components/Poster.jsx';
import { ErrorState, RatingBadge, Spinner, StatusBadge } from '../components/ui.jsx';
import { useApp } from '../context/AppContext.jsx';
import { deleteMovie, getMovie, updateMovie } from '../lib/api.js';
import { formatDate, formatDuration } from '../lib/format.js';
import { useFetch } from '../lib/useFetch.js';

export default function MovieDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { openEditMovie, notifyChanged, toast } = useApp();
  const { data: movie, error, loading, retry } = useFetch(() => getMovie(id), [id]);
  const [confirming, setConfirming] = useState(false);

  if (loading && !movie) return <Spinner />;
  if (error?.status === 404) {
    return (
      <div className="mx-auto my-10 max-w-md rounded-lg border border-line bg-panel p-6 text-center">
        <h1 className="text-lg font-semibold">Movie not found</h1>
        <p className="mt-1 text-sm text-muted">{error.message}</p>
        <Link to="/movies" className="btn-primary mt-4">Back to all movies</Link>
      </div>
    );
  }
  if (error) return <ErrorState error={error} onRetry={retry} title="Couldn't load this movie" />;

  async function patch(data, message) {
    try {
      await updateMovie(movie.id, data);
      toast(message);
      notifyChanged();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function remove() {
    try {
      await deleteMovie(movie.id);
      toast(`Deleted “${movie.title}”.`);
      navigate('/movies');
      notifyChanged();
    } catch (err) {
      setConfirming(false);
      toast(err.message, 'error');
    }
  }

  const facts = [
    movie.releaseYear, movie.genre, movie.duration ? formatDuration(movie.duration) : null,
  ].filter(Boolean);

  return (
    <>
      <Link to="/movies" className="mb-6 inline-flex items-center gap-2 rounded-md text-sm text-muted hover:text-fg">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />All movies
      </Link>

      <div className="grid gap-8 md:grid-cols-[260px_1fr]">
        <div className="mx-auto w-full max-w-[260px] md:mx-0"><Poster movie={movie} /></div>

        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{movie.title}</h1>
          {facts.length > 0 && <p className="mt-2 text-muted">{facts.join(', ')}</p>}
          {movie.director && <p className="mt-1 text-sm text-muted">Directed by {movie.director}</p>}

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            <StatusBadge status={movie.status} />
            {movie.watchedDate && <span className="text-sm text-muted">Watched on {formatDate(movie.watchedDate)}</span>}
            <span className="text-sm text-muted">Added {formatDate(movie.addedDate)}</span>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {movie.status === 'PLANNED' && (
              <button type="button" className="btn-quiet" onClick={() => patch({ status: 'WATCHING' }, 'Marked as watching.')}><Play className="h-4 w-4" aria-hidden="true" />Start watching</button>
            )}
            {movie.status !== 'WATCHED' && (
              <button type="button" className="btn-primary" onClick={() => openEditMovie(movie, { status: 'WATCHED' })}><Check className="h-4 w-4" aria-hidden="true" />Mark as watched</button>
            )}
            <button
              type="button"
              className="btn-quiet"
              aria-pressed={movie.isFavorite}
              onClick={() => patch({ isFavorite: !movie.isFavorite }, movie.isFavorite ? 'Removed from favorites.' : 'Added to favorites.')}
            >
              <Heart className={`h-4 w-4 ${movie.isFavorite ? 'fill-brand text-brand' : ''}`} aria-hidden="true" />
              {movie.isFavorite ? 'In favorites' : 'Add to favorites'}
            </button>
            <button type="button" className="btn-quiet" onClick={() => openEditMovie(movie)}><Pencil className="h-4 w-4" aria-hidden="true" />Edit</button>
            <button type="button" className="btn-danger" onClick={() => setConfirming(true)}><Trash2 className="h-4 w-4" aria-hidden="true" />Delete</button>
          </div>

          {movie.description && (
            <section className="mt-8" aria-labelledby="about-h">
              <h2 id="about-h" className="text-lg font-semibold">About</h2>
              <p className="mt-2 max-w-prose whitespace-pre-line leading-relaxed text-fg/90">{movie.description}</p>
            </section>
          )}

          <section className="mt-8 rounded-lg border border-line bg-panel p-5" aria-labelledby="review-h">
            <h2 id="review-h" className="text-lg font-semibold">Your rating and review</h2>
            {movie.rating || movie.review ? (
              <div className="mt-3 space-y-3">
                <RatingBadge rating={movie.rating} large />
                {movie.review ? <p className="max-w-prose whitespace-pre-line leading-relaxed">{movie.review}</p> : <p className="text-sm text-muted">No written review.</p>}
                <button type="button" className="btn-quiet" onClick={() => openEditMovie(movie)}>Edit review</button>
              </div>
            ) : (
              <div className="mt-2">
                <p className="text-sm text-muted">{movie.status === 'WATCHED' ? 'You haven\'t rated this movie yet.' : 'Rate and review it once you\'ve watched it.'}</p>
                <button type="button" className="btn-quiet mt-3" onClick={() => openEditMovie(movie)}>Add rating and review</button>
              </div>
            )}
          </section>
        </div>
      </div>

      {confirming && (
        <ConfirmDialog
          title="Delete this movie?"
          message={`“${movie.title}” and its rating and review will be permanently removed.`}
          confirmLabel="Delete movie"
          onConfirm={remove}
          onCancel={() => setConfirming(false)}
        />
      )}
    </>
  );
}
