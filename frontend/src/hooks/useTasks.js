import { useContext } from 'react';
import { TasksStateContext, TasksDispatchContext } from '../context/TasksContext.js';

export function useTasksState() {
  const ctx = useContext(TasksStateContext);
  if (!ctx) throw new Error('useTasksState must be used inside <TasksProvider>');
  return ctx;
}

export function useTasksDispatch() {
  const ctx = useContext(TasksDispatchContext);
  if (!ctx) throw new Error('useTasksDispatch must be used inside <TasksProvider>');
  return ctx;
}
