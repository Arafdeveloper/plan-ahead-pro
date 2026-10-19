import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { nextTaskDueDate, localTaskDate } from "@/lib/task-utils";
import { useAuth } from "@/contexts/AuthContext";

export interface Client {
  id: string;
  workspace_id: string;
  name: string;
  color: string;
  business_type: string | null;
  platforms: string[];
  position: number;
  is_pinned: boolean;
  monthly_value?: number | null;
  deleted_at: string | null;
  created_at: string;
}

export interface Task {
  id: string;
  workspace_id: string;
  client_id: string;
  title: string;
  platform: string | null;
  priority: string;
  status: string;
  due_date: string | null;
  assigned_to: string | null;
  notes: string | null;
  completed_at: string | null;
  created_at: string;
  recurrence?: string;
  position?: number;
  time_spent_minutes?: number;
}

export interface RoutineTask {
  id: string;
  workspace_id: string;
  client_id: string;
  title: string;
  position: number;
  created_at: string;
}

export interface DailyCompletion {
  id: string;
  routine_task_id: string;
  workspace_id: string;
  completed_date: string;
}

export const CLIENT_COLORS = [
  "#7c3aed", "#0891b2", "#16a34a", "#d97706",
  "#e1306c", "#f97316", "#0f6e56", "#1877f2",
];

export function nextDueDate(due: string | null, rec: string): string {
  return nextTaskDueDate(due, rec);
}

const todayDateStr = () => {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

export function useTasksData() {
  const { user } = useAuth();
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [trashedClients, setTrashedClients] = useState<Client[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [routineTasks, setRoutineTasks] = useState<RoutineTask[]>([]);
  const [completions, setCompletions] = useState<DailyCompletion[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("workspace_members").select("workspace_id")
        .eq("user_id", user.id).limit(1).maybeSingle();
      if (data?.workspace_id) setWorkspaceId(data.workspace_id);
    })();
  }, [user]);

  const fetchAll = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true);
    const today = todayDateStr();
    const [clientsRes, tasksRes, routineRes, complRes] = await Promise.all([
      supabase.from("clients").select("*").eq("workspace_id", workspaceId).order("is_pinned", { ascending: false }).order("position").order("created_at"),
      supabase.from("tasks").select("*").eq("workspace_id", workspaceId).order("position").order("due_date", { ascending: true }),
      supabase.from("routine_tasks").select("*").eq("workspace_id", workspaceId).order("position"),
      supabase.from("daily_completions").select("*").eq("workspace_id", workspaceId).eq("completed_date", today),
    ]);
    if (clientsRes.data) {
      const all = clientsRes.data as Client[];
      setClients(all.filter(c => !c.deleted_at));
      setTrashedClients(all.filter(c => !!c.deleted_at));
    }
    if (tasksRes.data) setTasks(tasksRes.data as Task[]);
    if (routineRes.data) setRoutineTasks(routineRes.data as RoutineTask[]);
    if (complRes.data) setCompletions(complRes.data as DailyCompletion[]);
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => { fetchAll(); }, [fetchAll]);
  useEffect(() => {
    let date = localTaskDate();
    const check = () => { const next = localTaskDate(); if (next !== date) { date = next; void fetchAll(); } };
    const timer = window.setInterval(check, 30000);
    window.addEventListener("focus", check);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", check); };
  }, [fetchAll]);

  // ───── CLIENTS ─────
  const addClient = async (input: { name: string; color: string; business_type: string | null; platforms: string[] }) => {
    if (!workspaceId) return;
    const maxPos = clients.reduce((m, c) => Math.max(m, c.position), -1);
    const { error } = await supabase.from("clients").insert({
      workspace_id: workspaceId, name: input.name, color: input.color,
      business_type: input.business_type, platforms: input.platforms,
      position: maxPos + 1, created_by: user?.id ?? null,
    });
    if (!error) await fetchAll();
    return error;
  };

  const updateClient = async (id: string, patch: Partial<Pick<Client, "name" | "color" | "business_type" | "platforms" | "is_pinned" | "deleted_at" | "position">>) => {
    const { error } = await supabase.from("clients").update(patch).eq("id", id);
    if (!error) await fetchAll();
    return error;
  };

  const trashClient = (id: string) => updateClient(id, { deleted_at: new Date().toISOString() });
  const restoreClient = (id: string) => updateClient(id, { deleted_at: null });
  const purgeClient = async (id: string) => {
    await supabase.from("tasks").delete().eq("client_id", id);
    await supabase.from("routine_tasks").delete().eq("client_id", id);
    const { error } = await supabase.from("clients").delete().eq("id", id);
    if (!error) await fetchAll();
    return error;
  };
  const togglePinClient = (c: Client) => updateClient(c.id, { is_pinned: !c.is_pinned });

  const reorderClients = async (newOrder: Client[]) => {
    // optimistic
    setClients(newOrder);
    const updates = newOrder.map((c, idx) => ({ id: c.id, position: idx }));
    // Send sequential updates (small lists; safer than upsert with RLS)
    for (const u of updates) {
      await supabase.from("clients").update({ position: u.position }).eq("id", u.id);
    }
  };

  // ───── TASKS ─────
  const addTask = async (input: {
    client_id: string; title: string; platform: string | null;
    priority: string; due_date: string | null; assigned_to: string | null; notes: string | null; recurrence?: string;
  }) => {
    if (!workspaceId) return;
    const { error } = await supabase.from("tasks").insert({
      workspace_id: workspaceId, ...input, status: "pending", created_by: user?.id ?? null,
    });
    if (!error) await fetchAll();
    return error;
  };

  const addTasksBulk = async (clientId: string, titles: string[]) => {
    if (!workspaceId || titles.length === 0) return;
    const { error } = await supabase.from("tasks").insert(titles.map((title, i) => ({
      workspace_id: workspaceId, client_id: clientId, title, priority: "normal", status: "pending",
      platform: null, position: i, created_by: user?.id ?? null,
    })));
    if (!error) await fetchAll();
    return error;
  };

  const patchTaskLocal = async (id: string, patch: Partial<Task>) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, ...patch } : t));
    const { error } = await supabase.from("tasks").update(patch as any).eq("id", id);
    if (error) await fetchAll();
    return error;
  };

  const reorderTasks = async (ordered: Task[]) => {
    const pos = new Map(ordered.map((t, i) => [t.id, i]));
    setTasks(prev => prev.map(t => pos.has(t.id) ? { ...t, position: pos.get(t.id) ?? t.position } : t));
    for (const t of ordered) await supabase.from("tasks").update({ position: pos.get(t.id) ?? 0 } as any).eq("id", t.id);
  };

  const updateTask = async (id: string, patch: Partial<Pick<Task, "title" | "platform" | "priority" | "due_date" | "notes" | "status" | "recurrence">>) => {
    const { error } = await supabase.from("tasks").update(patch).eq("id", id);
    if (!error) await fetchAll();
    return error;
  };

  const deleteTask = async (id: string) => {
    const { error } = await supabase.from("tasks").delete().eq("id", id);
    if (!error) setTasks(prev => prev.filter(t => t.id !== id));
    return error;
  };

  const toggleTask = async (task: Task) => {
    const newStatus = task.status === "done" ? "pending" : "done";
    const { error, data } = await supabase.from("tasks").update({ status: newStatus }).eq("id", task.id).eq("status", task.status).select("id");
    if (!error && !data?.length) { await fetchAll(); return null; }
    if (!error) {
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus, completed_at: newStatus === "done" ? new Date().toISOString() : null } : t));
      if (newStatus === "done" && task.recurrence && task.recurrence !== "none" && workspaceId) {
        const { error: repeatError } = await supabase.from("tasks").insert({
          workspace_id: workspaceId, client_id: task.client_id, title: task.title, platform: task.platform,
          priority: task.priority, notes: task.notes, status: "pending", recurrence: task.recurrence,
          due_date: nextDueDate(task.due_date, task.recurrence), created_by: user?.id ?? null,
        } as any);
        await fetchAll();
        if (repeatError) return repeatError;
      }
    }
    return error;
  };

  // ───── ROUTINE TASKS ─────
  const addRoutineTask = async (clientId: string, title: string) => {
    if (!workspaceId) return;
    const maxPos = routineTasks.filter(r => r.client_id === clientId).reduce((m, r) => Math.max(m, r.position), -1);
    const { error } = await supabase.from("routine_tasks").insert({
      workspace_id: workspaceId, client_id: clientId, title, position: maxPos + 1, created_by: user?.id ?? null,
    });
    if (!error) await fetchAll();
    return error;
  };

  const updateRoutineTask = async (id: string, title: string) => {
    const { error } = await supabase.from("routine_tasks").update({ title }).eq("id", id);
    if (!error) await fetchAll();
    return error;
  };

  const deleteRoutineTask = async (id: string) => {
    const { error } = await supabase.from("routine_tasks").delete().eq("id", id);
    if (!error) {
      setRoutineTasks(prev => prev.filter(r => r.id !== id));
      setCompletions(prev => prev.filter(c => c.routine_task_id !== id));
    }
    return error;
  };

  const toggleRoutineCompletion = async (routineTaskId: string) => {
    if (!workspaceId) return;
    const today = todayDateStr();
    const existing = completions.find(c => c.routine_task_id === routineTaskId && c.completed_date === today);
    if (existing) {
      const { error } = await supabase.from("daily_completions").delete().eq("id", existing.id);
      if (!error) setCompletions(prev => prev.filter(c => c.id !== existing.id));
      return error;
    }
    const { data, error } = await supabase.from("daily_completions").insert({
      routine_task_id: routineTaskId, workspace_id: workspaceId,
      completed_date: today, completed_by: user?.id ?? null,
    }).select().single();
    if (!error && data) setCompletions(prev => [...prev, data as DailyCompletion]);
    return error;
  };

  const isRoutineCompletedToday = (routineTaskId: string) => {
    const today = todayDateStr();
    return completions.some(c => c.routine_task_id === routineTaskId && c.completed_date === today);
  };

  return {
    workspaceId, clients, trashedClients, tasks, routineTasks, loading,
    addClient, updateClient, trashClient, restoreClient, purgeClient, togglePinClient, reorderClients,
    addTask, addTasksBulk, updateTask, patchTaskLocal, reorderTasks, deleteTask, toggleTask,
    addRoutineTask, updateRoutineTask, deleteRoutineTask, toggleRoutineCompletion, isRoutineCompletedToday,
    refetch: fetchAll,
  };
}
