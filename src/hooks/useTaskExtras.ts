import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { nextDueDate } from "@/hooks/useTasksData";
import { toast } from "sonner";

const db = supabase as any;

export interface PersonalTask {
  id: string;
  workspace_id: string;
  user_id: string;
  title: string;
  category: string;
  priority: string;
  status: string;
  due_date: string | null;
  notes: string | null;
  position: number;
  recurrence: string;
  time_spent_minutes: number;
  created_at: string;
  completed_at: string | null;
}

export interface Subtask {
  id: string;
  workspace_id: string;
  parent_type: string;
  parent_id: string;
  title: string;
  done: boolean;
  position: number;
}

export interface TaskTemplate {
  id: string;
  name: string;
  items: string[];
  builtin?: boolean;
}

export const PERSONAL_CATEGORIES = ["learning", "content", "outreach", "admin", "health", "other"];

export const DEFAULT_TEMPLATES: TaskTemplate[] = [
  { id: "builtin-onboarding", name: "New client onboarding", builtin: true,
    items: ["Get ad account access", "Business Manager setup", "Pixel / Conversions API setup", "Audience research", "Create campaign structure", "Launch first campaign"] },
  { id: "builtin-campaign", name: "Campaign setup", builtin: true,
    items: ["Define audience", "Prepare creatives", "Write ad copy", "Set budget", "QA & launch"] },
];

export function usePersonalTasks(workspaceId: string | null) {
  const { user } = useAuth();
  const [items, setItems] = useState<PersonalTask[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    if (!workspaceId || !user) { setItems([]); setLoading(false); return; }
    setLoading(true);
    const { data } = await db.from("personal_tasks").select("*")
      .eq("workspace_id", workspaceId).eq("user_id", user.id)
      .order("position").order("due_date", { ascending: true });
    setItems((data ?? []) as PersonalTask[]);
    setLoading(false);
  }, [workspaceId, user]);

  useEffect(() => { fetch(); }, [fetch]);

  const add = async (input: Partial<PersonalTask> & { title: string }) => {
    if (!workspaceId || !user) return;
    const { error } = await db.from("personal_tasks").insert({
      workspace_id: workspaceId, user_id: user.id, position: items.length, ...input,
    });
    if (!error) await fetch();
    return error;
  };

  const update = async (id: string, patch: Partial<PersonalTask>) => {
    setItems(prev => prev.map(t => t.id === id ? { ...t, ...patch } : t));
    const { error } = await db.from("personal_tasks").update(patch).eq("id", id);
    if (error) await fetch();
    return error;
  };

  const remove = async (id: string) => {
    const { error } = await db.from("personal_tasks").delete().eq("id", id);
    if (!error) setItems(prev => prev.filter(t => t.id !== id));
    return error;
  };

  const toggle = async (t: PersonalTask) => {
    const done = t.status !== "done";
    const { error: err, data } = await db.from("personal_tasks").update({ status: done ? "done" : "pending", completed_at: done ? new Date().toISOString() : null }).eq("id", t.id).eq("status", t.status).select("id");
    if (err || !data?.length) { await fetch(); return err; }
    if (done && t.recurrence !== "none") {
      const repeatError = await add({ title: t.title, category: t.category, priority: t.priority, notes: t.notes,
        recurrence: t.recurrence, due_date: nextDueDate(t.due_date, t.recurrence) });
      await fetch();
      return repeatError;
    }
    await fetch();
    return err;
  };

  const reorder = async (ordered: PersonalTask[]) => {
    const pos = new Map(ordered.map((t, i) => [t.id, i]));
    setItems(prev => prev.map(t => pos.has(t.id) ? { ...t, position: pos.get(t.id) ?? t.position } : t));
    for (const t of ordered) await db.from("personal_tasks").update({ position: pos.get(t.id) }).eq("id", t.id);
  };

  return { personalLoading: loading, personalTasks: items, addPersonal: add, updatePersonal: update, removePersonal: remove, togglePersonal: toggle, reorderPersonal: reorder };
}

export function useSubtasks(workspaceId: string | null) {
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);

  useEffect(() => {
    if (!workspaceId) return;
    db.from("task_subtasks").select("*").eq("workspace_id", workspaceId).order("position")
      .then(({ data }: any) => setSubtasks((data ?? []) as Subtask[]));
  }, [workspaceId]);

  const addSubtask = async (parentId: string, parentType: "client" | "personal", title: string) => {
    if (!workspaceId) return;
    const position = subtasks.filter(s => s.parent_id === parentId && s.parent_type === parentType).length;
    const { data, error } = await db.from("task_subtasks")
      .insert({ workspace_id: workspaceId, parent_id: parentId, parent_type: parentType, title, position })
      .select().single();
    if (!error && data) setSubtasks(prev => [...prev, data as Subtask]);
    if (error) toast.error("Failed to add step");
  };
  const toggleSubtask = async (s: Subtask) => {
    const { error } = await db.from("task_subtasks").update({ done: !s.done }).eq("id", s.id);
    if (error) toast.error("Failed to save step");
    else setSubtasks(prev => prev.map(x => x.id === s.id ? { ...x, done: !s.done } : x));
  };
  const deleteSubtask = async (id: string) => {
    const { error } = await db.from("task_subtasks").delete().eq("id", id);
    if (error) toast.error("Failed to delete step");
    else setSubtasks(prev => prev.filter(x => x.id !== id));
  };

  return { subtasks, addSubtask, toggleSubtask, deleteSubtask };
}

export function useTaskTemplates(workspaceId: string | null) {
  const [custom, setCustom] = useState<TaskTemplate[]>([]);

  const fetch = useCallback(async () => {
    if (!workspaceId) return;
    const { data } = await db.from("task_templates").select("*").eq("workspace_id", workspaceId).order("created_at");
    setCustom(((data ?? []) as any[]).map(r => ({ id: r.id, name: r.name, items: Array.isArray(r.items) ? r.items : [] })));
  }, [workspaceId]);
  useEffect(() => { fetch(); }, [fetch]);

  const saveTemplate = async (name: string, items: string[]) => {
    if (!workspaceId) return;
    const { error } = await db.from("task_templates").insert({ workspace_id: workspaceId, name, items });
    if (!error) await fetch();
    return error;
  };
  const updateTemplate = async (id: string, name: string, items: string[]) => {
    const { error } = await db.from("task_templates").update({ name, items }).eq("id", id);
    if (!error) await fetch();
    return error;
  };
  const deleteTemplate = async (id: string) => {
    const { error } = await db.from("task_templates").delete().eq("id", id);
    if (error) toast.error("Failed to delete template");
    else setCustom(prev => prev.filter(t => t.id !== id));
  };

  return { templates: [...DEFAULT_TEMPLATES, ...custom], saveTemplate, updateTemplate, deleteTemplate };
}
