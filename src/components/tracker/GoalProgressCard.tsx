import { Card } from "@/components/ui/card";
import { Trash2, Target } from "lucide-react";
import type { PersonalGoal } from "@/hooks/usePersonalGoals";

export function GoalProgressCard({ goal, active, onClick, onDelete }: {
  goal: PersonalGoal; active: boolean; onClick: () => void; onDelete: () => void;
}) {
  const pct = Math.min(100, Math.round((goal.current_value / goal.target_value) * 100));
  const start = new Date(goal.start_date).getTime();
  const end = new Date(goal.end_date).getTime();
  const now = Date.now();
  const timePct = Math.min(100, Math.max(0, Math.round(((now - start) / (end - start)) * 100)));
  const status = pct >= timePct + 5 ? "ahead" : pct >= timePct - 10 ? "on-pace" : "behind";
  const statusColor = status === "ahead" ? "hsl(var(--success))" : status === "on-pace" ? "hsl(var(--info))" : "hsl(var(--destructive))";

  return (
    <Card onClick={onClick}
      className={`bg-card p-4 cursor-pointer transition-all ${active ? "border-primary shadow-[0_0_0_1px_hsl(var(--primary))]" : "border-border hover:border-primary/50"}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-1">
            <Target className="h-3.5 w-3.5 text-primary" />
            <span className="text-xs text-muted-foreground uppercase">{goal.timeframe}</span>
          </div>
          <h4 className="text-sm text-foreground font-medium truncate">{goal.title}</h4>
          <p className="text-xs text-muted-foreground mt-0.5">{goal.current_value}/{goal.target_value}</p>
        </div>
        <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="text-muted-foreground hover:text-destructive">
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-3">
        <div className="h-1.5 rounded-full bg-muted overflow-hidden">
          <div className="h-full transition-all" style={{ width: `${pct}%`, background: statusColor }} />
        </div>
        <div className="flex justify-between mt-1.5">
          <span className="text-[10px] text-muted-foreground">{pct}% done</span>
          <span className="text-[10px] font-medium uppercase" style={{ color: statusColor }}>{status}</span>
        </div>
      </div>
    </Card>
  );
}
