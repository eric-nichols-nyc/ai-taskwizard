import { create } from 'zustand';
// import { v4 as uuid } from 'uuid';
import { UniqueIdentifier } from '@dnd-kit/core';
// import { Column } from '../components/board-column';
type Column = {
  id: string;
  title: string;
}
const defaultCols = [
  {
    id: 'col-todo',
    title: 'Todo'
  },
  {
    id: 'col-in-progress',
    title: 'In Progress'
  },
  {
    id: 'col-done',
    title: 'Done'
  }
] satisfies Column[];

export type Status = (typeof defaultCols)[number]['id'];

export type ColumnId = (typeof defaultCols)[number]['id'];

export type Task = {
  id: string;
  title: string;
  description?: string;
  status: Status;
  position: number;
  column_id: UniqueIdentifier;
  index: number; // Index of the task within its column
};

export type State = {
  tasks: Task[];
  columns: Column[];
  draggedTask: string | null;
};

// We need to create the initial tasks after the columns are defined
// so we can use the actual column IDs
const createInitialTasks = (): Task[] => {
  const todoCol = defaultCols[0];
  const inProgressCol = defaultCols[1];
  // const doneCol = defaultCols[2];

  return [
    {
      id: 'task1',
      status: todoCol.id as Status,
      title: 'Project initiation and planning',
      position: 100,
      column_id: todoCol.id,
      index: 0
    },
    {
      id: 'task2',
      status: todoCol.id as Status,
      title: 'Gather requirements from stakeholders',
      position: 200,
      column_id: todoCol.id,
      index: 1
    },
    {
      id: 'task3',
      status: todoCol.id as Status,
      title: 'Design system architecture',
      position: 300,
      column_id: todoCol.id,
      index: 2
    },
    {
      id: 'task4',
      status: todoCol.id as Status,
      title: 'Set up development environment',
      position: 400,
      column_id: todoCol.id,
      index: 3
    },
    {
      id: 'task5',
      status: todoCol.id as Status,
      title: 'Set up development environment',
      position: 500,
      column_id: todoCol.id,
      index: 4
    },
    {
      id: 'task6',
      status: inProgressCol.id as Status,
      title: 'Set up development environment',
      position: 100,
      column_id: inProgressCol.id,
      index: 0
    }
  ];
};

const initialTasks = createInitialTasks();

// Helper function to recalculate indices for all tasks
const recalculateIndices = (tasks: Task[]): Task[] => {
  const tasksByColumn = new Map<UniqueIdentifier, Task[]>();

  // Group tasks by column
  tasks.forEach(task => {
    if (!tasksByColumn.has(task.column_id)) {
      tasksByColumn.set(task.column_id, []);
    }
    tasksByColumn.get(task.column_id)!.push(task);
  });

  // Sort tasks in each column by position and assign indices
  const updatedTasks: Task[] = [];
  tasksByColumn.forEach((columnTasks) => {
    const sortedTasks = columnTasks.sort((a, b) => a.position - b.position);
    sortedTasks.forEach((task, index) => {
      updatedTasks.push({
        ...task,
        index
      });
    });
  });

  return updatedTasks;
};

export type Actions = {
  addTask: (title: string, description?: string) => void;
  addCol: (title: string) => void;
  dragTask: (id: string | null) => void;
  removeTask: (title: string) => void;
  removeCol: (id: UniqueIdentifier) => void;
  setTasks: (updatedTask: Task[]) => void;
  setCols: (cols: Column[]) => void;
  updateCol: (id: UniqueIdentifier, newName: string) => void;
  resetStore: () => void;
};

export const useTaskStore = create<State & Actions>()((set) => ({
  tasks: initialTasks,
  columns: defaultCols,
  draggedTask: null,
  addTask: (title: string, description?: string) =>
    set((state) => {
      // Find the highest position in the first column and add 1
      const firstColumnId = state.columns[0]?.id;
      if (!firstColumnId) return state;

      const tasksInFirstColumn = state.tasks.filter(task => task.status === firstColumnId);
      const nextPosition = tasksInFirstColumn.length > 0
        ? Math.max(...tasksInFirstColumn.map(task => task.position)) + 1
        : 0;

      return {
        tasks: [
          ...state.tasks,
          {
            id: 'task-1',
            title,
            description,
            status: firstColumnId as Status,
            position: nextPosition,
            column_id: firstColumnId,
            index: tasksInFirstColumn.length
          }
        ]
      };
    }),
  updateCol: (id: UniqueIdentifier, newName: string) =>
    set((state) => ({
      columns: state.columns.map((col) =>
        col.id === id ? { ...col, title: newName } : col
      )
    })),
  addCol: (title: string) =>
    set((state) => ({
      columns: [
        ...state.columns,
        { title, id: 'col-1' }
      ]
    })),
  dragTask: (id: string | null) => set({ draggedTask: id }),
  removeTask: (id: string) =>
    set((state) => ({
      tasks: state.tasks.filter((task) => task.id !== id)
    })),
  removeCol: (id: UniqueIdentifier) =>
    set((state) => ({
      columns: state.columns.filter((col) => col.id !== id)
    })),
  setTasks: (newTasks: Task[]) => set({
    tasks: recalculateIndices(newTasks.sort((a, b) => a.position - b.position))
  }),
  setCols: (newCols: Column[]) => set({ columns: newCols }),
  resetStore: () => set({ tasks: initialTasks, columns: defaultCols, draggedTask: null })
}));
