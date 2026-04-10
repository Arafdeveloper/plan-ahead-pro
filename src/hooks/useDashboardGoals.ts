import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface Goal {
  id: string;
  tab: string;
  name: string;
  metric_key: string;
  target_value: number;
  period: string;
  start_date: string;
  end_date: string;
}

export function useDashboardGoals() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [wsId, setWsId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }
      const { data: members } = await supabase
        .from("workspace_members").select("workspace_id").eq("user_id", user.id).limit(1);
      const ws = members?.[0]?.workspace_id;
      if (!ws || cancelled) { setLoading(false); return; }
      setWsId(ws);
      const { data } = await supabase.from("goals").select("*").eq("workspace_id", ws);
      if (!cancelled && data) setGoals(data as Goal[]);
      setLoading(false);
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const addGoal = useCallback(async (goal: Omit<Goal, "id">) => {
    if (!wsId) return;
    const { data: { user } } = await supabase.auth.getUser();
    const { data, error } = await supabase.from("goals").insert({
      workspace_id: wsId,
      created_by: user?.id,
      ...goal,
    }).select().single();
    if (error) { toast.error("Failed to add goal"); return; }
    if (data) setGoals(prev => [...prev, data as Goal]);
    toast.success("Goal added");
  }, [wsId]);

  const deleteGoal = useCallback(async (id: string) => {
    const { error } = await supabase.from("goals").delete().eq("id", id);
    if (error) { toast.error("Failed to delete goal"); return; }
    setGoals(prev => prev.filter(g => g.id !== id));
  }, []);

  return { goals, addGoal, deleteGoal, loading };
}
