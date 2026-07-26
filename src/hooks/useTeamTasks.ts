import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspaceId } from "@/hooks/useWorkspaceId";

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface TeamTask {
  id: string;
  workspace_id: string;
  client_id: string | null;
  title: string;
  description: string | null;
  assignee_ids: string[];
  priority: string;
  type: string | null;
  status: string;
  due_date: string | null;
  checklist: ChecklistItem[];
  attachments: unknown[];
  position: number;
  client_rating: number | null;
  created_at: string;
  completed_at: string | null;
}

export interface TaskComment {
  id: string;
  task_id: string;
  member_id: string | null;
  author_name: string | null;
  comment: string;
  created_at: string;
}

export interface TaskActivity {
  id: string;
  task_id: string;
  actor_name: string | null;
  action: string;
  from_value: string | null;
  to_value: string | null;
  created_at: string;
}

function normalize(row: any): TeamTask {
  return {
    ...row,
    checklist: Array.isArray(row.checklist) ? row.checklist : [],
    attachments: Array.isArray(row.attachments) ? row.attachments : [],
  };
}

export function useTeamTasks() {
  const { workspaceId, loading: wsLoading } = useWorkspaceId();
  const [tasks, setTasks] = useState<TeamTask[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true);
    const { data } = await supabase
      .from("team_tasks")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("position", { ascending: true })
      .order("created_at", { ascending: false });
    setTasks((data ?? []).map(normalize));
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => {
    if (wsLoading) return;
    if (!workspaceId) {
      setLoading(false);
      return;
    }
    load();
  }, [workspaceId, wsLoading, load]);

  const logActivity = useCallback(
    async (taskId: string, action: string, from?: string | null, to?: string | null, actorName?: string) => {
      if (!workspaceId) return;
      await supabase.from("task_activity").insert({
        workspace_id: workspaceId,
        task_id: taskId,
        action,
        from_value: from ?? null,
        to_value: to ?? null,
        actor_name: actorName ?? null,
      });
    },
    [workspaceId]
  );

  const addTask = useCallback(
    async (input: Partial<TeamTask>) => {
      if (!workspaceId) return { error: new Error("No workspace") };
      const { error } = await supabase.from("team_tasks").insert({
        workspace_id: workspaceId,
        title: input.title ?? "Untitled",
        description: input.description ?? null,
        client_id: input.client_id ?? null,
        assignee_ids: input.assignee_ids ?? [],
        priority: input.priority ?? "Medium",
        type: input.type ?? null,
        status: input.status ?? "To Do",
        due_date: input.due_date ?? null,
        checklist: (input.checklist ?? []) as any,
      });
      if (!error) await load();
      return { error };
    },
    [workspaceId, load]
  );

  const updateTask = useCallback(
    async (id: string, patch: Partial<TeamTask>) => {
      // optimistic
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
      const { error } = await supabase.from("team_tasks").update(patch as any).eq("id", id);
      await load();
      return { error };
    },
    [load]
  );

  const moveTask = useCallback(
    async (id: string, status: string, actorName?: string) => {
      const prev = tasks.find((t) => t.id === id);
      if (!prev || prev.status === status) return;
      await updateTask(id, { status });
      await logActivity(id, "status", prev.status, status, actorName);
    },
    [tasks, updateTask, logActivity]
  );

  const deleteTask = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("team_tasks").delete().eq("id", id);
      if (!error) await load();
      return { error };
    },
    [load]
  );

  return { workspaceId, tasks, loading: loading || wsLoading, reload: load, addTask, updateTask, moveTask, deleteTask, logActivity };
}

export function useTaskThread(taskId: string | null, workspaceId: string | null) {
  const [comments, setComments] = useState<TaskComment[]>([]);
  const [activity, setActivity] = useState<TaskActivity[]>([]);

  const load = useCallback(async () => {
    if (!taskId) {
      setComments([]);
      setActivity([]);
      return;
    }
    const [c, a] = await Promise.all([
      supabase.from("task_comments").select("*").eq("task_id", taskId).order("created_at", { ascending: true }),
      supabase.from("task_activity").select("*").eq("task_id", taskId).order("created_at", { ascending: false }),
    ]);
    setComments((c.data ?? []) as TaskComment[]);
    setActivity((a.data ?? []) as TaskActivity[]);
  }, [taskId]);

  useEffect(() => {
    load();
  }, [load]);

  const addComment = useCallback(
    async (comment: string, authorName: string, memberId?: string | null) => {
      if (!taskId || !workspaceId) return;
      await supabase.from("task_comments").insert({
        workspace_id: workspaceId,
        task_id: taskId,
        comment,
        author_name: authorName,
        member_id: memberId ?? null,
      });
      await load();
    },
    [taskId, workspaceId, load]
  );

  return { comments, activity, addComment, reload: load };
}
