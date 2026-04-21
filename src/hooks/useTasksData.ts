import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface Client {
  id: string;
  workspace_id: string;
  name: string;
  color: string;
  business_type: string | null;
  platforms: string[];
  created_at: string;
}

export interface Task {
  id: string;
  workspace_id: string;
  client_id: string;
  title: string;
  platform: string | null; // 'facebook' | 'google' | 'both'
  priority: string; // critical | high | medium | normal
  status: string; // pending | in_progress | done
  due_date: string | null;
  assigned_to: string | null;
  notes: string | null;
  completed_at: string | null;
  created_at: string;
}

export const CLIENT_COLORS = [
  "#7c3aed", "#0891b2", "#16a34a", "#d97706",
  "#e1306c", "#f97316", "#0f6e56", "#1877f2",
];

export function useTasksData() {
  const { user } = useAuth();
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  // Resolve workspace
  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("workspace_members")
        .select("workspace_id")
        .eq("user_id", user.id)
        .limit(1)
        .maybeSingle();
      if (data?.workspace_id) setWorkspaceId(data.workspace_id);
    })();
  }, [user]);

  const fetchAll = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true);
    const [clientsRes, tasksRes] = await Promise.all([
      supabase.from("clients").select("*").eq("workspace_id", workspaceId).order("created_at"),
      supabase.from("tasks").select("*").eq("workspace_id", workspaceId).order("due_date", { ascending: true }),
    ]);
    if (clientsRes.data) setClients(clientsRes.data as Client[]);
    if (tasksRes.data) setTasks(tasksRes.data as Task[]);
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const addClient = async (input: Omit<Client, "id" | "workspace_id" | "created_at">) => {
    if (!workspaceId) return;
    const { error } = await supabase.from("clients").insert({
      workspace_id: workspaceId,
      name: input.name,
      color: input.color,
      business_type: input.business_type,
      platforms: input.platforms,
      created_by: user?.id ?? null,
    });
    if (!error) await fetchAll();
    return error;
  };

  const addTask = async (input: {
    client_id: string;
    title: string;
    platform: string | null;
    priority: string;
    due_date: string | null;
    assigned_to: string | null;
    notes: string | null;
  }) => {
    if (!workspaceId) return;
    const { error } = await supabase.from("tasks").insert({
      workspace_id: workspaceId,
      client_id: input.client_id,
      title: input.title,
      platform: input.platform,
      priority: input.priority,
      due_date: input.due_date,
      assigned_to: input.assigned_to,
      notes: input.notes,
      status: "pending",
      created_by: user?.id ?? null,
    });
    if (!error) await fetchAll();
    return error;
  };

  const toggleTask = async (task: Task) => {
    const newStatus = task.status === "done" ? "pending" : "done";
    const { error } = await supabase.from("tasks").update({ status: newStatus }).eq("id", task.id);
    if (!error) {
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus, completed_at: newStatus === "done" ? new Date().toISOString() : null } : t));
    }
    return error;
  };

  return { workspaceId, clients, tasks, loading, addClient, addTask, toggleTask, refetch: fetchAll };
}
