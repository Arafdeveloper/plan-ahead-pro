import { Card } from "@/components/ui/card";
import { Sparkles, TrendingUp } from "lucide-react";
import type { AiPlan } from "@/hooks/usePersonalGoals";

export function AiFeasibilityCard({ plan }: { plan: AiPlan }) {
  const score = plan.feasibilityScore ?? 0;
  const color = score >= 75 ? "hsl(var(--success))" : score >= 50 ? "hsl(var(--warning))" : "hsl(var(--destructive))";
  return (
    <Card className="bg-gradient-to-br from-primary/10 to-info/5 border-primary/30 p-5">
      <div className="flex items-start gap-4">
        <div className="relative w-16 h-16 shrink-0">
          <svg viewBox="0 0 36 36" className="w-16 h-16 -rotate-90">
            <circle cx="18" cy="18" r="15.9" fill="none" stroke="hsl(var(--muted))" strokeWidth="3" />
            <circle cx="18" cy="18" r="15.9" fill="none" stroke={color} strokeWidth="3"
              strokeDasharray={`${score}, 100`} strokeLinecap="round" />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-lg font-bold" style={{ color }}>{score}</span>
          </div>
        </div>
        <div className="flex-1">
          <h3 className="text-foreground font-semibold flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-primary" /> AI Feasibility Score
          </h3>
          <p className="text-sm text-foreground/80 mt-1 leading-relaxed">{plan.reasoning}</p>
          {plan.weeklyMilestones?.length > 0 && (
            <div className="mt-3">
              <div className="text-xs text-muted-foreground uppercase mb-1.5 flex items-center gap-1">
                <TrendingUp className="h-3 w-3" /> Weekly Milestones
              </div>
              <ul className="space-y-1 text-xs text-foreground/80">
                {plan.weeklyMilestones.slice(0, 4).map((m, i) => (
                  <li key={i} className="flex gap-2"><span className="text-primary">Week {i + 1}:</span>{m}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
