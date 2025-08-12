//import { Heading } from '@/components/ui/heading';
import { KanbanBoard } from "./kanban-board";
import NewTaskDialog from "./new-task-dialog";
import { Button } from "@turbo-with-tailwind-v4/design-system/components/ui/button";
import { useTaskStore } from "../utils/store";
// get the user from the database
import { useAuth } from "@turbo-with-tailwind-v4/database";

export default function KanbanViewPage() {
  const resetStore = useTaskStore((state) => state.resetStore);
  const { user } = useAuth();
  console.log("user from useAuth = ", user);
  return (
    <div className="space-y-4">
      {user ? (
        <div>
          <div className="flex items-start justify-between">
            <NewTaskDialog />
            <Button variant="outline" onClick={resetStore} className="text-sm">
              Reset to Default
            </Button>
          </div>
          <KanbanBoard />
        </div>
      ) : (
        <div>No user</div>
      )}
    </div>
  );
}
