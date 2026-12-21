import { useState } from 'react';

function hueFor(text) {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
}

/** Poster image, or a generated title card when there is no (working) poster URL. */
export default function Poster({ movie, className = '' }) {
  const [failed, setFailed] = useState(false);
  const hue = hueFor(movie.title);

  return (
    <div className={`relative aspect-[2/3] w-full overflow-hidden rounded-lg bg-surface ${className}`}>
      {movie.posterUrl && !failed ? (
        <img
          src={movie.posterUrl}
          alt={`Poster for ${movie.title}`}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div
          className="flex h-full w-full flex-col justify-end p-3"
          style={{ background: `linear-gradient(165deg, hsl(${hue} 34% 28%), hsl(${(hue + 30) % 360} 42% 10%))` }}
        >
          <span className="line-clamp-4 break-words text-lg font-extrabold leading-tight tracking-tight text-fg [text-wrap:balance] sm:text-xl">
            {movie.title}
          </span>
          {movie.releaseYear && <span className="mt-1 text-xs text-fg/70">{movie.releaseYear}</span>}
        </div>
      )}
    </div>
  );
}
