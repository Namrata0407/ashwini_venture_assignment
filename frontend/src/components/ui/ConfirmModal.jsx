import { useEffect } from 'react';
import styles from '../../styles/card.module.css';

export default function ConfirmModal({
  title = 'Are you sure?',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  busy = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape' && !busy) onCancel();
      if (e.key === 'Enter' && !busy) onConfirm();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel, onConfirm, busy]);

  function handleBackdropClick(e) {
    if (e.target === e.currentTarget && !busy) onCancel();
  }

  const confirmClass = variant === 'danger' ? styles.danger : styles.primary;

  return (
    <div
      className={styles.modalBackdrop}
      onMouseDown={handleBackdropClick}
      role="presentation"
    >
      <div className={styles.confirmModal} role="alertdialog" aria-modal="true">
        <h2 className={styles.modalTitle}>{title}</h2>
        {message && <p className={styles.confirmMessage}>{message}</p>}

        <div className={styles.modalActions}>
          <button
            type="button"
            className={styles.btn}
            onClick={onCancel}
            disabled={busy}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={confirmClass}
            onClick={onConfirm}
            disabled={busy}
            autoFocus
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
