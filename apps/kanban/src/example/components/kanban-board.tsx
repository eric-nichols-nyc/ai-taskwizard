"use client";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { hasDraggableData } from "../utils";
import {
  Announcements,
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  UniqueIdentifier,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove } from "@dnd-kit/sortable";
import type { Column } from "./board-column";
import { BoardColumn, BoardContainer } from "./board-column";
import NewSectionDialog from "./new-section-dialog";
import { TaskCard } from "./task-card";
import type { KanbanBoardData, Task } from "@turbo-with-tailwind-v4/database/types";
// import { coordinateGetter } from "./multipleContainersKeyboardPreset";
interface ColumnId {
  id: string;
}

interface KanbanBoardProps {
  board: KanbanBoardData | null;
  columns: Column[];
  tasks: Task[];
}

export function KanbanBoard({ board, columns, tasks }: KanbanBoardProps) {
  // Use database data if available, otherwise fall back to local store
  // const storeColumns = useTaskStore((state) => state.columns);
  // const storeTasks = useTaskStore((state) => state.tasks);
  // const setColumns = useTaskStore((state) => state.setCols);
  // const setTasks = useTaskStore((state) => state.setTasks);

  console.log("board = ", board);
  console.log("columns = ", columns);
  console.log("tasks = ", tasks);

  const pickedUpTaskColumn = useRef<ColumnId | null>(null);
  const columnsId = useMemo(() => columns.map((col) => col.id), [columns]);

  const [activeColumn, setActiveColumn] = useState<Column | null>(null);
  const [isMounted, setIsMounted] = useState<boolean>(false);

  const [activeTask, setActiveTask] = useState<Task | null>(null);
  // Function to log move operations
  const logMoveOperation = (moveData: {
    taskId: string;
    fromPosition: number;
    toPosition: number;
    fromColumnId: UniqueIdentifier;
    toColumnId: UniqueIdentifier;
    taskTitle: string;
  }) => {
    console.log("🎯 MOVE OPERATION:", {
      task: moveData.taskTitle,
      taskId: moveData.taskId,
      from: {
        position: moveData.fromPosition,
        columnId: moveData.fromColumnId,
      },
      to: {
        position: moveData.toPosition,
        columnId: moveData.toColumnId,
      },
      timestamp: new Date().toISOString(),
    });

    // Log the database object that would be sent
    const databaseObject = {
      id: moveData.taskId,
      column_id: moveData.toColumnId,
      position: moveData.toPosition,
      status: moveData.toColumnId, // Using column_id as status for now
    };

    console.log("📊 DATABASE UPDATE:", databaseObject);
  };

  // Function to calculate gap-based position
  const calculateGapPosition = (
    tasks: Task[],
    taskId: string,
    targetIndex: number
  ): number => {
    // Get tasks in the same column, sorted by position

    console.log("columnTasks", tasks);

    if (tasks.length <= 1) {
      return 100;
    }

    // get the task that is being moved
    const task = tasks.find((t) => t.id === taskId);
    if (!task) {
      throw new Error("Task not found");
    }

    const currentPosition = task.position;
    // get the current index of the task
    const currentIndex = tasks.findIndex((t) => t.id === taskId);
    console.log("currentIndex of active task", currentIndex);
    console.log("targetIndex of active task", targetIndex);
    console.log("currentPosition of active task", currentPosition);
    let newPosition = currentPosition;

    // we need to move the task up if the target index is the first index
    if (targetIndex === 0) {
      console.log(
        "⬆️ targetIndex is the first index, moving task to the top, if moviing to the top position and column has no task return 100, else return, tasks[0]?.position / 2 || 100"
      );
      newPosition = tasks[0]?.position / 2 || 100;
      if (newPosition < currentPosition) {
        console.log(newPosition, " Is Correct!! Position first in column");
      } else {
        console.log(newPosition, " Is Wrong!!");
        throw new Error("Position moved down, but should have moved up");
      }
      //return newPosition;
    }
    //if the current index is greater than the target index, we need to move the task down
    if (targetIndex > currentIndex && targetIndex !== tasks.length - 1) {
      console.log(
        "➡️ currentIndex is greater than targetIndex, moving task DOWN after task at position",
        targetIndex,
        "and before task at position",
        targetIndex + 1
      );
      newPosition =
        (tasks[targetIndex]?.position + tasks[targetIndex + 1]?.position) / 2;
      if (newPosition > currentPosition) {
        console.log(newPosition, " Is Correct!! Position moved down");
      } else {
        console.log(newPosition, " Is Wrong!!");
        //throw new Error("Position moved down, but should have moved up");
      }
      //return newPosition;
    }
    // we need to move the task up if the target index is less than the current index and the target index is not 0
    if (targetIndex < currentIndex && targetIndex !== 0) {
      console.log(
        "⬅️ currentIndex is less than targetIndex, moving task UP before task at position",
        targetIndex,
        "and after task at position",
        targetIndex - 1
      );
      newPosition =
        (tasks[targetIndex]?.position + tasks[targetIndex - 1]?.position) / 2;
      if (newPosition < currentPosition) {
        console.log(newPosition, " Is Correct!! Position moved up");
      } else {
        console.log(newPosition, " Is Wrong!!");
        //throw new Error("Position moved down, but should have moved up");
      }
      //return newPosition;
    }
    // we need to move the task down if the target index is the last index
    if (targetIndex === tasks.length - 1) {
      console.log(
        "⬇️ targetIndex is the last index, moving task to the bottom"
      );
      newPosition = tasks[tasks.length - 1]?.position + 100;
      if (newPosition > currentPosition) {
        console.log(newPosition, " Is Correct!! Position last in column");
      } else {
        console.log(newPosition, " Is Wrong!!");
        // throw new Error("Position moved down, but should have moved up");
      }
      //return newPosition;
    }

    //console.log("currentPosition", currentPosition);
    return newPosition;
  };

  const sensors = useSensors(
    useSensor(MouseSensor),
    useSensor(TouchSensor)
    // useSensor(KeyboardSensor, {
    //   coordinateGetter: coordinateGetter,
    // }),
  );

  useEffect(() => {
    setIsMounted(true);
  }, [isMounted]);

  if (!isMounted) return;

  function getDraggingTaskData(taskId: UniqueIdentifier, columnId: ColumnId) {
    const tasksInColumn = tasks.filter((task) => task.column_id === columnId);
    const taskPosition = tasksInColumn.findIndex((task) => task.id === taskId);
    const column = columns.find((col) => col.id === columnId);
    // console.log('Tasks in column:', tasksInColumn);
    //console.log("Task position:", taskPosition);
    //console.log('Column:', column);
    return {
      tasksInColumn,
      taskPosition,
      column,
    };
  }

  const announcements: Announcements = {
    onDragStart({ active }) {
      if (!hasDraggableData(active)) return;
      if (active.data.current?.type === "Column") {
        const startColumnIdx = columnsId.findIndex((id) => id === active.id);
        const startColumn = columns[startColumnIdx];
        return `Picked up Column ${startColumn?.title} at position: ${
          startColumnIdx + 1
        } of ${columnsId.length}`;
      } else if (active.data.current?.type === "Task") {
        pickedUpTaskColumn.current = active.data.current.task
          .column_id as string;
        const { tasksInColumn, taskPosition, column } = getDraggingTaskData(
          active.id,
          pickedUpTaskColumn.current
        );
        return `Picked up Task ${active.data.current.task.title} at position: ${
          taskPosition + 1
        } of ${tasksInColumn.length} in column ${column?.title}`;
      }
    },
    onDragOver({ active, over }) {
      if (!hasDraggableData(active) || !hasDraggableData(over)) return;

      if (
        active.data.current?.type === "Column" &&
        over.data.current?.type === "Column"
      ) {
        const overColumnIdx = columnsId.findIndex((id) => id === over.id);
        return `Column ${active.data.current.column.title} was moved over ${
          over.data.current.column.title
        } at position ${overColumnIdx + 1} of ${columnsId.length}`;
      } else if (
        active.data.current?.type === "Task" &&
        over.data.current?.type === "Task"
      ) {
        const { tasksInColumn, taskPosition, column } = getDraggingTaskData(
          over.id,
          over.data.current.task.column_id as string
        );
        if (over.data.current.task.column_id !== pickedUpTaskColumn.current) {
          return `Task ${
            active.data.current.task.title
          } was moved over column ${column?.title} in position ${
            taskPosition + 1
          } of ${tasksInColumn.length}`;
        }
        return `Task was moved over position ${taskPosition + 1} of ${
          tasksInColumn.length
        } in column ${column?.title}`;
      }
    },
    onDragEnd({ active, over }) {
      console.log("OVER = ", over);
      console.log("Active = ", active);
      if (!hasDraggableData(active) || !hasDraggableData(over)) {
        pickedUpTaskColumn.current = null;
        return;
      }
      if (
        active.data.current?.type === "Column" &&
        over.data.current?.type === "Column"
      ) {
        const overColumnPosition = columnsId.findIndex((id) => id === over.id);

        return `Column ${
          active.data.current.column.title
        } was dropped into position ${overColumnPosition + 1} of ${
          columnsId.length
        }`;
      } else if (
        active.data.current?.type === "Task" &&
        over.data.current?.type === "Task"
      ) {
        const { tasksInColumn, taskPosition, column } = getDraggingTaskData(
          over.id,
          over.data.current.task.column_id as string
        );
        if (over.data.current.task.column_id !== pickedUpTaskColumn.current) {
          return `Task was dropped into column ${column?.title} in position ${
            taskPosition + 1
          } of ${tasksInColumn.length}`;
        }
        return `Task was dropped into position ${taskPosition + 1} of ${
          tasksInColumn.length
        } in column ${column?.title}`;
      }
      pickedUpTaskColumn.current = null;
    },
    onDragCancel({ active }) {
      pickedUpTaskColumn.current = null;
      if (!hasDraggableData(active)) return;
      return `Dragging ${active.data.current?.type} cancelled.`;
    },
  };

  return (
    <DndContext
      accessibility={{
        announcements,
      }}
      sensors={sensors}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragOver={onDragOver}
    >
      <BoardContainer>
        <SortableContext items={columnsId}>
          {columns?.map((col, index) => (
            <Fragment key={col.id}>
              <BoardColumn
                column={col}
                tasks={tasks.filter((task) => task.column_id === col.id)}
              />
              {index === columns?.length - 1 && (
                <div className="w-[300px] hidden">
                  <NewSectionDialog />
                </div>
              )}
            </Fragment>
          ))}
          {!columns.length && <NewSectionDialog />}
        </SortableContext>
      </BoardContainer>

      {"document" in window &&
        createPortal(
          <DragOverlay>
            {activeColumn && (
              <BoardColumn
                isOverlay
                column={activeColumn}
                tasks={tasks.filter(
                  (task) => task.column_id === activeColumn.id
                )}
              />
            )}
            {activeTask && <TaskCard task={activeTask} isOverlay />}
          </DragOverlay>,
          document.body
        )}
    </DndContext>
  );

  function onDragStart(event: DragStartEvent) {
    if (!hasDraggableData(event.active)) return;
    const data = event.active.data.current;
    if (data?.type === "Column") {
      setActiveColumn(data.column);
      return;
    }

    if (data?.type === "Task") {
      setActiveTask(data.task);
      return;
    }
  }

  function onDragEnd(event: DragEndEvent) {
    // set active task to null
    setActiveTask(null);
    setActiveColumn(null);
    const { active, over } = event;
    if (!over) return;
    const activeId = active.id;
    const overId = over.id;
    const activeData = active.data.current;
    const overData = over.data.current;

    const isActiveATask = activeData?.type === "Task";

    if (!hasDraggableData(active)) return;
    if (activeId === overId) return;
    // Handle Column reordering
    const isActiveAColumn = activeData?.type === "Column";
    if (isActiveAColumn) {
      const activeColumnIndex = columns.findIndex((col) => col.id === activeId);
      const overColumnIndex = columns.findIndex((col) => col.id === overId);
      console.log("Active column index = ", activeColumnIndex);
      console.log("Over column index = ", overColumnIndex);
      //setColumns(arrayMove(columns, activeColumnIndex, overColumnIndex));
      return;
    }
    // // Handle Task reordering
    if (!isActiveATask) return;
    const isOverATask = overData?.type === "Task";
    const isOverAColumn = overData?.type === "Column";
    const activeIndex = tasks.findIndex((t) => t.id === activeId);
    const activeTask = tasks[activeIndex];
    if (!activeTask) return;
    // // Handle dropping Task over another Task
    if (isOverATask) {
      const overIndex = tasks.findIndex((t) => t.id === overId);
      const overTask = tasks[overIndex];
      if (!overTask) return;
      // Log the move operation
      logMoveOperation({
        taskId: activeTask.id,
        fromPosition: activeIndex,
        toPosition: overIndex,
        fromColumnId: activeTask.column_id,
        toColumnId: overTask.column_id,
        taskTitle: activeTask.title,
      });
    }
    // Handle dropping Task over a Column
    if (isOverAColumn) {
      const newColumnId = overId as ColumnId;
      // Log the move operation
      logMoveOperation({
        taskId: activeTask.id,
        fromPosition: activeIndex,
        toPosition: activeIndex, // Same position, different column
        fromColumnId: activeTask.column_id,
        toColumnId: newColumnId,
        taskTitle: activeTask.title,
      });
    }
  }

  function onDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;
    console.log("Over = ", over);
    console.log("Active = ", active);
    // log active column
    console.log("Active column = ", active.data.current?.column, activeColumn);
    console.log("Over column = ", over.data.current?.column);
    // see if active is a column
    const isActiveAColumn = active.data.current?.type === "Column";
    const isOverAColumn = over.data.current?.type === "Column";
    if (isActiveAColumn && isOverAColumn) {
      console.log("Active is a column, returning");
      return;
    }

    const activeId = active.id;
    const overId = over.id;

    // If dragging over the same item, do nothing
    if (
      activeId === overId &&
      activeTask?.column_id === over.data.current?.task.column_id
    ) {
      console.log("Same item, returning");
      return;
    }
    if (!hasDraggableData(active) || !hasDraggableData(over)) {
      console.log("No draggable data, returning");
      return;
    }
    const activeData = active.data.current;
    const overData = over.data.current;

    // console.log('Active data:', activeData);
    // console.log('Over data:', overData);

    const isActiveATask = activeData?.type === "Task";
    const isOverATask = overData?.type === "Task";

    console.log("Is active a task:", isActiveATask);
    console.log("Is over a task:", isOverATask);

    // Only handle task reordering in onDragOver
    if (!isActiveATask) {
      console.log("Active is not a task, returning");
      return;
    }

    // Handle dropping a task over another task
    if (isActiveATask && isOverATask) {
      const activeIndex = tasks.findIndex((t) => t.id === activeId);
      const overIndex = tasks.findIndex((t) => t.id === overId);
      const activeTask = tasks[activeIndex];
      const overTask = tasks[overIndex];

      // console.log('=== TASK OVER TASK ===');
      // console.log('Active task:', activeTask);
      // console.log('Over task:', overTask);
      // console.log('Active index in tasks array:', activeIndex);
      // console.log('Over index in tasks array:', overIndex);
      // console.log('Active task status:', activeTask?.status);
      // console.log('Over task status:', overTask?.status);

      // Reorder tasks for visual feedback during drag
      // This is crucial for animations to work properly
      if (
        activeIndex !== overIndex &&
        activeTask.column_id === overTask.column_id
      ) {
        console.log(
          "Reordering tasks - moving from index",
          activeIndex,
          "to index",
          overIndex
        );

        const columnTasks = tasks.filter(
          (t) => t.column_id === activeTask.column_id
        );
        //const targetIndex = columnTasks.findIndex((t) => t.id === overId);
        // call calculateGapPosition, and set the position of the active task to the new position
        const newPosition = calculateGapPosition(
          columnTasks,
          activeTask.id,
          overIndex
        );
        console.log("New position:", newPosition);
        activeTask.position = newPosition;
        console.log("Active task = ", activeTask);
        console.log("Over task = ", overTask);
        console.log("Active index = ", activeIndex);
        console.log("Over index = ", overIndex);
        console.log("Tasks = ", tasks);
        //setTasks(arrayMove(tasks, activeIndex, overIndex));
      }

      // If tasks are in different columns, update the active task's status
      if (activeTask && overTask && activeTask.status !== overTask.status) {
        console.log(
          "********Task has moved to a different column and isover a task.",
          isOverATask
        );
        activeTask.status = overTask.status;
        activeTask.column_id = overTask.column_id;
        const columnTasks = tasks.filter(
          (t) => t.column_id === activeTask.column_id
        );
        const overIndex = overData.sortable.index;
        // get new position
        const newPosition = calculateGapPosition(
          columnTasks,
          activeTask.id,
          overIndex
        );
        activeTask.position = newPosition;
        // TODO: Update the task in the database
        console.log("Active task = ", activeTask);
        console.log("Over task = ", overTask);
        console.log("Active index = ", activeIndex);
        console.log("Over index = ", overIndex);
        console.log("Tasks = ", tasks);
        //setTasks(arrayMove(tasks, activeIndex, overIndex));
      }
    }

    // Handle dropping a task over a column
    if (isActiveATask && overData?.type === "Column") {
      console.log("Add Task to a new Column, ", overData.column.title);
      const activeIndex = tasks.findIndex((t) => t.id === activeId);
      const activeTask = tasks[activeIndex];
      const newColumnId = overId as ColumnId;

      if (activeTask && activeTask.column_id !== newColumnId) {
        console.log("Moving task to different column:", newColumnId);
        activeTask.status = newColumnId;
        // get the length of the tasks in the new column and get position of last task
        const previousTasks =
          tasks.filter((t) => t.column_id === newColumnId) || [];
        const newPosition =
        previousTasks[previousTasks.length - 1]?.position + 100 || 100;
        activeTask.column_id = newColumnId;

        // Move the task to the end of the new column for visual feedback
        const targetIndex = previousTasks.length; // Add to end of target column

        activeTask.position = newPosition;
        // TODO: Update the task in the database
        console.log("Active task = ", activeTask);
        console.log("targetIndex= ", targetIndex);
        console.log("Active index = ", activeIndex);
        console.log("Tasks = ", tasks);
        //setTasks(arrayMove(tasks, activeIndex, targetIndex)); // Just update the task properties, don't reorder
      }
    }
  }
}
