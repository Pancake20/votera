import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function AdminFormDialog({ open, title, onClose, onSubmit, children, submitLabel = 'Simpan perubahan', wide = false }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      requestAnimationFrame(() => {
        dialog.querySelector('.dialog-body input, .dialog-body textarea, .dialog-body select, .dialog-body button')?.focus();
      });
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={dialogRef} closedby="any" aria-labelledby="admin-dialog-title" onClose={onClose} style={wide ? { width: 'min(760px, calc(100% - 1.5rem))' } : undefined}>
      <div className="dialog-head">
        <h2 id="admin-dialog-title">{title}</h2>
        <button type="button" className="dialog-close" onClick={onClose} aria-label="Tutup dialog"><X size={18} aria-hidden="true" /></button>
      </div>
      <form onSubmit={(event) => { event.preventDefault(); onSubmit(event); }}>
        <div className="dialog-body">{children}</div>
        <div className="dialog-footer">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Batal</button>
          <button type="submit" className="btn btn-primary">{submitLabel}</button>
        </div>
      </form>
    </dialog>
  );
}
