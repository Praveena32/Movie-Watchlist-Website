import { useState } from 'react';
import Modal from './Modal.jsx';

export default function ConfirmDialog({ title, message, confirmLabel, onConfirm, onCancel }) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={title} onClose={onCancel} size="sm">
      <div className="px-5 py-4 text-sm text-muted">{message}</div>
      <div className="flex justify-end gap-3 border-t border-line px-5 py-4">
        <button type="button" className="btn-quiet" data-autofocus onClick={onCancel}>Cancel</button>
        <button
          type="button"
          className="btn-primary"
          disabled={busy}
          onClick={async () => { setBusy(true); await onConfirm(); setBusy(false); }}
        >
          {busy ? 'Working…' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
