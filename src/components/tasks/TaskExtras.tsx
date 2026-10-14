import { useEffect, useState } from "react";
import { Check, Plus, Trash2, Play, Square, Clock, Pencil, X, AlertTriangle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import type { Subtask, TaskTemplate, PersonalTask } from "@/hooks/useTaskExtras";
import { PERSONAL_CATEGORIES } from "@/hooks/useTaskExtras";

type T = any; // page theme object

const fmtDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const dueShortcut = (k: "today" | "tomorrow" | "week") => {
  const d = new Date();
  if (k === "tomorrow") d.setDate(d.getDate() + 1);
  if (k === "week") d.setDate(d.getDate() + 7);
  return fmtDate(d);
};

export function DueShortcuts({ onPick }: { onPick: (d: string) => void }) {
  return (
    <div className="mt-1 flex gap-1">
      {([["today", "Today"], ["tomorrow", "Tomorrow"], ["week", "Next week"]] as const).map(([k, l]) => (
        <button key={k} type="button" onClick={() => onPick(dueShortcut(k))}
          className="rounded-md border border-[#7c3aed]/40 px-2 py-0.5 text-[10px] text-[#a78bfa] hover:bg-[#7c3aed]/15">{l}</button>
      ))}
    </div>
  );
}

export function RecurrenceSelect({ value, onChange, triggerClass, contentClass }: { value: string; onChange: (v: string) => void; triggerClass?: string; contentClass?: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={triggerClass}><SelectValue /></SelectTrigger>
      <SelectContent className={contentClass}>
        <SelectItem value="none">Does not repeat</SelectItem>
        <SelectItem value="daily">Daily</SelectItem>
        <SelectItem value="weekly">Weekly</SelectItem>
        <SelectItem value="monthly">Monthly</SelectItem>
      </SelectContent>
    </Select>
  );
}

function Linkified({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return (
    <span className="whitespace-pre-wrap break-words">
      {parts.map((p, i) => /^https?:\/\//.test(p)
        ? <a key={i} href={p} target="_blank" rel="noreferrer" className="text-[#7c3aed] underline" onClick={e => e.stopPropagation()}>{p}</a>
        : <span key={i}>{p}</span>)}
    </span>
  );
}

export function formatMinutes(m: number) {
  const h = Math.floor(m / 60), mm = m % 60;
  return h ? `${h}h ${mm}m` : `${mm}m`;
}

/** Expanded body for any task card. */
export function TaskDetails({ theme, taskId, parentType, notes, createdAt, minutes, subtasks,
  onSaveNotes, onAddSubtask, onToggleSubtask, onDeleteSubtask, onAddMinutes, onEdit, onDelete }: {
  theme: T; taskId: string; parentType: "client" | "personal"; notes: string | null; createdAt: string; minutes: number;
  subtasks: Subtask[];
  onSaveNotes: (n: string | null) => void;
  onAddSubtask: (title: string) => void; onToggleSubtask: (s: Subtask) => void; onDeleteSubtask: (id: string) => void;
  onAddMinutes: (m: number) => void; onEdit: () => void; onDelete: () => void;
}) {
  const [draft, setDraft] = useState(notes ?? "");
  const [editingNotes, setEditingNotes] = useState(false);
  const [newSub, setNewSub] = useState("");
  const [manual, setManual] = useState("");
  const timerKey = `adliq_timer_${taskId}`;
  const [startedAt, setStartedAt] = useState<number | null>(() => Number(localStorage.getItem(timerKey)) || null);
  const [, tick] = useState(0);

  useEffect(() => { setDraft(notes ?? ""); }, [notes]);
  useEffect(() => {
    if (!startedAt) return;
    const i = setInterval(() => tick(x => x + 1), 1000);
    return () => clearInterval(i);
  }, [startedAt]);

  const startStop = () => {
    if (startedAt) {
      const mins = Math.max(1, Math.round((Date.now() - startedAt) / 60000));
      localStorage.removeItem(timerKey); setStartedAt(null);
      onAddMinutes(mins); toast.success(`Logged ${formatMinutes(mins)}`);
    } else {
      const now = Date.now(); localStorage.setItem(timerKey, String(now)); setStartedAt(now);
    }
  };
  const elapsed = startedAt ? Math.floor((Date.now() - startedAt) / 1000) : 0;
  const box = { background: theme.page, border: `1px solid ${theme.divider}`, color: theme.primaryText };

  return (
    <div className="mt-3 space-y-3 animate-in fade-in slide-in-from-top-1 duration-200" onClick={e => e.stopPropagation()}>
      {/* Notes */}
      <div>
        {editingNotes || draft ? (
          editingNotes ? (
            <textarea autoFocus value={draft} onChange={e => setDraft(e.target.value)} placeholder="Add notes..."
              onBlur={() => { setEditingNotes(false); if ((notes ?? "") !== draft) onSaveNotes(draft.trim() || null); }}
              className="w-full min-h-[70px] rounded-lg p-2 text-[12px] outline-none" style={box} />
          ) : (
            <div className="rounded-lg p-2 text-[12px] cursor-text" style={box} onClick={() => setEditingNotes(true)}>
              <Linkified text={draft} />
            </div>
          )
        ) : (
          <button className="text-[11px] opacity-60 hover:opacity-100" style={{ color: theme.subtleText }} onClick={() => setEditingNotes(true)}>+ Add note</button>
        )}
      </div>

      {/* Subtasks */}
      <div>
        <div className="text-[10px] uppercase tracking-wider font-semibold mb-1" style={{ color: theme.mutedText }}>
          Checklist {subtasks.length > 0 && `· ${subtasks.filter(s => s.done).length}/${subtasks.length}`}
        </div>
        {subtasks.map(s => (
          <div key={s.id} className="group/sub flex items-center gap-2 py-0.5">
            <button onClick={() => onToggleSubtask(s)} className="flex h-[14px] w-[14px] items-center justify-center rounded-[4px]"
              style={s.done ? { background: theme.checkDoneBg, color: "#fff" } : { border: `1.5px solid ${theme.checkboxBorder}` }}>
              {s.done && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
            </button>
            <span className="flex-1 text-[12px]" style={{ color: s.done ? theme.taskTitleDone : theme.taskTitle, textDecoration: s.done ? "line-through" : "none" }}>{s.title}</span>
            <button onClick={() => onDeleteSubtask(s.id)} className="opacity-0 group-hover/sub:opacity-100" style={{ color: theme.subtleText }}><X className="h-3 w-3" /></button>
          </div>
        ))}
        <input value={newSub} onChange={e => setNewSub(e.target.value)} placeholder="+ Add step, press Enter"
          onKeyDown={e => { if (e.key === "Enter" && newSub.trim()) { onAddSubtask(newSub.trim()); setNewSub(""); } }}
          className="mt-1 w-full rounded-md px-2 py-1 text-[11px] outline-none" style={box} />
      </div>

      {/* Time */}
      <div className="flex flex-wrap items-center gap-2 text-[11px]" style={{ color: theme.subtleText }}>
        <Clock className="h-3.5 w-3.5" /> {formatMinutes(minutes)} logged
        <button onClick={startStop} className="flex items-center gap-1 rounded-md px-2 py-0.5 font-medium"
          style={{ background: startedAt ? "rgba(220,38,38,0.15)" : "rgba(124,58,237,0.15)", color: startedAt ? "#f87171" : "#a78bfa" }}>
          {startedAt ? <><Square className="h-3 w-3" /> Stop {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}</> : <><Play className="h-3 w-3" /> Start timer</>}
        </button>
        <input value={manual} onChange={e => setManual(e.target.value.replace(/\D/g, ""))} placeholder="min"
          onKeyDown={e => { if (e.key === "Enter" && Number(manual) > 0) { onAddMinutes(Number(manual)); setManual(""); } }}
          className="w-14 rounded-md px-2 py-0.5 outline-none" style={box} />
        <span className="opacity-60">Enter to add</span>
      </div>

      <div className="flex items-center justify-between text-[10px]" style={{ color: theme.subtleText }}>
        <span>Created {new Date(createdAt).toLocaleDateString()}</span>
        <div className="flex gap-2">
          <button onClick={onEdit} className="flex items-center gap-1 hover:underline"><Pencil className="h-3 w-3" /> Edit</button>
          <button onClick={onDelete} className="flex items-center gap-1 text-red-500 hover:underline"><Trash2 className="h-3 w-3" /> Delete</button>
        </div>
      </div>
    </div>
  );
}

export function QuickAddTask({ theme, onAdd, placeholder = "+ Quick add task — press Enter" }: { theme: T; onAdd: (title: string) => Promise<any> | void; placeholder?: string }) {
  const [v, setV] = useState("");
  return (
    <input value={v} onChange={e => setV(e.target.value)} placeholder={placeholder}
      onKeyDown={async e => { if (e.key === "Enter" && v.trim()) { const t = v.trim(); setV(""); await onAdd(t); } }}
      className="w-full rounded-[10px] px-3 py-2 text-[12px] outline-none transition-colors focus:border-[#7c3aed]"
      style={{ background: theme.panel, border: `1.5px dashed ${theme.addBtnBorder}`, color: theme.primaryText }} />
  );
}

export function OverdueSummary({ theme, overdue, today, onOpenToday, onDismiss }: { theme: T; overdue: number; today: number; onOpenToday: () => void; onDismiss: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-[12px] px-4 py-3 animate-in fade-in slide-in-from-top-2 duration-300"
      style={{ background: theme.overdueBg, border: `1.5px solid ${theme.overdueBorder}` }}>
      <AlertTriangle className="h-4 w-4 shrink-0" style={{ color: theme.overdueDue }} />
      <div className="flex-1 text-[12px]" style={{ color: theme.primaryText }}>
        Good morning! <b style={{ color: theme.overdueDue }}>{overdue} overdue</b> and <b>{today} due today</b>.
      </div>
      <button onClick={onOpenToday} className="rounded-md px-2.5 py-1 text-[11px] font-semibold" style={{ background: "#7c3aed", color: "#fff" }}>Open Today</button>
      <button onClick={onDismiss} style={{ color: theme.subtleText }}><X className="h-4 w-4" /></button>
    </div>
  );
}

const dlg = "bg-[#111327] border-[#1e2240] text-[#c4c9e8]";
const fld = "mt-1 bg-[#0d0f1a] border-[#1e2240] text-[#c4c9e8]";

export function TemplateDialog({ open, onOpenChange, templates, clientName, onApply, onSave, onDelete }: {
  open: boolean; onOpenChange: (v: boolean) => void; templates: TaskTemplate[]; clientName: string;
  onApply: (t: TaskTemplate) => Promise<any>; onSave: (name: string, items: string[]) => Promise<any>; onDelete: (id: string) => void;
}) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [items, setItems] = useState("");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={dlg}>
        <DialogHeader><DialogTitle className="text-[#e9d5ff]">Task templates · {clientName}</DialogTitle></DialogHeader>
        {!creating ? (
          <div className="space-y-2 max-h-[50vh] overflow-y-auto">
            {templates.map(t => (
              <div key={t.id} className="rounded-lg border border-[#1e2240] p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-[#e9d5ff]">{t.name}</div>
                  <div className="flex gap-1">
                    {!t.builtin && <Button size="sm" variant="ghost" className="text-red-400" onClick={() => onDelete(t.id)}><Trash2 className="h-3.5 w-3.5" /></Button>}
                    <Button size="sm" style={{ background: "#7c3aed", color: "#fff" }}
                      onClick={async () => { const e = await onApply(t); if (e) toast.error("Failed"); else { toast.success(`${t.items.length} tasks added`); onOpenChange(false); } }}>
                      Apply
                    </Button>
                  </div>
                </div>
                <div className="mt-1 text-[11px] text-[#8b92b8]">{t.items.join(" · ")}</div>
              </div>
            ))}
            <Button variant="ghost" className="w-full text-[#a78bfa]" onClick={() => setCreating(true)}><Plus className="h-4 w-4 mr-1" /> New template</Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div><Label className="text-xs text-[#8b92b8]">Name</Label><Input value={name} onChange={e => setName(e.target.value)} className={fld} /></div>
            <div><Label className="text-xs text-[#8b92b8]">Tasks (one per line)</Label><Textarea rows={6} value={items} onChange={e => setItems(e.target.value)} className={fld} /></div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setCreating(false)}>Back</Button>
              <Button style={{ background: "#7c3aed", color: "#fff" }} onClick={async () => {
                const list = items.split("\n").map(s => s.trim()).filter(Boolean);
                if (!name.trim() || !list.length) { toast.error("Name and at least one task required"); return; }
                await onSave(name.trim(), list); setName(""); setItems(""); setCreating(false);
              }}>Save template</Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function PersonalTaskModal({ open, onOpenChange, task, onSave }: {
  open: boolean; onOpenChange: (v: boolean) => void; task: PersonalTask | null;
  onSave: (input: Partial<PersonalTask> & { title: string }) => Promise<any>;
}) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("other");
  const [priority, setPriority] = useState("normal");
  const [due, setDue] = useState("");
  const [notes, setNotes] = useState("");
  const [rec, setRec] = useState("none");
  useEffect(() => {
    if (!open) return;
    setTitle(task?.title ?? ""); setCategory(task?.category ?? "other"); setPriority(task?.priority ?? "normal");
    setDue(task?.due_date ?? ""); setNotes(task?.notes ?? ""); setRec(task?.recurrence ?? "none");
  }, [open, task]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={dlg}>
        <DialogHeader><DialogTitle className="text-[#e9d5ff]">{task ? "Edit personal task" : "Add personal task"}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label className="text-xs text-[#8b92b8]">Title</Label><Input value={title} onChange={e => setTitle(e.target.value)} className={fld} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs text-[#8b92b8]">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className={fld}><SelectValue /></SelectTrigger>
                <SelectContent className={dlg}>{PERSONAL_CATEGORIES.map(c => <SelectItem key={c} value={c} className="capitalize">{c[0].toUpperCase() + c.slice(1)}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label className="text-xs text-[#8b92b8]">Priority</Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger className={fld}><SelectValue /></SelectTrigger>
                <SelectContent className={dlg}>
                  <SelectItem value="critical">Critical</SelectItem><SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem><SelectItem value="normal">Normal</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs text-[#8b92b8]">Due date</Label>
              <Input type="date" value={due} onChange={e => setDue(e.target.value)} className={fld} /><DueShortcuts onPick={setDue} /></div>
            <div><Label className="text-xs text-[#8b92b8]">Repeat</Label><RecurrenceSelect value={rec} onChange={setRec} triggerClass={fld} contentClass={dlg} /></div>
          </div>
          <div><Label className="text-xs text-[#8b92b8]">Notes</Label><Textarea value={notes} onChange={e => setNotes(e.target.value)} className={fld} /></div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button style={{ background: "#7c3aed", color: "#fff" }} onClick={async () => {
            if (!title.trim()) { toast.error("Title required"); return; }
            const e = await onSave({ title: title.trim(), category, priority, due_date: due || null, notes: notes.trim() || null, recurrence: rec });
            if (e) toast.error("Failed to save"); else { toast.success("Saved"); onOpenChange(false); }
          }}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
