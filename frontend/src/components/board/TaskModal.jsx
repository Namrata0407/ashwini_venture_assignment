import { useEffect, useState } from 'react';
import styles from '../../styles/card.module.css';

const STATUSES = [
  { value: 'todo', label: 'Todo', themeClass: 'themeTodo', pillClass: 'statusPillTodo' },
  { value: 'in-progress', label: 'In Progress', themeClass: 'themeInProgress', pillClass: 'statusPillInProgress' },
  { value: 'done', label: 'Done', themeClass: 'themeDone', pillClass: 'statusPillDone' },
];

function getStatusMeta(status) {
  return STATUSES.find((s) => s.value === status) || STATUSES[0];
}

export default function TaskModal({ task, onClose, onCreate, onUpdate, onRequestDelete }) {
  const isEdit = Boolean(task);
  const [title, setTitle] = useState(task ? task.title : '');
  const [description, setDescription] = useState(task ? task.description : '');
  const [status, setStatus] = useState(task ? task.status : 'todo');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('Title is required');
      return;
    }
    setSubmitting(true);
    let ok;
    if (isEdit) {
      ok = await onUpdate(task._id, { title: title.trim(), description, status });
    } else {
      ok = await onCreate({ title: title.trim(), description, status });
    }
    setSubmitting(false);
    if (ok) onClose();
  }

  function handleDelete() {
    if (!isEdit) return;
    onRequestDelete(task);
  }

  function handleBackdropClick(e) {
    if (e.target === e.currentTarget) onClose();
  }

  const meta = getStatusMeta(status);
  const modalClass = `${styles.modal} ${styles[meta.themeClass]}`;

  return (
    <div className={styles.modalBackdrop} onMouseDown={handleBackdropClick}>
      <div className={modalClass} role="dialog" aria-modal="true">
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}>{isEdit ? 'Edit task' : 'New task'}</h2>
          <span className={styles.statusBadge}>
            <span className={styles.statusBadgeDot} />
            {meta.label}
          </span>
        </div>

        <form onSubmit={handleSubmit} className={styles.modalBody}>
          <div className={styles.modalForm}>
            <div className={styles.modalField}>
              <label className={styles.modalLabel} htmlFor="task-title">Title</label>
              <input
                id="task-title"
                className={styles.modalInput}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                autoFocus
                maxLength={200}
                placeholder="What needs to be done?"
              />
            </div>

            <div className={styles.modalField}>
              <label className={styles.modalLabel} htmlFor="task-desc">Description</label>
              <textarea
                id="task-desc"
                className={styles.modalTextarea}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={2000}
                placeholder="Add more details (optional)"
              />
            </div>

            <div className={styles.modalField}>
              <span className={styles.modalLabel}>Status</span>
              <div className={styles.statusPills} role="radiogroup" aria-label="Status">
                {STATUSES.map((s) => {
                  const active = status === s.value;
                  const cls = `${styles.statusPill} ${styles[s.pillClass]} ${active ? styles.statusPillActive : ''}`;
                  return (
                    <button
                      key={s.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      className={cls}
                      onClick={() => setStatus(s.value)}
                    >
                      <span className={styles.statusPillDot} />
                      {s.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {error && <div className={styles.modalError}>{error}</div>}
          </div>
        </form>

        <div className={styles.modalFooter}>
          {isEdit && (
            <>
              <button type="button" className={styles.danger} onClick={handleDelete}>
                Delete
              </button>
              <div className={styles.modalActionsSpacer} />
            </>
          )}
          <button type="button" className={styles.btn} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={styles.themedPrimary}
            disabled={submitting}
            onClick={handleSubmit}
          >
            {submitting ? 'Saving…' : isEdit ? 'Save changes' : 'Create task'}
          </button>
        </div>
      </div>
    </div>
  );
}
