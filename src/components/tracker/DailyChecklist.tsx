import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Minus, Flame, Clock, ChevronDown, ChevronUp, Save, Trash2 } from "lucide-react";
import { useDailyActions, type DailyActionItem } from "@/hooks/useDailyActions";
import type { PersonalGoal } from "@/hooks/usePersonalGoals";
import { useEffect, useState } from "react";
import { toast } from "sonner";


const catColors: Record<string, string> = {
  outreach: "#e94560", content: "#7c3aed", branding: "#0891b2",
  learning: "#16a34a", admin: "#d97706",
};

export function DailyChecklist({ goal }: { goal: PersonalGoal }) {
  const { items, toggleDone, incrementCount, logActuals, ensureTodayItems, addManualTask, deleteItem } = useDailyActions(goal.id);
  const [newTitle, setNewTitle] = useState("");
  const [newMins, setNewMins] = useState("");


  useEffect(() => {
    if (items.length === 0 && goal.ai_plan?.dailyActions?.length) {
      ensureTodayItems(goal.ai_plan.dailyActions, goal.workspace_id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goal.id, items.length]);

  const doneCount = items.filter(i => i.done).length;
  const pct = items.length ? Math.round((doneCount / items.length) * 100) : 0;
  const totalMin = items.reduce((s, i) => s + i.est_minutes, 0);
  const actualMin = items.reduce((s, i) => s + (i.actual_minutes || 0), 0);

  return (
    <Card className="bg-[#111327] border-[#1e2240] p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-[#e9d5ff] font-semibold flex items-center gap-2">
            <Flame className="h-4 w-4 text-[#f97316]" /> Today's Actions
          </h3>
          <p className="text-xs text-[#8b92b8] mt-1">
            {doneCount}/{items.length} done · {pct}% · <Clock className="inline h-3 w-3" /> {actualMin}/{totalMin} min logged
          </p>
        </div>
        <div className="w-24 h-2 rounded-full bg-[#0d0f1a] overflow-hidden">
          <div className="h-full transition-all" style={{ width: `${pct}%`, background: "#7c3aed" }} />
        </div>
      </div>

      <div className="space-y-2">
        {items.map(item => (
          <ActionRow key={item.id} item={item} onToggle={() => toggleDone(item)}
            onInc={() => incrementCount(item, 1)} onDec={() => incrementCount(item, -1)}
            onDelete={() => deleteItem(item.id)}
            onLog={(u) => logActuals(item, u).then(() => toast.success("Logged"))} />
        ))}
        {items.length === 0 && (
          <p className="text-sm text-[#8b92b8] text-center py-6">No actions for today yet. Add one below.</p>
        )}
      </div>

      <div className="mt-4 pt-4 border-t border-[#1e2240] flex gap-2 items-end">
        <div className="flex-1">
          <label className="text-[10px] uppercase text-[#8b92b8]">Add manual task</label>
          <Input value={newTitle} onChange={e => setNewTitle(e.target.value)}
            placeholder="e.g. Send 10 cold DMs"
            className="h-8 bg-[#0d0f1a] border-[#1e2240] text-[#c4c9e8]" />
        </div>
        <div className="w-24">
          <label className="text-[10px] uppercase text-[#8b92b8]">Minutes</label>
          <Input type="number" min={0} value={newMins} onChange={e => setNewMins(e.target.value)}
            placeholder="15" className="h-8 bg-[#0d0f1a] border-[#1e2240] text-[#c4c9e8]" />
        </div>
        <Button size="sm" style={{ background: "#7c3aed", color: "#fff" }}
          onClick={async () => {
            if (!newTitle.trim()) { toast.error("Task title required"); return; }
            await addManualTask(goal.workspace_id, { title: newTitle.trim(), estMinutes: Number(newMins) || 15 });
            setNewTitle(""); setNewMins(""); toast.success("Task added");
          }}>
          <Plus className="h-3 w-3 mr-1" /> Add
        </Button>
      </div>
    </Card>
  );
}


function ActionRow({ item, onToggle, onInc, onDec, onLog, onDelete }: {
  item: DailyActionItem; onToggle: () => void; onInc: () => void; onDec: () => void;
  onLog: (u: { actual_minutes?: number; notes?: string; completed_count?: number }) => void;
  onDelete: () => void;
}) {

  const color = catColors[item.category ?? "admin"] ?? "#7c3aed";
  const [open, setOpen] = useState(false);
  const [mins, setMins] = useState<string>(String(item.actual_minutes || ""));
  const [done, setDone] = useState<string>(String(item.completed_count || ""));
  const [notes, setNotes] = useState<string>(item.notes ?? "");

  return (
    <div className={`rounded-lg border ${item.done ? "bg-[#0d0f1a]/50 border-[#1e2240] opacity-80" : "bg-[#0d0f1a] border-[#1e2240]"}`}>
      <div className="flex items-center gap-3 p-3">
        <Checkbox checked={item.done} onCheckedChange={onToggle} />
        <div className="flex-1 min-w-0">
          <div className={`text-sm ${item.done ? "line-through text-[#8b92b8]" : "text-[#c4c9e8]"}`}>{item.task_title}</div>
          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: `${color}20`, color }}>{item.category}</span>
            <span className="text-xs text-[#8b92b8]">Est {item.est_minutes} min</span>
            {item.actual_minutes > 0 && <span className="text-xs text-[#16a34a]">· Logged {item.actual_minutes} min</span>}
          </div>
        </div>
        {item.target_count > 1 && (
          <div className="flex items-center gap-1">
            <Button size="icon" variant="ghost" className="h-6 w-6 text-[#8b92b8]" onClick={onDec}><Minus className="h-3 w-3" /></Button>
            <span className="text-xs text-[#c4c9e8] w-10 text-center">{item.completed_count}/{item.target_count}</span>
            <Button size="icon" variant="ghost" className="h-6 w-6 text-[#8b92b8]" onClick={onInc}><Plus className="h-3 w-3" /></Button>
          </div>
        )}
        <Button size="icon" variant="ghost" className="h-6 w-6 text-[#8b92b8]" onClick={() => setOpen(o => !o)}>
          {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </Button>
        <Button size="icon" variant="ghost" className="h-6 w-6 text-[#e94560]" onClick={onDelete}>
          <Trash2 className="h-3 w-3" />
        </Button>

      </div>

      {open && (
        <div className="border-t border-[#1e2240] p-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] uppercase text-[#8b92b8]">Actual minutes spent</label>
              <Input type="number" min={0} value={mins} onChange={e => setMins(e.target.value)}
                className="h-8 bg-[#111327] border-[#1e2240] text-[#c4c9e8]" placeholder="0" />
            </div>
            <div>
              <label className="text-[10px] uppercase text-[#8b92b8]">Completed count</label>
              <Input type="number" min={0} max={item.target_count} value={done} onChange={e => setDone(e.target.value)}
                className="h-8 bg-[#111327] border-[#1e2240] text-[#c4c9e8]" placeholder="0" />
            </div>
          </div>
          <div>
            <label className="text-[10px] uppercase text-[#8b92b8]">What did you complete?</label>
            <Textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2}
              className="bg-[#111327] border-[#1e2240] text-[#c4c9e8] text-sm"
              placeholder="e.g. Sent 8 cold emails to SaaS founders, 2 replies…" />
          </div>
          <div className="flex justify-end">
            <Button size="sm" onClick={() => onLog({
              actual_minutes: Number(mins) || 0,
              completed_count: done === "" ? item.completed_count : Math.max(0, Math.min(item.target_count, Number(done))),
              notes,
            })} style={{ background: "#7c3aed", color: "#fff" }}>
              <Save className="h-3 w-3 mr-1" /> Save log
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
