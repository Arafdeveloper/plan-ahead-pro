import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
  const statusColor = status === "ahead" ? "#16a34a" : status === "on-pace" ? "#0891b2" : "#e94560";

  return (
    <Card onClick={onClick}
      className={`bg-[#111327] p-4 cursor-pointer transition-all ${active ? "border-[#7c3aed] shadow-[0_0_0_1px_#7c3aed]" : "border-[#1e2240] hover:border-[#7c3aed]/50"}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-1">
            <Target className="h-3.5 w-3.5 text-[#7c3aed]" />
            <span className="text-xs text-[#8b92b8] uppercase">{goal.timeframe}</span>
          </div>
          <h4 className="text-sm text-[#e9d5ff] font-medium truncate">{goal.title}</h4>
          <p className="text-xs text-[#8b92b8] mt-0.5">{goal.current_value}/{goal.target_value}</p>
        </div>
        <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="text-[#8b92b8] hover:text-[#e94560]">
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-3">
        <div className="h-1.5 rounded-full bg-[#0d0f1a] overflow-hidden">
          <div className="h-full transition-all" style={{ width: `${pct}%`, background: statusColor }} />
        </div>
        <div className="flex justify-between mt-1.5">
          <span className="text-[10px] text-[#8b92b8]">{pct}% done</span>
          <span className="text-[10px] font-medium uppercase" style={{ color: statusColor }}>{status}</span>
        </div>
      </div>
    </Card>
  );
}
