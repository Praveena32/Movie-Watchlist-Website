import { CheckCircle2, X, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

export default function Toasts() {
  const { toasts, dismissToast } = useApp();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.type === 'error' ? 'alert' : 'status'}
          className={`pointer-events-auto flex max-w-md items-center gap-3 rounded-lg border bg-panel px-4 py-3 text-sm shadow-xl ${t.type === 'error' ? 'border-brand' : 'border-line'}`}
        >
          {t.type === 'error'
            ? <XCircle className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
            : <CheckCircle2 className="h-5 w-5 shrink-0 text-watched" aria-hidden="true" />}
          <span>{t.message}</span>
          <button type="button" onClick={() => dismissToast(t.id)} aria-label="Dismiss message" className="text-muted hover:text-fg">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
