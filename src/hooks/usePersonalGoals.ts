import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface AiPlanAction {
  task: string;
  count: number;
  estMinutes: number;
  category: string;
}
export interface AiContentIdea {
  topic: string;
  platform: string;
  contentType: string;
  hook: string;
}
export interface AiPlan {
  feasibilityScore: number;
  reasoning: string;
  dailyActions: AiPlanAction[];
  weeklyMilestones: string[];
  contentIdeas: AiContentIdea[];
}

export interface PersonalGoal {
  id: string;
  workspace_id: string;
  user_id: string;
  title: string;
  goal_type: string;
  target_value: number;
  current_value: number;
  timeframe: string;
  start_date: string;
  end_date: string;
  baseline: any;
  free_hours_per_day: number;
  current_tasks: any;
  ai_plan: AiPlan | null;
  status: string;
  created_at: string;
}

export interface GoalInput {
  title: string;
  goal_type: string;
  target_value: number;
  timeframe: "monthly" | "90day" | "6month" | "yearly";
  baseline: Record<string, any>;
  free_hours_per_day: number;
  current_tasks: { title: string; minutes: number }[];
}

const timeframeToDays: Record<string, number> = { monthly: 30, "90day": 90, "6month": 182, yearly: 365 };

export function usePersonalGoals() {
  const { user } = useAuth();
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [goals, setGoals] = useState<PersonalGoal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase.from("workspace_members").select("workspace_id")
        .eq("user_id", user.id).limit(1).maybeSingle();
      if (data?.workspace_id) setWorkspaceId(data.workspace_id);
    })();
  }, [user]);

  const fetchGoals = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true);
    const { data } = await supabase.from("personal_goals").select("*")
      .eq("workspace_id", workspaceId).order("created_at", { ascending: false });
    if (data) setGoals(data as any);
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => { fetchGoals(); }, [fetchGoals]);

  const createGoalWithPlan = async (input: GoalInput) => {
    if (!workspaceId || !user) return null;
    toast.loading("Generating your AI plan…", { id: "goalplan" });

    const { data: aiRes, error: aiErr } = await supabase.functions.invoke("generate-goal-plan", {
      body: {
        title: input.title, goalType: input.goal_type, targetValue: input.target_value,
        timeframe: input.timeframe, baseline: input.baseline,
        freeHoursPerDay: input.free_hours_per_day, currentTasks: input.current_tasks,
      },
    });

    if (aiErr) {
      toast.error("AI plan failed: " + aiErr.message, { id: "goalplan" });
      return null;
    }

    const plan: AiPlan = aiRes?.plan;
    const days = timeframeToDays[input.timeframe] ?? 30;
    const endDate = new Date(); endDate.setDate(endDate.getDate() + days);

    const { data: goal, error } = await supabase.from("personal_goals").insert([{
      workspace_id: workspaceId, user_id: user.id,
      title: input.title, goal_type: input.goal_type,
      target_value: input.target_value, timeframe: input.timeframe,
      start_date: new Date().toISOString().slice(0, 10),
      end_date: endDate.toISOString().slice(0, 10),
      baseline: input.baseline, free_hours_per_day: input.free_hours_per_day,
      current_tasks: input.current_tasks as any, ai_plan: plan as any,
    }]).select().single();

    if (error || !goal) {
      toast.error("Failed to save goal", { id: "goalplan" });
      return null;
    }

    // Seed today's daily items
    const today = new Date().toISOString().slice(0, 10);
    if (plan?.dailyActions?.length) {
      await supabase.from("daily_action_items").insert(
        plan.dailyActions.map(a => ({
          goal_id: goal.id, workspace_id: workspaceId, user_id: user.id, date: today,
          task_title: a.task, category: a.category, target_count: a.count, est_minutes: a.estMinutes,
        }))
      );
    }
    // Seed content calendar (spread across 30 days)
    if (plan?.contentIdeas?.length) {
      const startBase = new Date();
      await supabase.from("content_calendar_items").insert(
        plan.contentIdeas.map((c, i) => {
          const d = new Date(startBase); d.setDate(d.getDate() + i);
          return {
            goal_id: goal.id, workspace_id: workspaceId, user_id: user.id,
            scheduled_date: d.toISOString().slice(0, 10),
            platform: c.platform, content_type: c.contentType,
            topic: c.topic, hook: c.hook,
          };
        })
      );
    }

    toast.success("Goal created with AI plan!", { id: "goalplan" });
    await fetchGoals();
    return goal;
  };

  const deleteGoal = async (id: string) => {
    const { error } = await supabase.from("personal_goals").delete().eq("id", id);
    if (!error) setGoals(prev => prev.filter(g => g.id !== id));
    else toast.error("Failed to delete");
  };

  const updateProgress = async (id: string, current_value: number) => {
    const { error } = await supabase.from("personal_goals").update({ current_value }).eq("id", id);
    if (!error) setGoals(prev => prev.map(g => g.id === id ? { ...g, current_value } : g));
  };

  return { goals, loading, workspaceId, createGoalWithPlan, deleteGoal, updateProgress, refetch: fetchGoals };
}
