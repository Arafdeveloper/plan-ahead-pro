import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/LanguageContext";
import type { Goal } from "@/hooks/useDashboardGoals";
import { AddGoalModal } from "./AddGoalModal";

interface Props {
  tab: string;
  goals: Goal[];
  currentValues: Record<string, number>;
  onAdd: (goal: Omit<Goal, "id">) => void;
  onDelete: (id: string) => void;
}

export function GoalsSection({ tab, goals, currentValues, onAdd, onDelete }: Props) {
  const [period, setPeriod] = useState<"monthly" | "weekly" | "daily">("monthly");
  const [showModal, setShowModal] = useState(false);
  const { t } = useLanguage();

  const filtered = goals.filter(g => g.tab === tab && g.period === period);

  const fmt = (v: number) => v >= 1000 ? `৳${(v / 1000).toFixed(0)}K` : `৳${v.toLocaleString("en-IN")}`;

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold">{t("goals")}</h3>
        <div className="flex items-center gap-2">
          <div className="flex gap-1 rounded-lg bg-muted p-1">
            {(["monthly", "weekly", "daily"] as const).map(p => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={cn(
                  "rounded-md px-3 py-1 text-xs font-medium transition-colors capitalize",
                  period === p ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t(p)}
              </button>
            ))}
          </div>
          <Button size="sm" variant="outline" onClick={() => setShowModal(true)}>
            <Plus className="w-3.5 h-3.5 mr-1" /> {t("addGoal")}
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground py-8 text-center">
          {t("noGoals")}
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map(goal => {
            const current = currentValues[goal.metric_key] || 0;
            const progress = goal.target_value > 0 ? Math.min(100, (current / goal.target_value) * 100) : 0;
            const remaining = Math.max(0, goal.target_value - current);
            const status = progress >= 80 ? "on-track" : progress >= 50 ? "at-risk" : "behind";
            const statusLabel = status === "on-track" ? `${t("onTrack")} 🟢` : status === "at-risk" ? `${t("atRisk")} 🟡` : `${t("behind")} 🔴`;

            return (
              <div key={goal.id} className="rounded-lg border border-border bg-muted/30 p-4 relative group">
                <button
                  onClick={() => onDelete(goal.id)}
                  className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <p className="text-xs text-muted-foreground mb-1">{goal.name}</p>
                <p className="text-lg font-bold mb-2">{fmt(goal.target_value)}</p>
                <div className="w-full bg-muted rounded-full h-2 mb-2">
                  <div
                    className={cn(
                      "h-2 rounded-full transition-all",
                      status === "on-track" ? "bg-green-500" : status === "at-risk" ? "bg-yellow-500" : "bg-red-500"
                    )}
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{t("current")}: {fmt(current)}</span>
                  <span>{t("remaining")}: {fmt(remaining)}</span>
                </div>
                <p className="text-xs mt-1 font-medium">{statusLabel}</p>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <AddGoalModal
          tab={tab}
          period={period}
          onClose={() => setShowModal(false)}
          onAdd={(goal) => { onAdd(goal); setShowModal(false); }}
        />
      )}
    </div>
  );
}
