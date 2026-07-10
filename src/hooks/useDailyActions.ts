import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface DailyActionItem {
  id: string;
  goal_id: string;
  workspace_id: string;
  user_id: string;
  date: string;
  task_title: string;
  category: string | null;
  target_count: number;
  completed_count: number;
  est_minutes: number;
  actual_minutes: number;
  done: boolean;
  notes: string | null;
  created_at: string;
}

const today = () => new Date().toISOString().slice(0, 10);

export function useDailyActions(goalId: string | null) {
  const { user } = useAuth();
  const [items, setItems] = useState<DailyActionItem[]>([]);
  const [weekLogs, setWeekLogs] = useState<DailyActionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const seedingRef = useRef(false);
  const seededKeyRef = useRef<string | null>(null);

  const fetch = useCallback(async () => {
    if (!goalId) { setItems([]); setLoading(false); return; }
    setLoading(true);
    const t = today();
    const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7);
    const weekAgoStr = weekAgo.toISOString().slice(0, 10);

    const [todayRes, weekRes] = await Promise.all([
      supabase.from("daily_action_items").select("*").eq("goal_id", goalId).eq("date", t).order("created_at"),
      supabase.from("daily_action_items").select("*").eq("goal_id", goalId).gte("date", weekAgoStr),
    ]);
    if (todayRes.data) setItems(todayRes.data as any);
    if (weekRes.data) setWeekLogs(weekRes.data as any);
    setLoading(false);
  }, [goalId]);

  useEffect(() => { fetch(); }, [fetch]);

  const ensureTodayItems = async (plan: { task: string; count: number; estMinutes: number; category: string }[], workspace_id: string) => {
    if (!goalId || !user || items.length > 0 || !plan?.length) return;
    const key = `${goalId}:${today()}`;
    if (seedingRef.current || seededKeyRef.current === key) return;
    seedingRef.current = true;
    try {
      // Re-check DB to avoid race between mount and other seeders
      const { data: existing } = await supabase
        .from("daily_action_items")
        .select("id")
        .eq("goal_id", goalId)
        .eq("date", today())
        .limit(1);
      if (existing && existing.length > 0) {
        seededKeyRef.current = key;
        await fetch();
        return;
      }
      await supabase.from("daily_action_items").upsert(
        plan.map(a => ({
          goal_id: goalId, workspace_id, user_id: user.id, date: today(),
          task_title: a.task, category: a.category, target_count: a.count, est_minutes: a.estMinutes,
        })),
        { onConflict: "goal_id,date,task_title", ignoreDuplicates: true }
      );
      seededKeyRef.current = key;
      await fetch();
    } finally {
      seedingRef.current = false;
    }
  };

  const toggleDone = async (item: DailyActionItem) => {
    const newDone = !item.done;
    const { error } = await supabase.from("daily_action_items")
      .update({ done: newDone, completed_count: newDone ? item.target_count : 0 }).eq("id", item.id);
    if (!error) setItems(prev => prev.map(i => i.id === item.id ? { ...i, done: newDone, completed_count: newDone ? i.target_count : 0 } : i));
  };

  const incrementCount = async (item: DailyActionItem, delta: number) => {
    const next = Math.max(0, Math.min(item.target_count, item.completed_count + delta));
    const done = next >= item.target_count;
    const { error } = await supabase.from("daily_action_items")
      .update({ completed_count: next, done }).eq("id", item.id);
    if (!error) setItems(prev => prev.map(i => i.id === item.id ? { ...i, completed_count: next, done } : i));
  };

  const logActuals = async (item: DailyActionItem, updates: { actual_minutes?: number; notes?: string; completed_count?: number }) => {
    const payload: any = { ...updates };
    if (updates.completed_count !== undefined) {
      payload.done = updates.completed_count >= item.target_count;
    }
    const { error } = await supabase.from("daily_action_items").update(payload).eq("id", item.id);
    if (!error) setItems(prev => prev.map(i => i.id === item.id ? { ...i, ...payload } : i));
  };

  const addManualTask = async (workspace_id: string, task: { title: string; estMinutes: number; category?: string; targetCount?: number }) => {
    if (!goalId || !user) return;
    const { data, error } = await supabase.from("daily_action_items").insert([{
      goal_id: goalId, workspace_id, user_id: user.id, date: today(),
      task_title: task.title, category: task.category ?? "admin",
      target_count: task.targetCount ?? 1, est_minutes: task.estMinutes,
    }]).select().single();
    if (!error && data) setItems(prev => [...prev, data as any]);
  };

  const deleteItem = async (id: string) => {
    const { error } = await supabase.from("daily_action_items").delete().eq("id", id);
    if (!error) setItems(prev => prev.filter(i => i.id !== id));
  };

  return { items, weekLogs, loading, toggleDone, incrementCount, logActuals, ensureTodayItems, addManualTask, deleteItem, refetch: fetch };
}

