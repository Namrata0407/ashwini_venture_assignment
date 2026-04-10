import { memo } from 'react';
import { useDroppable } from '@dnd-kit/core';
import TaskCard from './TaskCard.jsx';
import styles from '../../styles/board.module.css';

const COLUMN_THEME = {
  todo: styles.columnTodo,
  'in-progress': styles.columnInProgress,
  done: styles.columnDone,
};

function Column({ id, title, tasks, active = false, onCardClick, onRequestDelete }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  const themeClass = COLUMN_THEME[id] || styles.columnTodo;
  const activeClass = active ? styles.columnActive : '';

  return (
    <div className={`${styles.column} ${themeClass} ${activeClass}`}>
      <div className={styles.columnHeader}>
        <span className={styles.columnTitle}>
          <span className={styles.columnTitleDot} />
          {title}
        </span>
        <span className={styles.columnCount}>{tasks.length}</span>
      </div>
      <div
        ref={setNodeRef}
        className={`${styles.columnList} ${isOver ? styles.dropTarget : ''}`}
      >
        {tasks.length === 0 && (
          <div className={styles.columnEmpty}>Drop tasks here</div>
        )}
        {tasks.map((task) => (
          <TaskCard
            key={task._id}
            task={task}
            onClick={onCardClick}
            onRequestDelete={onRequestDelete}
          />
        ))}
      </div>
    </div>
  );
}

export default memo(Column);
