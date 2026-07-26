import { useMemo, useState } from "react";
import { DndContext, DragEndEvent, PointerSensor, useSensor, useSensors, useDroppable, useDraggable } from "@dnd-kit/core";
import { Plus, LayoutGrid, List as ListIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MemberAvatar } from "@/components/team/MemberAvatar";
import { useTeamTasks, useTaskThread, type TeamTask } from "@/hooks/useTeamTasks";
import { useTeamMembers } from "@/hooks/useTeamMembers";
import { useClientsList } from "@/hooks/useClientsList";
import { usePermissions } from "@/hooks/usePermissions";
import { TASK_PRIORITIES, TASK_STATUSES, TASK_TYPES, priorityTone } from "@/lib/team-utils";
import { format } from "date-fns";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

function TaskChip({ task, members, onOpen }: { task: TeamTask; members: any[]; onOpen: () => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: task.id });
  const done = task.checklist.filter((c) => c.done).length;
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      style={transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined}
      className={cn("cursor-grab rounded-md border border-border bg-card p-3 shadow-sm", isDragging && "opacity-50")}
    >
      <button onClick={onOpen} className="block w-full text-left text-sm font-medium hover:text-primary">
        {task.title}
      </button>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <Badge variant="outline" className={priorityTone(task.priority)}>{task.priority}</Badge>
        {task.due_date && <span className="text-[11px] text-muted-foreground">{format(new Date(task.due_date), "d MMM")}</span>}
      </div>
      {task.checklist.length > 0 && (
        <p className="mt-2 text-[11px] text-muted-foreground">{done}/{task.checklist.length} subtasks</p>
      )}
      <div className="mt-2 flex -space-x-2">
        {task.assignee_ids.slice(0, 3).map((id) => {
          const m = members.find((x) => x.id === id);
          return m ? <MemberAvatar key={id} name={m.full_name} avatarUrl={m.avatar_url} size={22} /> : null;
        })}
      </div>
    </div>
  );
}

function Column({ status, children, count }: { status: string; children: React.ReactNode; count: number }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <div ref={setNodeRef} className={cn("flex w-72 shrink-0 flex-col rounded-lg border border-border bg-muted/40 p-3", isOver && "ring-2 ring-primary")}>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold">{status}</h3>
        <Badge variant="secondary">{count}</Badge>
      </div>
      <div className="flex flex-col gap-2">{children}</div>
    </div>
  );
}

export default function TeamTasks() {
  const { workspaceId, tasks, loading, addTask, updateTask, moveTask, deleteTask } = useTeamTasks();
  const { members } = useTeamMembers();
  const clients = useClientsList();
  const { me } = usePermissions();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const [sheetOpen, setSheetOpen] = useState(false);
  const [openTask, setOpenTask] = useState<TeamTask | null>(null);
  const [comment, setComment] = useState("");
  const { comments, activity, addComment } = useTaskThread(openTask?.id ?? null, workspaceId);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [clientId, setClientId] = useState("none");
  const [priority, setPriority] = useState("Medium");
  const [type, setType] = useState("none");
  const [dueDate, setDueDate] = useState("");
  const [assignees, setAssignees] = useState<string[]>([]);
  const [checkText, setCheckText] = useState("");
  const [checklist, setChecklist] = useState<{ id: string; text: string; done: boolean }[]>([]);

  const grouped = useMemo(
    () => TASK_STATUSES.map((s) => ({ status: s, items: tasks.filter((t) => t.status === s) })),
    [tasks]
  );

  const onDragEnd = (e: DragEndEvent) => {
    const status = e.over?.id as string | undefined;
    if (!status || !TASK_STATUSES.includes(status as any)) return;
    moveTask(String(e.active.id), status, me?.full_name);
  };

  const submit = async () => {
    if (!title.trim()) return toast.error("Title is required");
    const { error } = await addTask({
      title: title.trim(),
      description: description.trim() || null,
      client_id: clientId === "none" ? null : clientId,
      priority,
      type: type === "none" ? null : type,
      due_date: dueDate ? new Date(dueDate).toISOString() : null,
      assignee_ids: assignees,
      checklist,
    });
    if (error) return toast.error("Could not create task");
    toast.success("Task created");
    setTitle(""); setDescription(""); setChecklist([]); setAssignees([]); setDueDate("");
    setSheetOpen(false);
  };

  const current = openTask ? tasks.find((t) => t.id === openTask.id) ?? openTask : null;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Team Tasks</h1>
          <p className="text-sm text-muted-foreground">Drag cards between stages to update status.</p>
        </div>
        <Button onClick={() => setSheetOpen(true)}><Plus className="mr-2 h-4 w-4" /> New task</Button>
      </header>

      <Tabs defaultValue="board">
        <TabsList>
          <TabsTrigger value="board"><LayoutGrid className="mr-2 h-4 w-4" /> Board</TabsTrigger>
          <TabsTrigger value="list"><ListIcon className="mr-2 h-4 w-4" /> List</TabsTrigger>
        </TabsList>

        <TabsContent value="board" className="mt-4">
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading tasks…</p>
          ) : (
            <DndContext sensors={sensors} onDragEnd={onDragEnd}>
              <div className="flex gap-4 overflow-x-auto pb-4">
                {grouped.map((g) => (
                  <Column key={g.status} status={g.status} count={g.items.length}>
                    {g.items.map((t) => (
                      <TaskChip key={t.id} task={t} members={members} onOpen={() => setOpenTask(t)} />
                    ))}
                    {g.items.length === 0 && <p className="py-6 text-center text-xs text-muted-foreground">Nothing here</p>}
                  </Column>
                ))}
              </div>
            </DndContext>
          )}
        </TabsContent>

        <TabsContent value="list" className="mt-4">
          <Card className="divide-y divide-border">
            {tasks.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">No tasks yet.</p>}
            {tasks.map((t) => (
              <div key={t.id} className="flex flex-wrap items-center gap-3 p-3">
                <button onClick={() => setOpenTask(t)} className="min-w-0 flex-1 truncate text-left text-sm font-medium hover:text-primary">
                  {t.title}
                </button>
                <Badge variant="outline" className={priorityTone(t.priority)}>{t.priority}</Badge>
                <Badge variant="secondary">{t.status}</Badge>
                {t.due_date && <span className="text-xs text-muted-foreground">{format(new Date(t.due_date), "d MMM")}</span>}
              </div>
            ))}
          </Card>
        </TabsContent>
      </Tabs>

      {/* New task */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="flex w-full flex-col sm:max-w-md">
          <SheetHeader><SheetTitle>New task</SheetTitle></SheetHeader>
          <ScrollArea className="-mx-6 flex-1 px-6">
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="tt-title">Title</Label>
                <Input id="tt-title" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tt-desc">Description</Label>
                <Textarea id="tt-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Priority</Label>
                  <Select value={priority} onValueChange={setPriority}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{TASK_PRIORITIES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Type</Label>
                  <Select value={type} onValueChange={setType}>
                    <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {TASK_TYPES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Client</Label>
                  <Select value={clientId} onValueChange={setClientId}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No client</SelectItem>
                      {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tt-due">Due date</Label>
                  <Input id="tt-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Assignees</Label>
                <div className="grid max-h-40 gap-2 overflow-auto rounded-md border border-border p-3">
                  {members.length === 0 && <p className="text-xs text-muted-foreground">Invite members first.</p>}
                  {members.map((m) => (
                    <label key={m.id} className="flex cursor-pointer items-center gap-2 text-sm">
                      <Checkbox
                        checked={assignees.includes(m.id)}
                        onCheckedChange={() =>
                          setAssignees((prev) => (prev.includes(m.id) ? prev.filter((x) => x !== m.id) : [...prev, m.id]))
                        }
                      />
                      {m.full_name}
                    </label>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Checklist</Label>
                <div className="flex gap-2">
                  <Input value={checkText} onChange={(e) => setCheckText(e.target.value)} placeholder="Add a subtask" />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      if (!checkText.trim()) return;
                      setChecklist((p) => [...p, { id: crypto.randomUUID(), text: checkText.trim(), done: false }]);
                      setCheckText("");
                    }}
                  >
                    Add
                  </Button>
                </div>
                {checklist.map((c) => (
                  <p key={c.id} className="text-sm text-muted-foreground">• {c.text}</p>
                ))}
              </div>
            </div>
          </ScrollArea>
          <SheetFooter>
            <Button variant="ghost" onClick={() => setSheetOpen(false)}>Cancel</Button>
            <Button onClick={submit}>Create task</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Task detail */}
      <Dialog open={!!current} onOpenChange={(v) => !v && setOpenTask(null)}>
        <DialogContent className="max-h-[85vh] overflow-auto sm:max-w-2xl">
          {current && (
            <>
              <DialogHeader><DialogTitle>{current.title}</DialogTitle></DialogHeader>
              <div className="space-y-5">
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline" className={priorityTone(current.priority)}>{current.priority}</Badge>
                  <Badge variant="secondary">{current.status}</Badge>
                  {current.type && <Badge variant="outline">{current.type}</Badge>}
                </div>
                {current.description && <p className="text-sm text-muted-foreground">{current.description}</p>}

                {current.checklist.length > 0 && (
                  <div className="space-y-2">
                    <Progress value={(current.checklist.filter((c) => c.done).length / current.checklist.length) * 100} />
                    {current.checklist.map((c) => (
                      <label key={c.id} className="flex cursor-pointer items-center gap-2 text-sm">
                        <Checkbox
                          checked={c.done}
                          onCheckedChange={() =>
                            updateTask(current.id, {
                              checklist: current.checklist.map((x) => (x.id === c.id ? { ...x, done: !x.done } : x)),
                            })
                          }
                        />
                        <span className={c.done ? "line-through text-muted-foreground" : ""}>{c.text}</span>
                      </label>
                    ))}
                  </div>
                )}

                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select value={current.status} onValueChange={(v) => moveTask(current.id, v, me?.full_name)}>
                    <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
                    <SelectContent>{TASK_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <h3 className="text-sm font-semibold">Comments</h3>
                  {comments.map((c) => (
                    <div key={c.id} className="rounded-md border border-border p-2 text-sm">
                      <p className="text-xs text-muted-foreground">{c.author_name ?? "Someone"} · {format(new Date(c.created_at), "d MMM HH:mm")}</p>
                      <p>{c.comment}</p>
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <Input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Write a comment…" />
                    <Button
                      onClick={async () => {
                        if (!comment.trim()) return;
                        await addComment(comment.trim(), me?.full_name ?? "You", me?.id);
                        setComment("");
                      }}
                    >
                      Post
                    </Button>
                  </div>
                </div>

                <div className="space-y-1">
                  <h3 className="text-sm font-semibold">Activity</h3>
                  {activity.length === 0 && <p className="text-xs text-muted-foreground">No activity yet.</p>}
                  {activity.map((a) => (
                    <p key={a.id} className="text-xs text-muted-foreground">
                      {a.actor_name ?? "Someone"} changed {a.action} {a.from_value} → {a.to_value} · {format(new Date(a.created_at), "d MMM HH:mm")}
                    </p>
                  ))}
                </div>

                <div className="flex justify-end">
                  <Button
                    variant="destructive"
                    onClick={async () => {
                      await deleteTask(current.id);
                      setOpenTask(null);
                      toast.success("Task deleted");
                    }}
                  >
                    Delete task
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
