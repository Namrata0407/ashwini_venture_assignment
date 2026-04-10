import { useReducer } from 'react';
import { TasksStateContext, TasksDispatchContext } from './TasksContext.js';

const initialState = {
  tasks: [],
  loading: false,
  error: null,
  search: '',
  statusFilter: 'all',
};

function isNewer(incoming, existing) {
  if (!existing) return true;
  return new Date(incoming.updatedAt).getTime() >= new Date(existing.updatedAt).getTime();
}

function upsertTask(tasks, incoming) {
  const idx = tasks.findIndex((t) => t._id === incoming._id);
  if (idx === -1) return [...tasks, incoming];
  if (!isNewer(incoming, tasks[idx])) return tasks;
  const next = tasks.slice();
  next[idx] = incoming;
  return next;
}

function reducer(state, action) {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, loading: action.loading };

    case 'SET_TASKS':
      return { ...state, tasks: action.tasks, loading: false, error: null };

    case 'SET_ERROR':
      return { ...state, error: action.error, loading: false };

    case 'SET_SEARCH':
      return { ...state, search: action.search };

    case 'SET_STATUS_FILTER':
      return { ...state, statusFilter: action.statusFilter };

    case 'CREATE_OPTIMISTIC':
      return { ...state, tasks: [...state.tasks, action.task] };

    case 'CREATE_COMMIT': {
      const withoutTemp = state.tasks.filter((t) => t._id !== action.tempId);
      return { ...state, tasks: upsertTask(withoutTemp, action.task) };
    }

    case 'CREATE_ROLLBACK':
      return {
        ...state,
        tasks: state.tasks.filter((t) => t._id !== action.tempId),
      };

    case 'UPDATE_OPTIMISTIC': {
      const next = state.tasks.map((t) =>
        t._id === action.id ? { ...t, ...action.patch } : t
      );
      return { ...state, tasks: next };
    }

    case 'UPDATE_COMMIT':
      return { ...state, tasks: upsertTask(state.tasks, action.task) };

    case 'UPDATE_ROLLBACK': {
      const next = state.tasks.map((t) => (t._id === action.prev._id ? action.prev : t));
      return { ...state, tasks: next };
    }

    case 'DELETE_OPTIMISTIC':
      return {
        ...state,
        tasks: state.tasks.filter((t) => t._id !== action.id),
      };

    case 'DELETE_ROLLBACK':
      return { ...state, tasks: [...state.tasks, action.prev] };

    case 'SOCKET_UPSERT':
      return { ...state, tasks: upsertTask(state.tasks, action.task) };

    case 'SOCKET_DELETE':
      return {
        ...state,
        tasks: state.tasks.filter((t) => t._id !== action.id),
      };

    default:
      return state;
  }
}

export function TasksProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  return (
    <TasksStateContext.Provider value={state}>
      <TasksDispatchContext.Provider value={dispatch}>
        {children}
      </TasksDispatchContext.Provider>
    </TasksStateContext.Provider>
  );
}
