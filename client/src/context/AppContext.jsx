import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  // `revision` increases after every change so pages re-fetch their data.
  const [revision, setRevision] = useState(0);
  const [toasts, setToasts] = useState([]);
  const [modal, setModal] = useState({ open: false, movie: null, initial: null });
  const nextId = useRef(1);

  const notifyChanged = useCallback(() => setRevision((r) => r + 1), []);

  const dismissToast = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const toast = useCallback((message, type = 'success') => {
    const id = nextId.current++;
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => dismissToast(id), 4500);
  }, [dismissToast]);

  const value = useMemo(() => ({
    revision,
    notifyChanged,
    toasts,
    toast,
    dismissToast,
    modal,
    openAddMovie: () => setModal({ open: true, movie: null, initial: null }),
    openEditMovie: (movie, initial = null) => setModal({ open: true, movie, initial }),
    closeModal: () => setModal({ open: false, movie: null, initial: null }),
  }), [revision, notifyChanged, toasts, toast, dismissToast, modal]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
};
