import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import MovieDetails from './pages/MovieDetails.jsx';
import MoviesPage from './pages/MoviesPage.jsx';
import NotFound from './pages/NotFound.jsx';
import { Spinner } from './components/ui.jsx';
import Watchlist from './pages/Watchlist.jsx';

const Statistics = lazy(() => import('./pages/Statistics.jsx'));

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="movies" element={<MoviesPage title="All movies" description="Search and filter your whole collection." />} />
        <Route
          path="watched"
          element={<MoviesPage title="Watched" description="Everything you've finished." preset={{ status: 'WATCHED' }} defaultSort="watchedDate:desc" emptyTitle="Nothing watched yet" emptyText="Mark a movie as watched to see it here." />}
        />
        <Route
          path="favorites"
          element={<MoviesPage title="Favorites" description="The movies you love most." preset={{ favorite: 'true' }} emptyTitle="No favorites yet" emptyText="Tap the heart on any movie to add it here." />}
        />
        <Route path="watchlist" element={<Watchlist />} />
        <Route path="movies/:id" element={<MovieDetails />} />
        <Route path="statistics" element={<Suspense fallback={<Spinner />}><Statistics /></Suspense>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
