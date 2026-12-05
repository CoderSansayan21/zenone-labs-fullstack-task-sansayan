import type { Task, TaskStatus } from "@/lib/types/api";
import { TaskCard } from "./task-card";

export function TaskList({ tasks, pendingId, onEdit, onDelete, onStatusChange }: { tasks: Task[]; pendingId: string | null; onEdit: (task: Task) => void; onDelete: (task: Task) => void; onStatusChange: (task: Task, status: TaskStatus) => void }) {
  return <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">{tasks.map((task) => <TaskCard key={task.id} task={task} pending={pendingId === task.id} onEdit={() => onEdit(task)} onDelete={() => onDelete(task)} onStatusChange={(status) => onStatusChange(task, status)} />)}</div>;
}
