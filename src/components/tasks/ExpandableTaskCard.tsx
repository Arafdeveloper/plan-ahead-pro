import { useState } from "react";
import { ChevronDown, FileText, Repeat, GripVertical } from "lucide-react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { TaskDetails } from "./TaskExtras";
import type { Task } from "@/hooks/useTasksData";
import type { PersonalTask, Subtask } from "@/hooks/useTaskExtras";
import { taskSection } from "@/lib/task-utils";

export function ExpandableTaskCard({ task, parentType, label, subtasks, onToggle, onEdit, onDelete, onSaveNotes, onAddSubtask, onToggleSubtask, onDeleteSubtask, onAddMinutes }: {
  task: Task | PersonalTask; parentType: "client" | "personal"; label?: string; subtasks: Subtask[];
  onToggle: () => void; onEdit: () => void; onDelete: () => void;
  onSaveNotes: (notes: string | null) => Promise<unknown>;
  onAddSubtask: (title: string) => void; onToggleSubtask: (task: Subtask) => void; onDeleteSubtask: (id: string) => void;
  onAddMinutes: (minutes: number) => Promise<unknown>;
}) {
  const [expanded, setExpanded] = useState(false);
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: task.id });
  const done = task.status === "done";
  const section = taskSection(task);
  return (
    <article ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`mb-2 rounded-lg border border-l-2 bg-card p-3 ${section === "overdue" ? "border-l-destructive" : section === "today" ? "border-l-warning" : "border-l-primary/40"}`}>
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" className="h-7 w-6 shrink-0 text-muted-foreground" aria-label="Reorder task" title="Reorder task" {...attributes} {...listeners}><GripVertical /></Button>
        <Checkbox checked={done} onCheckedChange={onToggle} aria-label={`Complete ${task.title}`} />
        <Button variant="ghost" className="h-auto min-w-0 flex-1 justify-start whitespace-normal px-1 text-left" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>
          <span className={`break-words ${done ? "text-muted-foreground line-through" : "text-foreground"}`}>{task.title}</span>
        </Button>
        <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" aria-label={expanded ? "Collapse task" : "Expand task"} onClick={() => setExpanded(!expanded)}><ChevronDown className={expanded ? "rotate-180 transition-transform" : "transition-transform"} /></Button>
      </div>
      <div className="ml-12 mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        {label && <span>{label}</span>}
        <span className={task.priority === "high" || task.priority === "critical" ? "capitalize text-destructive" : "capitalize"}>{task.priority}</span>
        {task.due_date && <time className={section === "overdue" ? "text-destructive" : ""}>{task.due_date}</time>}
        {task.recurrence && task.recurrence !== "none" && <span className="flex items-center gap-1"><Repeat className="h-3 w-3" />{task.recurrence}</span>}
        {task.notes && <FileText className="h-3 w-3" aria-label="Has notes" />}
        {subtasks.length > 0 && <span>{subtasks.filter(s => s.done).length}/{subtasks.length}</span>}
      </div>
      {expanded && <TaskDetails taskId={task.id} parentType={parentType} notes={task.notes} createdAt={task.created_at} minutes={task.time_spent_minutes ?? 0} subtasks={subtasks} onSaveNotes={onSaveNotes} onAddSubtask={onAddSubtask} onToggleSubtask={onToggleSubtask} onDeleteSubtask={onDeleteSubtask} onAddMinutes={onAddMinutes} onEdit={onEdit} onDelete={onDelete} />}
    </article>
  );
}