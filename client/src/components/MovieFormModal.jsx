import { useId, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { createMovie, updateMovie } from '../lib/api.js';
import { STATUS_LABELS, today } from '../lib/format.js';
import Modal from './Modal.jsx';

const GENRES = ['Action', 'Adventure', 'Animation', 'Comedy', 'Crime', 'Documentary', 'Drama', 'Family', 'Fantasy', 'Horror', 'Mystery', 'Romance', 'Sci-Fi', 'Thriller'];

const EMPTY = {
  title: '', releaseYear: '', genre: '', duration: '', director: '', posterUrl: '', description: '',
  status: 'PLANNED', watchedDate: '', rating: '', review: '', isFavorite: false,
};

function toForm(movie, initial) {
  const base = { ...EMPTY };
  if (movie) {
    for (const key of Object.keys(EMPTY)) {
      const v = movie[key];
      base[key] = v === null || v === undefined ? EMPTY[key] : typeof v === 'boolean' ? v : String(v);
    }
  }
  const form = { ...base, ...(initial ?? {}) };
  if (form.status === 'WATCHED' && !form.watchedDate) form.watchedDate = today();
  return form;
}

export function validateForm(f) {
  const errors = {};
  const maxYear = new Date().getFullYear() + 10;
  if (!f.title.trim()) errors.title = 'Enter a title.';
  else if (f.title.trim().length > 200) errors.title = 'Title must be 200 characters or fewer.';
  if (f.releaseYear !== '' && !(/^\d{4}$/.test(f.releaseYear) && +f.releaseYear >= 1888 && +f.releaseYear <= maxYear)) errors.releaseYear = `Enter a year from 1888 to ${maxYear}.`;
  if (f.duration !== '' && !(/^\d+$/.test(f.duration) && +f.duration >= 1 && +f.duration <= 1000)) errors.duration = 'Enter the length in minutes (1 to 1000).';
  if (f.posterUrl.trim()) {
    try {
      if (!['http:', 'https:'].includes(new URL(f.posterUrl.trim()).protocol)) throw new Error();
    } catch {
      errors.posterUrl = 'Enter a full link starting with http:// or https://.';
    }
  }
  if (f.rating !== '' && !(+f.rating >= 1 && +f.rating <= 10)) errors.rating = 'Choose a rating from 1 to 10.';
  return errors;
}

function Field({ id, label, error, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">{label}</label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="mt-1 text-xs text-muted">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1 text-xs font-medium text-rating">{error}</p>}
    </div>
  );
}

export default function MovieFormModal() {
  const { modal, closeModal, notifyChanged, toast } = useApp();
  const editing = Boolean(modal.movie);
  const uid = useId();
  const [form, setForm] = useState(() => toForm(modal.movie, modal.initial));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => {
      const next = { ...f, [key]: value };
      if (key === 'status' && value === 'WATCHED' && !next.watchedDate) next.watchedDate = today();
      return next;
    });
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const id = (name) => `${uid}-${name}`;
  const fieldProps = (name) => ({
    id: id(name),
    value: form[name],
    onChange: set(name),
    className: 'field',
    'aria-invalid': errors[name] ? 'true' : undefined,
    'aria-describedby': errors[name] ? `${id(name)}-error` : undefined,
  });

  async function onSubmit(e) {
    e.preventDefault();
    const found = validateForm(form);
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length) {
      document.getElementById(id(Object.keys(found)[0]))?.focus();
      return;
    }

    const num = (v) => (v === '' ? null : Number(v));
    const payload = {
      title: form.title.trim(),
      releaseYear: num(form.releaseYear),
      genre: form.genre.trim(),
      duration: num(form.duration),
      director: form.director.trim(),
      posterUrl: form.posterUrl.trim(),
      description: form.description.trim(),
      status: form.status,
      watchedDate: form.status === 'WATCHED' ? form.watchedDate || null : null,
      rating: num(form.rating),
      review: form.review.trim(),
      isFavorite: form.isFavorite,
    };

    setSaving(true);
    try {
      if (editing) await updateMovie(modal.movie.id, payload);
      else await createMovie(payload);
      toast(editing ? 'Changes saved.' : `Added “${payload.title}”.`);
      notifyChanged();
      closeModal();
    } catch (err) {
      const fieldErrors = {};
      for (const d of err.details ?? []) if (d.field in EMPTY) fieldErrors[d.field] = d.message;
      setErrors(fieldErrors);
      setFormError(Object.keys(fieldErrors).length ? 'Fix the highlighted fields and save again.' : err.message);
      setSaving(false);
    }
  }

  return (
    <Modal title={editing ? 'Edit movie' : 'Add movie'} onClose={closeModal}>
      <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="grid flex-1 gap-4 overflow-y-auto px-5 py-5 sm:grid-cols-2">
          {formError && (
            <p role="alert" className="rounded-md border border-brand bg-surface px-3 py-2 text-sm sm:col-span-2">{formError}</p>
          )}

          <div className="sm:col-span-2">
            <Field id={id('title')} label="Title (required)" error={errors.title}>
              <input {...fieldProps('title')} type="text" data-autofocus autoComplete="off" required />
            </Field>
          </div>
          <Field id={id('releaseYear')} label="Release year" error={errors.releaseYear}>
            <input {...fieldProps('releaseYear')} type="text" inputMode="numeric" placeholder="2010" />
          </Field>
          <Field id={id('genre')} label="Genre" error={errors.genre}>
            <input {...fieldProps('genre')} type="text" list={id('genres')} placeholder="Sci-Fi" />
            <datalist id={id('genres')}>{GENRES.map((g) => <option key={g} value={g} />)}</datalist>
          </Field>
          <Field id={id('duration')} label="Duration (minutes)" error={errors.duration}>
            <input {...fieldProps('duration')} type="text" inputMode="numeric" placeholder="120" />
          </Field>
          <Field id={id('director')} label="Director" error={errors.director}>
            <input {...fieldProps('director')} type="text" />
          </Field>
          <div className="sm:col-span-2">
            <Field id={id('posterUrl')} label="Poster link" error={errors.posterUrl} hint="Optional. Without one, a title card is shown.">
              <input {...fieldProps('posterUrl')} type="url" placeholder="https://" />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field id={id('description')} label="Description" error={errors.description}>
              <textarea {...fieldProps('description')} rows={3} />
            </Field>
          </div>

          <Field id={id('status')} label="Status" error={errors.status}>
            <select {...fieldProps('status')}>
              {Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </Field>
          {form.status === 'WATCHED' ? (
            <Field id={id('watchedDate')} label="Date watched" error={errors.watchedDate}>
              <input {...fieldProps('watchedDate')} type="date" max={today()} />
            </Field>
          ) : <div className="hidden sm:block" />}

          <Field id={id('rating')} label="Your rating" error={errors.rating}>
            <select {...fieldProps('rating')}>
              <option value="">No rating</option>
              {Array.from({ length: 10 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1} out of 10</option>)}
            </select>
          </Field>
          <div className="flex items-end pb-2">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={form.isFavorite} onChange={set('isFavorite')} className="h-4 w-4 accent-[#E50914]" />
              Add to favorites
            </label>
          </div>
          <div className="sm:col-span-2">
            <Field id={id('review')} label="Your review" error={errors.review}>
              <textarea {...fieldProps('review')} rows={4} placeholder="What did you think?" />
            </Field>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-line px-5 py-4">
          <button type="button" className="btn-quiet" onClick={closeModal}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Add movie'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
