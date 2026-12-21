import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { updateMovie } from '../lib/api.js';
import Poster from './Poster.jsx';
import { RatingBadge, StatusBadge } from './ui.jsx';

export default function MovieCard({ movie, children }) {
  const { notifyChanged, toast } = useApp();

  async function toggleFavorite() {
    try {
      await updateMovie(movie.id, { isFavorite: !movie.isFavorite });
      notifyChanged();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  return (
    <article className="group relative flex flex-col">
      {/* The poster link is a mouse/touch shortcut; the title link below is the single keyboard and screen-reader target. */}
      <Link to={`/movies/${movie.id}`} className="block rounded-lg" tabIndex={-1} aria-hidden="true">
        <Poster movie={movie} className="transition-transform duration-200 group-hover:-translate-y-0.5" />
      </Link>

      <button
        type="button"
        onClick={toggleFavorite}
        aria-pressed={movie.isFavorite}
        aria-label={movie.isFavorite ? `Remove ${movie.title} from favorites` : `Add ${movie.title} to favorites`}
        className="absolute right-2 top-2 rounded-full bg-canvas/80 p-2 backdrop-blur hover:bg-canvas"
      >
        <Heart className={`h-4 w-4 ${movie.isFavorite ? 'fill-brand text-brand' : 'text-fg'}`} aria-hidden="true" />
      </button>

      <div className="mt-2 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold">
            <Link to={`/movies/${movie.id}`} className="hover:underline">{movie.title}</Link>
          </h3>
          <p className="truncate text-xs text-muted">{[movie.releaseYear, movie.genre].filter(Boolean).join(', ') || 'No details yet'}</p>
        </div>
        <RatingBadge rating={movie.rating} />
      </div>
      <div className="mt-1.5"><StatusBadge status={movie.status} /></div>
      {children && <div className="mt-3">{children}</div>}
    </article>
  );
}

export function MovieGrid({ movies, renderActions }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {movies.map((m) => (
        <li key={m.id}><MovieCard movie={m}>{renderActions?.(m)}</MovieCard></li>
      ))}
    </ul>
  );
}
