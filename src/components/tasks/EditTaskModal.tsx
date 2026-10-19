import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Task } from "@/hooks/useTasksData";
import { DueShortcuts, RecurrenceSelect } from "./TaskExtras";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  task: Task | null;
  onSave: (id: string, patch: Partial<Pick<Task, "title" | "platform" | "priority" | "due_date" | "notes" | "recurrence">>) => Promise<any>;
}

export function EditTaskModal({ open, onOpenChange, task, onSave }: Props) {
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState<string>("facebook");
  const [priority, setPriority] = useState<string>("normal");
  const [dueDate, setDueDate] = useState<string>("");
  const [recurrence, setRecurrence] = useState("none");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && task) {
      setRecurrence(task.recurrence ?? "none");
      setTitle(task.title);
      setPlatform(task.platform ?? "facebook");
      setPriority(task.priority);
      setDueDate(task.due_date ?? "");
      setNotes(task.notes ?? "");
    }
  }, [open, task]);

  const handleSave = async () => {
    if (!task) return;
    if (!title.trim()) { toast.error("Title required"); return; }
    setSaving(true);
    const err = await onSave(task.id, {
      title: title.trim(), platform, priority,
      due_date: dueDate || null, notes: notes.trim() || null, recurrence,
    });
    setSaving(false);
    if (err) { toast.error("Failed to update"); return; }
    toast.success("Task updated");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-popover border-border text-popover-foreground">
        <DialogHeader>
          <DialogTitle className="text-foreground">Edit Task</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-muted-foreground text-xs">Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)}
              className="mt-1 bg-background border-border text-foreground" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-muted-foreground text-xs">Platform</Label>
              <Select value={platform} onValueChange={setPlatform}>
                <SelectTrigger className="mt-1 bg-background border-border text-foreground"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-popover border-border text-popover-foreground">
                  <SelectItem value="facebook">Facebook Ads</SelectItem>
                  <SelectItem value="google">Google Ads</SelectItem>
                  <SelectItem value="both">Both</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-muted-foreground text-xs">Priority</Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger className="mt-1 bg-background border-border text-foreground"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-popover border-border text-popover-foreground">
                  <SelectItem value="critical">Critical</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="normal">Normal</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label className="text-muted-foreground text-xs">Due Date</Label>
            <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)}
              className="mt-1 bg-background border-border text-foreground" />
          </div>
          <DueShortcuts onPick={setDueDate} />
          <div><Label className="text-xs text-muted-foreground">Repeat</Label><RecurrenceSelect value={recurrence} onChange={setRecurrence} /></div>
          <div>
            <Label className="text-muted-foreground text-xs">Notes</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)}
              className="mt-1 bg-background border-border text-foreground" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} className="text-muted-foreground">Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Saving…" : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
