import { BarChart3, Bookmark, CircleCheck, Film, Heart, LayoutDashboard, Play, Plus } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import MovieFormModal from './MovieFormModal.jsx';
import Toasts from './Toasts.jsx';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/movies', label: 'All movies', icon: Film },
  { to: '/watchlist', label: 'Watchlist', icon: Bookmark },
  { to: '/watched', label: 'Watched', icon: CircleCheck },
  { to: '/favorites', label: 'Favorites', icon: Heart },
  { to: '/statistics', label: 'Statistics', icon: BarChart3 },
];

export default function Layout() {
  const { modal, openAddMovie } = useApp();

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[70] focus:rounded-md focus:bg-fg focus:px-3 focus:py-2 focus:text-canvas">
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-line bg-canvas/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
          <Link to="/" className="flex items-center gap-2.5 rounded-md">
            <span className="grid h-8 w-8 place-items-center rounded-md bg-brand"><Play className="h-4 w-4 fill-white text-white" aria-hidden="true" /></span>
            <span className="text-base font-semibold tracking-tight">Movie Watchlist</span>
          </Link>

          <nav aria-label="Main" className="hidden flex-1 items-center gap-1 md:flex">
            {NAV.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium ${isActive ? 'bg-surface text-fg' : 'text-muted hover:text-fg'}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />{label}
              </NavLink>
            ))}
          </nav>

          <button type="button" className="btn-primary ml-auto md:ml-0" onClick={openAddMovie}>
            <Plus className="h-4 w-4" aria-hidden="true" />Add movie
          </button>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-6xl px-4 pb-28 pt-8 md:pb-12">
        <Outlet />
      </main>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-line bg-canvas/95 backdrop-blur md:hidden">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex flex-col items-center gap-1 px-1 py-2.5 text-[11px] font-medium ${isActive ? 'bg-surface text-fg' : 'text-muted'}`}>
            <Icon className="h-5 w-5" aria-hidden="true" />{label === 'All movies' ? 'Movies' : label}
          </NavLink>
        ))}
      </nav>

      {modal.open && <MovieFormModal key={modal.movie?.id ?? 'new'} />}
      <Toasts />
    </div>
  );
}
