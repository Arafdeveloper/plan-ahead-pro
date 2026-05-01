import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Task } from "@/hooks/useTasksData";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  task: Task | null;
  onSave: (id: string, patch: Partial<Pick<Task, "title" | "platform" | "priority" | "due_date" | "notes">>) => Promise<any>;
}

export function EditTaskModal({ open, onOpenChange, task, onSave }: Props) {
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState<string>("facebook");
  const [priority, setPriority] = useState<string>("normal");
  const [dueDate, setDueDate] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && task) {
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
      due_date: dueDate || null, notes: notes.trim() || null,
    });
    setSaving(false);
    if (err) { toast.error("Failed to update"); return; }
    toast.success("Task updated");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#111327] border-[#1e2240] text-[#c4c9e8]">
        <DialogHeader>
          <DialogTitle className="text-[#e9d5ff]">Edit Task</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-[#8b92b8] text-xs">Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)}
              className="mt-1 bg-[#0d0f1a] border-[#1e2240] text-[#c4c9e8]" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-[#8b92b8] text-xs">Platform</Label>
              <Select value={platform} onValueChange={setPlatform}>
                <SelectTrigger className="mt-1 bg-[#0d0f1a] border-[#1e2240] text-[#c4c9e8]"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-[#111327] border-[#1e2240] text-[#c4c9e8]">
                  <SelectItem value="facebook">Facebook Ads</SelectItem>
                  <SelectItem value="google">Google Ads</SelectItem>
                  <SelectItem value="both">Both</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-[#8b92b8] text-xs">Priority</Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger className="mt-1 bg-[#0d0f1a] border-[#1e2240] text-[#c4c9e8]"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-[#111327] border-[#1e2240] text-[#c4c9e8]">
                  <SelectItem value="critical">Critical</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="normal">Normal</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label className="text-[#8b92b8] text-xs">Due Date</Label>
            <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)}
              className="mt-1 bg-[#0d0f1a] border-[#1e2240] text-[#c4c9e8]" />
          </div>
          <div>
            <Label className="text-[#8b92b8] text-xs">Notes</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)}
              className="mt-1 bg-[#0d0f1a] border-[#1e2240] text-[#c4c9e8]" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} className="text-[#8b92b8]">Cancel</Button>
          <Button onClick={handleSave} disabled={saving}
            style={{ background: "#7c3aed", color: "#fff", boxShadow: "0 2px 8px rgba(124,58,237,0.3)" }}>
            {saving ? "Saving…" : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
