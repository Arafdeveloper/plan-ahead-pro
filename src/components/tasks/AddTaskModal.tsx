import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Client } from "@/hooks/useTasksData";
import { DueShortcuts, RecurrenceSelect } from "./TaskExtras";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  clients: Client[];
  defaultClientId?: string;
  onSave: (input: {
    client_id: string;
    title: string;
    platform: string | null;
    priority: string;
    due_date: string | null;
    assigned_to: string | null;
    notes: string | null;
    recurrence?: string;
  }) => Promise<any>;
}

export function AddTaskModal({ open, onOpenChange, clients, defaultClientId, onSave }: Props) {
  const [title, setTitle] = useState("");
  const [clientId, setClientId] = useState<string>(defaultClientId ?? "");
  const [platform, setPlatform] = useState<string>("facebook");
  const [priority, setPriority] = useState<string>("normal");
  const [dueDate, setDueDate] = useState<string>("");
  const [recurrence, setRecurrence] = useState("none");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && defaultClientId) setClientId(defaultClientId);
  }, [open, defaultClientId]);

  const reset = () => {
    setRecurrence("none"); setTitle(""); setPlatform("facebook"); setPriority("normal"); setDueDate(""); setNotes("");
  };

  const handleSave = async () => {
    if (!title.trim()) { toast.error("Task title required"); return; }
    if (!clientId) { toast.error("Select a client"); return; }
    setSaving(true);
    const err = await onSave({
      client_id: clientId,
      title: title.trim(),
      platform,
      priority,
      due_date: dueDate || null,
      assigned_to: null,
      notes: notes.trim() || null, recurrence,
    });
    setSaving(false);
    if (err) { toast.error("Failed to save"); return; }
    toast.success("Task added");
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-popover border-border text-popover-foreground">
        <DialogHeader>
          <DialogTitle className="text-foreground">Add Task</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <Label className="text-muted-foreground text-xs">Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)}
              className="mt-1 bg-background border-border text-foreground" placeholder="Optimize cold audience…" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-muted-foreground text-xs">Client</Label>
              <Select value={clientId} onValueChange={setClientId}>
                <SelectTrigger className="mt-1 bg-background border-border text-foreground">
                  <SelectValue placeholder="Select client" />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border text-popover-foreground">
                  {clients.map(c => (
                    <SelectItem key={c.id} value={c.id}>
                      <span className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />
                        {c.name}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-muted-foreground text-xs">Platform</Label>
              <Select value={platform} onValueChange={setPlatform}>
                <SelectTrigger className="mt-1 bg-background border-border text-foreground">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border text-popover-foreground">
                  <SelectItem value="facebook">Facebook Ads</SelectItem>
                  <SelectItem value="google">Google Ads</SelectItem>
                  <SelectItem value="both">Both</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-muted-foreground text-xs">Priority</Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger className="mt-1 bg-background border-border text-foreground">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border text-popover-foreground">
                  <SelectItem value="critical">Critical</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="normal">Normal</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-muted-foreground text-xs">Due Date</Label>
              <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)}
                className="mt-1 bg-background border-border text-foreground" />
            </div>
          </div>

          <DueShortcuts onPick={setDueDate} />
          <div><Label className="text-xs text-muted-foreground">Repeat</Label><RecurrenceSelect value={recurrence} onChange={setRecurrence} /></div>
          <div>
            <Label className="text-muted-foreground text-xs">Notes</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)}
              className="mt-1 bg-background border-border text-foreground" placeholder="Optional context…" />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} className="text-muted-foreground">Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Saving…" : "Save Task"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
