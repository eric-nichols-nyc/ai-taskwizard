//import { Heading } from '@/components/ui/heading';
import { KanbanBoard } from "./kanban-board";
import NewTaskDialog from "./new-task-dialog";

// get the user from the database
import { useAuth } from "@turbo-with-tailwind-v4/database";
// get user kanban board from the database
import {useKanbanBoardState} from "../../hooks/use-kanban-board";
import { Task } from "@turbo-with-tailwind-v4/database/types";
export default function KanbanViewPage() {
  const { user } = useAuth();
  const { board, columns, tasks, isLoading, error,updateTask  } = useKanbanBoardState();

  const handleUpdateTask = (task: Task) => {
    console.log("**********handleUpdateTask = ", task);
    updateTask(task);
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading your kanban board...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-red-600">Error loading kanban board: {error.message}</p>
        </div>
      </div>
    );
  }

  if (!board) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-gray-600">No kanban board found.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {user ? (
        <div>
          <div className="flex items-start justify-between">
            <NewTaskDialog />
          </div>
          <KanbanBoard board={board} columns={columns} tasks={tasks} updateTask={handleUpdateTask} />
        </div>
      ) : (
        <div>No user</div>
      )}
    </div>
  );
}
