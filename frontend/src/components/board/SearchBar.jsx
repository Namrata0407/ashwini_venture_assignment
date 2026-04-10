import { useTasksDispatch, useTasksState } from '../../hooks/useTasks';
import styles from '../../styles/board.module.css';

export default function SearchBar() {
  const { search } = useTasksState();
  const dispatch = useTasksDispatch();

  return (
    <input
      className={styles.search}
      type="search"
      placeholder="Search tasks…"
      value={search}
      onChange={(e) => dispatch({ type: 'SET_SEARCH', search: e.target.value })}
    />
  );
}
