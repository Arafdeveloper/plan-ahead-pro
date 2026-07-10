import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Minus, Flame, Clock, ChevronDown, ChevronUp, Save } from "lucide-react";
import { useDailyActions, type DailyActionItem } from "@/hooks/useDailyActions";
import type { PersonalGoal } from "@/hooks/usePersonalGoals";
import { useEffect, useState } from "react";
import { toast } from "sonner";


const catColors: Record<string, string> = {
  outreach: "#e94560", content: "#7c3aed", branding: "#0891b2",
  learning: "#16a34a", admin: "#d97706",
};

export function DailyChecklist({ goal }: { goal: PersonalGoal }) {
  const { items, toggleDone, incrementCount, logActuals, ensureTodayItems } = useDailyActions(goal.id);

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
            onLog={(u) => logActuals(item, u).then(() => toast.success("Logged"))} />
        ))}
        {items.length === 0 && (
          <p className="text-sm text-[#8b92b8] text-center py-6">No actions for today. Generate a plan first.</p>
        )}
      </div>
    </Card>
  );
}

function ActionRow({ item, onToggle, onInc, onDec }: {
  item: DailyActionItem; onToggle: () => void; onInc: () => void; onDec: () => void;
}) {
  const color = catColors[item.category ?? "admin"] ?? "#7c3aed";
  return (
    <div className={`flex items-center gap-3 p-3 rounded-lg border ${item.done ? "bg-[#0d0f1a]/50 border-[#1e2240] opacity-60" : "bg-[#0d0f1a] border-[#1e2240]"}`}>
      <Checkbox checked={item.done} onCheckedChange={onToggle} />
      <div className="flex-1 min-w-0">
        <div className={`text-sm ${item.done ? "line-through text-[#8b92b8]" : "text-[#c4c9e8]"}`}>{item.task_title}</div>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: `${color}20`, color }}>{item.category}</span>
          <span className="text-xs text-[#8b92b8]">{item.est_minutes} min</span>
        </div>
      </div>
      {item.target_count > 1 && (
        <div className="flex items-center gap-1">
          <Button size="icon" variant="ghost" className="h-6 w-6 text-[#8b92b8]" onClick={onDec}><Minus className="h-3 w-3" /></Button>
          <span className="text-xs text-[#c4c9e8] w-10 text-center">{item.completed_count}/{item.target_count}</span>
          <Button size="icon" variant="ghost" className="h-6 w-6 text-[#8b92b8]" onClick={onInc}><Plus className="h-3 w-3" /></Button>
        </div>
      )}
    </div>
  );
}
