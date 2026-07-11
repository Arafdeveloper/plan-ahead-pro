import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { PersonalGoal } from "@/hooks/usePersonalGoals";
import { useDailyActions } from "@/hooks/useDailyActions";

export function WeeklyReviewCard({ goal }: { goal: PersonalGoal }) {
  const { weekLogs } = useDailyActions(goal.id);
  const [review, setReview] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const runReview = async () => {
    setLoading(true);
    const { data, error } = await supabase.functions.invoke("weekly-review", {
      body: {
        goal: { title: goal.title, target_value: goal.target_value, timeframe: goal.timeframe },
        weeklyLogs: weekLogs.map(l => ({ task: l.task_title, done: l.done, target: l.target_count, completed: l.completed_count, date: l.date })),
      },
    });
    setLoading(false);
    if (error) return;
    setReview(data?.review);
  };

  const statusColor = review?.status === "ahead" ? "hsl(var(--success))" : review?.status === "on-pace" ? "hsl(var(--info))" : "hsl(var(--destructive))";

  return (
    <Card className="bg-card border-border p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-foreground font-semibold flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" /> AI Weekly Review
        </h3>
        <Button size="sm" onClick={runReview} disabled={loading || weekLogs.length === 0}
          className="bg-primary text-primary-foreground hover:bg-primary/90">
          {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : "Analyze week"}
        </Button>
      </div>

      {!review && <p className="text-sm text-muted-foreground">Click "Analyze week" for AI feedback on your last 7 days.</p>}

      {review && (
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <span className="text-xs px-2 py-0.5 rounded font-medium uppercase" style={{ background: `${statusColor}20`, color: statusColor }}>
              {review.status}
            </span>
            <span className="text-sm text-foreground">{review.completionPct}% completed</span>
          </div>
          {review.wins?.length > 0 && (
            <div>
              <div className="text-xs uppercase mb-1" style={{ color: "hsl(var(--success))" }}>Wins</div>
              <ul className="text-xs text-foreground/80 space-y-0.5">{review.wins.map((w: string, i: number) => <li key={i}>• {w}</li>)}</ul>
            </div>
          )}
          {review.gaps?.length > 0 && (
            <div>
              <div className="text-xs uppercase mb-1" style={{ color: "hsl(var(--destructive))" }}>Gaps</div>
              <ul className="text-xs text-foreground/80 space-y-0.5">{review.gaps.map((g: string, i: number) => <li key={i}>• {g}</li>)}</ul>
            </div>
          )}
          {review.nextWeekFocus && (
            <div className="p-3 rounded bg-primary/10 border border-primary/30 text-xs text-foreground">
              <strong>Next week: </strong>{review.nextWeekFocus}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
