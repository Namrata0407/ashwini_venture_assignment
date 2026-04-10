import { useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
} from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import Column from './Column.jsx';
import TaskCard from './TaskCard.jsx';
import styles from '../../styles/board.module.css';

const COLUMNS = [
  { id: 'todo', title: 'Todo' },
  { id: 'in-progress', title: 'In Progress' },
  { id: 'done', title: 'Done' },
];

export default function Board({ tasks, activeStatus = 'all', onCardClick, onMove, onRequestDelete }) {
  const [activeTask, setActiveTask] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  );

  const grouped = useMemo(() => {
    const byCol = { todo: [], 'in-progress': [], done: [] };
    for (const t of tasks) {
      const col = byCol[t.status] || byCol.todo;
      col.push(t);
    }
    for (const k of Object.keys(byCol)) {
      byCol[k].sort((a, b) => {
        if (a.order !== b.order) return a.order - b.order;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
    }
    return byCol;
  }, [tasks]);

  function handleDragStart(event) {
    const t = tasks.find((x) => x._id === event.active.id);
    if (t) setActiveTask(t);
  }

  function handleDragCancel() {
    setActiveTask(null);
  }

  function handleDragEnd(event) {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    const draggedId = active.id;
    const dragged = tasks.find((t) => t._id === draggedId);
    if (!dragged) return;

    let targetColumn = null;
    let targetIndex = null;

    if (COLUMNS.some((c) => c.id === over.id)) {
      targetColumn = over.id;
      targetIndex = grouped[targetColumn].length;
    } else {
      const overTask = tasks.find((t) => t._id === over.id);
      if (!overTask) return;
      targetColumn = overTask.status;
      const colTasks = grouped[targetColumn].filter((t) => t._id !== draggedId);
      targetIndex = colTasks.findIndex((t) => t._id === over.id);
      if (targetIndex === -1) targetIndex = colTasks.length;
    }

    const colTasks = grouped[targetColumn].filter((t) => t._id !== draggedId);
    const before = colTasks[targetIndex - 1];
    const after = colTasks[targetIndex];

    let newOrder;
    if (!before && !after) newOrder = 0;
    else if (!before) newOrder = after.order - 1;
    else if (!after) newOrder = before.order + 1;
    else newOrder = (before.order + after.order) / 2;

    if (dragged.status === targetColumn && dragged.order === newOrder) return;

    onMove(draggedId, { status: targetColumn, order: newOrder });
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragCancel={handleDragCancel}
      onDragEnd={handleDragEnd}
    >
      <div className={styles.board}>
        {COLUMNS.map((col) => (
          <SortableContext
            key={col.id}
            id={col.id}
            items={grouped[col.id].map((t) => t._id)}
            strategy={verticalListSortingStrategy}
          >
            <Column
              id={col.id}
              title={col.title}
              tasks={grouped[col.id]}
              active={activeStatus === col.id}
              onCardClick={onCardClick}
              onRequestDelete={onRequestDelete}
            />
          </SortableContext>
        ))}
      </div>

      <DragOverlay>
        {activeTask ? (
          <TaskCard task={activeTask} onClick={() => {}} onRequestDelete={() => {}} isOverlay />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
