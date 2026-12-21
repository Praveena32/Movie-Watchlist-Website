import { AlertTriangle, Loader2, Star } from 'lucide-react';
import { STATUS_LABELS } from '../lib/format.js';

export function Spinner({ label = 'Loading…' }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-20 text-muted">
      <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({ error, onRetry, title = 'Something went wrong' }) {
  return (
    <div role="alert" className="mx-auto my-10 max-w-md rounded-lg border border-brand bg-panel p-6 text-center">
      <AlertTriangle className="mx-auto h-8 w-8 text-rating" aria-hidden="true" />
      <h2 className="mt-3 text-lg font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-muted">{error?.message ?? 'An unexpected error occurred.'}</p>
      {onRetry && <button type="button" className="btn-quiet mt-4" onClick={onRetry}>Try again</button>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="mx-auto my-12 max-w-md rounded-lg border border-dashed border-line px-6 py-10 text-center">
      {Icon && <Icon className="mx-auto h-9 w-9 text-muted" aria-hidden="true" />}
      <h2 className="mt-3 text-lg font-semibold">{title}</h2>
      {children && <p className="mt-1 text-sm text-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

const DOT = { PLANNED: 'bg-planned', WATCHING: 'bg-watching', WATCHED: 'bg-watched' };

export function StatusBadge({ status }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-fg">
      <span className={`h-2 w-2 rounded-full ${DOT[status] ?? 'bg-planned'}`} aria-hidden="true" />
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

export function RatingBadge({ rating, large = false }) {
  if (!rating) return null;
  return (
    <span className={`inline-flex items-center gap-1 font-semibold text-rating ${large ? 'text-2xl' : 'text-sm'}`}>
      <Star className={large ? 'h-6 w-6' : 'h-3.5 w-3.5'} fill="currentColor" aria-hidden="true" />
      <span>{rating}</span>
      <span className={`font-normal text-muted ${large ? 'text-base' : 'text-xs'}`}>/10</span>
      <span className="sr-only"> rating out of 10</span>
    </span>
  );
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 max-w-prose text-sm text-muted">{description}</p>}
      </div>
      {actions}
    </div>
  );
}
