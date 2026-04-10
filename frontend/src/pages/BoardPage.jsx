import { useCallback, useEffect, useRef, useState } from 'react';
import * as tasksApi from '../api/tasks';
import { ConflictError } from '../api/client';
import { getSocket } from '../sockets/socket';
import useAuth from '../hooks/useAuth';
import { useTasksDispatch, useTasksState } from '../hooks/useTasks';
import useDebounce from '../hooks/useDebounce';
import Board from '../components/board/Board.jsx';
import SearchBar from '../components/board/SearchBar.jsx';
import StatusFilter from '../components/board/StatusFilter.jsx';
import TaskModal from '../components/board/TaskModal.jsx';
import LoadingState from '../components/board/LoadingState.jsx';
import Toast from '../components/ui/Toast.jsx';
import ConfirmModal from '../components/ui/ConfirmModal.jsx';
import styles from '../styles/board.module.css';

export default function BoardPage() {
  const { user, logout } = useAuth();
  const state = useTasksState();
  const dispatch = useTasksDispatch();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [initialLoaded, setInitialLoaded] = useState(false);
  const [confirmState, setConfirmState] = useState(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const debouncedSearch = useDebounce(state.search, 300);

  const pushToast = useCallback((message, variant = 'info') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, variant }]);
    setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id));
    }, 3500);
  }, []);

  const fetchTasks = useCallback(
    async (showLoading = false) => {
      if (showLoading) dispatch({ type: 'SET_LOADING', loading: true });
      try {
        const tasks = await tasksApi.listTasks({
          search: debouncedSearch || undefined,
          status: state.statusFilter === 'all' ? undefined : state.statusFilter,
        });
        dispatch({ type: 'SET_TASKS', tasks });
        setInitialLoaded(true);
      } catch (err) {
        const msg = (err.response && err.response.data && err.response.data.error) || 'Failed to load tasks';
        dispatch({ type: 'SET_ERROR', error: msg });
        pushToast(msg, 'error');
      }
    },
    [dispatch, debouncedSearch, state.statusFilter, pushToast]
  );

  const fetchTasksRef = useRef(fetchTasks);
  useEffect(() => {
    fetchTasksRef.current = fetchTasks;
  }, [fetchTasks]);

  const firstFetchRef = useRef(true);
  useEffect(() => {
    fetchTasks(firstFetchRef.current);
    firstFetchRef.current = false;
  }, [fetchTasks]);

  useEffect(() => {
    const socket = getSocket();
    let wasDisconnected = false;

    function onCreated(task) {
      dispatch({ type: 'SOCKET_UPSERT', task });
    }
    function onUpdated(task) {
      dispatch({ type: 'SOCKET_UPSERT', task });
    }
    function onDeleted({ id }) {
      dispatch({ type: 'SOCKET_DELETE', id });
    }
    function onDisconnect() {
      wasDisconnected = true;
    }
    function onConnect() {
      if (wasDisconnected) {
        wasDisconnected = false;
        fetchTasksRef.current(false);
      }
    }

    socket.on('task:created', onCreated);
    socket.on('task:updated', onUpdated);
    socket.on('task:deleted', onDeleted);
    socket.on('disconnect', onDisconnect);
    socket.on('connect', onConnect);

    return () => {
      socket.off('task:created', onCreated);
      socket.off('task:updated', onUpdated);
      socket.off('task:deleted', onDeleted);
      socket.off('disconnect', onDisconnect);
      socket.off('connect', onConnect);
    };
  }, [dispatch]);

  const handleCreate = useCallback(
    async ({ title, description, status }) => {
      const tempId = `tmp_${Date.now()}_${Math.random().toString(36).slice(2)}`;
      const now = new Date().toISOString();
      const optimistic = {
        _id: tempId,
        title,
        description: description || '',
        status: status || 'todo',
        order: 0,
        createdAt: now,
        updatedAt: now,
      };
      dispatch({ type: 'CREATE_OPTIMISTIC', task: optimistic });
      try {
        const real = await tasksApi.createTask({ title, description, status });
        dispatch({ type: 'CREATE_COMMIT', tempId, task: real });
        pushToast('Task created', 'success');
        return true;
      } catch (err) {
        dispatch({ type: 'CREATE_ROLLBACK', tempId });
        const msg = (err.response && err.response.data && err.response.data.error) || 'Failed to create task';
        pushToast(msg, 'error');
        return false;
      }
    },
    [dispatch, pushToast]
  );

  const handleUpdate = useCallback(
    async (id, patch) => {
      const prev = state.tasks.find((t) => t._id === id);
      if (!prev) return false;
      dispatch({ type: 'UPDATE_OPTIMISTIC', id, patch });
      try {
        const updated = await tasksApi.updateTask(id, {
          ...patch,
          clientUpdatedAt: prev.updatedAt,
        });
        dispatch({ type: 'UPDATE_COMMIT', task: updated });
        pushToast('Task updated', 'success');
        return true;
      } catch (err) {
        if (err instanceof ConflictError) {
          dispatch({ type: 'SOCKET_UPSERT', task: err.current });
          pushToast('Task was modified elsewhere — your changes were discarded.', 'warn');
          return false;
        }
        dispatch({ type: 'UPDATE_ROLLBACK', prev });
        const msg = (err.response && err.response.data && err.response.data.error) || 'Failed to update task';
        pushToast(msg, 'error');
        return false;
      }
    },
    [state.tasks, dispatch, pushToast]
  );

  const handleDelete = useCallback(
    async (id) => {
      const prev = state.tasks.find((t) => t._id === id);
      if (!prev) return false;
      dispatch({ type: 'DELETE_OPTIMISTIC', id });
      try {
        await tasksApi.deleteTask(id);
        pushToast('Task deleted', 'success');
        return true;
      } catch (err) {
        dispatch({ type: 'DELETE_ROLLBACK', prev });
        const msg = (err.response && err.response.data && err.response.data.error) || 'Failed to delete task';
        pushToast(msg, 'error');
        return false;
      }
    },
    [state.tasks, dispatch, pushToast]
  );

  const requestDeleteTask = useCallback(
    (task, { onAfter } = {}) => {
      if (!task) return;
      setConfirmState({
        title: 'Delete task',
        message: `Are you sure you want to delete "${task.title}"? This cannot be undone.`,
        confirmLabel: 'Delete',
        variant: 'danger',
        onConfirm: async () => {
          setConfirmBusy(true);
          const ok = await handleDelete(task._id);
          setConfirmBusy(false);
          setConfirmState(null);
          if (ok && onAfter) onAfter();
        },
      });
    },
    [handleDelete]
  );

  const cancelConfirm = useCallback(() => {
    if (confirmBusy) return;
    setConfirmState(null);
  }, [confirmBusy]);

  const openCreateModal = useCallback(() => {
    setEditingTask(null);
    setModalOpen(true);
  }, []);

  const openEditModal = useCallback((task) => {
    setEditingTask(task);
    setModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setEditingTask(null);
  }, []);

  useEffect(() => {
    if (editingTask && !state.tasks.find((t) => t._id === editingTask._id)) {
      queueMicrotask(() => {
        closeModal();
        pushToast('Task was deleted', 'warn');
      });
    }
  }, [state.tasks, editingTask, closeModal, pushToast]);

  const showLoading = state.loading && !initialLoaded;
  const isBoardEmpty =
    !showLoading &&
    state.tasks.length === 0 &&
    state.statusFilter === 'all' &&
    !state.search.trim();

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <h1>Task Board</h1>
        </div>
        <div className={styles.user}>
          {user && <span>{user.name || user.email}</span>}
          <button className={styles.logout} onClick={logout}>Logout</button>
        </div>
      </header>

      <div className={styles.toolbar}>
        <SearchBar />
        <StatusFilter />
        <button className={styles.addBtn} onClick={openCreateModal}>+ New Task</button>
      </div>

      {showLoading && <LoadingState />}

      {!showLoading && (
        <div className={styles.boardWrapper}>
          <Board
            tasks={state.tasks}
            activeStatus={state.statusFilter}
            onCardClick={openEditModal}
            onMove={handleUpdate}
            onRequestDelete={requestDeleteTask}
          />
          {isBoardEmpty && (
            <div className={styles.emptyOverlay}>
              <div className={styles.emptyCard}>
                <div className={styles.emptyCardIcon}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                    <line x1="9" y1="15" x2="15" y2="15" />
                    <line x1="12" y1="12" x2="12" y2="18" />
                  </svg>
                </div>
                <h2 className={styles.emptyCardTitle}>No tasks yet</h2>
                <p className={styles.emptyCardSub}>
                  Get started by creating your first task. Drag it across columns as you make progress.
                </p>
                <button className={styles.emptyCardBtn} onClick={openCreateModal}>
                  + Create your first task
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {modalOpen && (
        <TaskModal
          task={editingTask}
          onClose={closeModal}
          onCreate={handleCreate}
          onUpdate={handleUpdate}
          onRequestDelete={(task) =>
            requestDeleteTask(task, { onAfter: closeModal })
          }
        />
      )}

      {confirmState && (
        <ConfirmModal
          title={confirmState.title}
          message={confirmState.message}
          confirmLabel={confirmState.confirmLabel}
          variant={confirmState.variant}
          busy={confirmBusy}
          onConfirm={confirmState.onConfirm}
          onCancel={cancelConfirm}
        />
      )}

      <Toast toasts={toasts} />
    </div>
  );
}
