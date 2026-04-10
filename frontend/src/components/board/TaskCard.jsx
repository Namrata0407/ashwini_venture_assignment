import { memo } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import styles from '../../styles/card.module.css';

const STATUS_THEME = {
  todo: styles.cardTodo,
  'in-progress': styles.cardInProgress,
  done: styles.cardDone,
};

function formatRelative(iso) {
  if (!iso) return '';
  const now = Date.now();
  const then = new Date(iso).getTime();
  const diffSec = Math.round((now - then) / 1000);
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

function TaskCard({ task, onClick, onRequestDelete, isOverlay = false }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task._id, disabled: isOverlay });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  function handleClick(e) {
    if (e.defaultPrevented) return;
    onClick(task);
  }

  function handleDeleteClick(e) {
    e.stopPropagation();
    onRequestDelete(task);
  }

  const themeClass = STATUS_THEME[task.status] || styles.cardTodo;

  return (
    <div
      ref={isOverlay ? undefined : setNodeRef}
      style={isOverlay ? undefined : style}
      className={`${styles.card} ${themeClass} ${isDragging && !isOverlay ? styles.dragging : ''}`}
      {...(isOverlay ? {} : attributes)}
      {...(isOverlay ? {} : listeners)}
      onClick={handleClick}
    >
      <h3 className={styles.title}>{task.title}</h3>
      {task.description && <p className={styles.desc}>{task.description}</p>}
      <div className={styles.meta}>
        <span>Updated {formatRelative(task.updatedAt)}</span>
        {!isOverlay && (
          <button
            className={styles.deleteBtn}
            onClick={handleDeleteClick}
            onPointerDown={(e) => e.stopPropagation()}
            aria-label="Delete task"
          >
            Delete
          </button>
        )}
      </div>
    </div>
  );
}

export default memo(TaskCard, (prev, next) => {
  return (
    prev.task._id === next.task._id &&
    prev.task.updatedAt === next.task.updatedAt &&
    prev.task.status === next.task.status &&
    prev.task.order === next.task.order &&
    prev.task.title === next.task.title &&
    prev.task.description === next.task.description &&
    prev.isOverlay === next.isOverlay
  );
});
