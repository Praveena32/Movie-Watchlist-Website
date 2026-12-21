const monthKey = (iso) => iso.slice(0, 7);

function lastMonths(count, now) {
  const months = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    months.push(d.toISOString().slice(0, 7));
  }
  return months;
}

export function computeStatistics(movies, now = new Date()) {
  const watched = movies.filter((m) => m.status === 'WATCHED');
  const rated = movies.filter((m) => Number.isInteger(m.rating));

  const genreCounts = new Map();
  for (const m of movies) {
    const g = m.genre || 'Uncategorized';
    genreCounts.set(g, (genreCounts.get(g) ?? 0) + 1);
  }
  const genreDistribution = [...genreCounts]
    .map(([genre, count]) => ({ genre, count }))
    .sort((a, b) => b.count - a.count || a.genre.localeCompare(b.genre));

  const watchedGenres = new Map();
  for (const m of watched) {
    const g = m.genre || 'Uncategorized';
    watchedGenres.set(g, (watchedGenres.get(g) ?? 0) + 1);
  }
  const topGenre = [...watchedGenres].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? null;

  const activity = new Map(lastMonths(12, now).map((m) => [m, { month: m, count: 0, minutes: 0 }]));
  for (const m of watched) {
    const bucket = m.watchedDate && activity.get(monthKey(m.watchedDate));
    if (bucket) {
      bucket.count += 1;
      bucket.minutes += m.duration ?? 0;
    }
  }

  const ratingDistribution = Array.from({ length: 10 }, (_, i) => ({
    rating: i + 1,
    count: rated.filter((m) => m.rating === i + 1).length,
  }));

  const best = [...rated].sort((a, b) => b.rating - a.rating || a.title.localeCompare(b.title))[0];
  const average = rated.length ? rated.reduce((s, m) => s + m.rating, 0) / rated.length : null;

  return {
    totalMovies: movies.length,
    watchedCount: watched.length,
    watchingCount: movies.filter((m) => m.status === 'WATCHING').length,
    plannedCount: movies.filter((m) => m.status === 'PLANNED').length,
    favoritesCount: movies.filter((m) => m.isFavorite).length,
    ratedCount: rated.length,
    averageRating: average === null ? null : Math.round(average * 10) / 10,
    totalWatchMinutes: watched.reduce((s, m) => s + (m.duration ?? 0), 0),
    genreDistribution,
    viewingActivity: [...activity.values()],
    ratingDistribution,
    topGenre,
    highestRated: best ? { id: best.id, title: best.title, rating: best.rating } : null,
    availableGenres: genreDistribution.map((g) => g.genre).filter((g) => g !== 'Uncategorized').sort((a, b) => a.localeCompare(b)),
    availableYears: [...new Set(movies.map((m) => m.releaseYear).filter(Number.isInteger))].sort((a, b) => b - a),
  };
}
