import { BarChart3, Plus } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { EmptyState, ErrorState, PageHeader, Spinner } from '../components/ui.jsx';
import { useApp } from '../context/AppContext.jsx';
import { getStatistics } from '../lib/api.js';
import { formatDuration, formatMonth, plural } from '../lib/format.js';
import { useFetch } from '../lib/useFetch.js';

const COLORS = ['#E50914', '#FACC15', '#38BDF8', '#34D399', '#A78BFA', '#FB923C', '#F472B6', '#94A3B8'];
const tooltipStyle = { background: '#182234', border: '1px solid #35445E', borderRadius: 8, color: '#F9FAFB', fontSize: 13 };
const axis = { stroke: '#A9B3C4', fontSize: 12, tickLine: false };

function Figure({ title, summary, children }) {
  return (
    <figure className="rounded-lg border border-line bg-panel p-5">
      <figcaption className="mb-4 text-lg font-semibold">{title}</figcaption>
      <div role="img" aria-label={summary}>{children}</div>
    </figure>
  );
}

export default function Statistics() {
  const { openAddMovie } = useApp();
  const { data: s, error, loading, retry } = useFetch(getStatistics);

  if (loading && !s) return <Spinner />;
  if (error) return <ErrorState error={error} onRetry={retry} title="Couldn't load statistics" />;
  if (s.totalMovies === 0) {
    return (
      <>
        <PageHeader title="Statistics" />
        <EmptyState icon={BarChart3} title="No data to chart yet" action={<button type="button" className="btn-primary" onClick={openAddMovie}><Plus className="h-4 w-4" aria-hidden="true" />Add movie</button>}>
          Add and watch a few movies to see your viewing insights.
        </EmptyState>
      </>
    );
  }

  // Top 7 genres; the rest are grouped as "Other".
  const top = s.genreDistribution.slice(0, 7);
  const rest = s.genreDistribution.slice(7).reduce((n, g) => n + g.count, 0);
  const genres = rest ? [...top, { genre: 'Other', count: rest }] : top;

  const activity = s.viewingActivity.map((m) => ({ ...m, label: formatMonth(m.month, true) }));
  const watchedLastYear = activity.reduce((n, m) => n + m.count, 0);
  const hasRatings = s.ratingDistribution.some((r) => r.count > 0);

  return (
    <>
      <PageHeader title="Statistics" description="Your viewing habits at a glance." />

      <dl className="grid grid-cols-2 divide-x divide-y divide-line overflow-hidden rounded-lg border border-line bg-panel lg:grid-cols-4 lg:divide-y-0">
        {[
          ['Total watch time', s.totalWatchMinutes ? formatDuration(s.totalWatchMinutes) : '0m'],
          ['Movies watched', s.watchedCount],
          ['Average rating', s.averageRating ?? '–'],
          ['Most watched genre', s.topGenre ?? '–'],
        ].map(([label, value]) => (
          <div key={label} className="px-5 py-4">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="mt-1 truncate text-3xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {s.highestRated && <p className="mt-3 text-sm text-muted">Highest rated: {s.highestRated.title} ({s.highestRated.rating}/10)</p>}

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Figure title="Genres" summary={`Donut chart of ${plural(s.totalMovies, 'movie')} by genre. ${genres.map((g) => `${g.genre}: ${g.count}`).join(', ')}.`}>
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <div className="h-48 w-48 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={genres} dataKey="count" nameKey="genre" innerRadius={52} outerRadius={88} paddingAngle={2} stroke="none">
                    {genres.map((g, i) => <Cell key={g.genre} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: '#F9FAFB' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="w-full space-y-1.5 text-sm">
              {genres.map((g, i) => (
                <li key={g.genre} className="flex items-center gap-2">
                  <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: COLORS[i % COLORS.length] }} aria-hidden="true" />
                  <span className="flex-1 truncate">{g.genre}</span>
                  <span className="tabular-nums text-muted">{g.count} ({Math.round((g.count / s.totalMovies) * 100)}%)</span>
                </li>
              ))}
            </ul>
          </div>
        </Figure>

        <Figure title="Ratings you've given" summary={hasRatings ? `Bar chart of movies by rating. ${s.ratingDistribution.filter((r) => r.count).map((r) => `${r.rating}/10: ${r.count}`).join(', ')}.` : 'No ratings yet.'}>
          {hasRatings ? (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={s.ratingDistribution} margin={{ left: -20, right: 8, top: 8 }}>
                  <CartesianGrid vertical={false} stroke="#35445E" />
                  <XAxis dataKey="rating" {...axis} />
                  <YAxis allowDecimals={false} {...axis} axisLine={false} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(255,255,255,0.06)' }} formatter={(v) => [plural(v, 'movie'), 'Count']} labelFormatter={(r) => `Rated ${r}/10`} />
                  <Bar dataKey="count" fill="#FACC15" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="py-10 text-center text-sm text-muted">Rate a watched movie to see your rating spread.</p>}
        </Figure>

        <div className="lg:col-span-2">
          <Figure title="Viewing activity, last 12 months" summary={`Bar chart of movies watched per month. ${plural(watchedLastYear, 'movie')} in the last 12 months.`}>
            {watchedLastYear ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={activity} margin={{ left: -20, right: 8, top: 8 }}>
                    <CartesianGrid vertical={false} stroke="#35445E" />
                    <XAxis dataKey="label" {...axis} interval="preserveStartEnd" />
                    <YAxis allowDecimals={false} {...axis} axisLine={false} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      cursor={{ fill: 'rgba(255,255,255,0.06)' }}
                      formatter={(v, _n, { payload }) => [`${plural(v, 'movie')}${payload.minutes ? `, ${formatDuration(payload.minutes)}` : ''}`, 'Watched']}
                    />
                    <Bar dataKey="count" fill="#E50914" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : <p className="py-10 text-center text-sm text-muted">No movies watched in the last 12 months.</p>}
          </Figure>
        </div>
      </div>
    </>
  );
}
