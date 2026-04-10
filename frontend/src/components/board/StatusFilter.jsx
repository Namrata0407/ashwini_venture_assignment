import { useTasksDispatch, useTasksState } from '../../hooks/useTasks';
import styles from '../../styles/board.module.css';

const FILTERS = [
  { value: 'all', label: 'All', themeClass: 'filterAll' },
  { value: 'todo', label: 'Todo', themeClass: 'filterTodo' },
  { value: 'in-progress', label: 'In Progress', themeClass: 'filterInProgress' },
  { value: 'done', label: 'Done', themeClass: 'filterDone' },
];

export default function StatusFilter() {
  const { statusFilter } = useTasksState();
  const dispatch = useTasksDispatch();

  return (
    <div className={styles.filters} role="group" aria-label="Filter by status">
      {FILTERS.map((f) => {
        const active = statusFilter === f.value;
        const cls = `${styles.filterBtn} ${styles[f.themeClass]} ${active ? styles.filterBtnActive : ''}`;
        return (
          <button
            key={f.value}
            type="button"
            className={cls}
            onClick={() => dispatch({ type: 'SET_STATUS_FILTER', statusFilter: f.value })}
          >
            <span className={styles.filterBtnDot} />
            {f.label}
          </button>
        );
      })}
    </div>
  );
}
