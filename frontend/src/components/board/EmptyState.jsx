import styles from '../../styles/board.module.css';

export default function EmptyState() {
  return (
    <div className={styles.empty}>
      <p>No tasks yet. Create your first task to get started.</p>
    </div>
  );
}
