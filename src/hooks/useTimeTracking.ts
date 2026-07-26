import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspaceId } from "@/hooks/useWorkspaceId";

export interface TimeEntry {
  id: string;
  workspace_id: string;
  member_id: string | null;
  client_id: string | null;
  task_id: string | null;
  start_time: string;
  end_time: string | null;
  duration_minutes: number | null;
  is_billable: boolean;
  notes: string | null;
}

export function useTimeTracking(memberId: string | null) {
  const { workspaceId, loading: wsLoading } = useWorkspaceId();
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [active, setActive] = useState<TimeEntry | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [loading, setLoading] = useState(true);
  const tick = useRef<number | null>(null);

  const load = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true);
    const { data } = await supabase
      .from("time_entries")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("start_time", { ascending: false })
      .limit(500);
    const rows = (data ?? []) as TimeEntry[];
    setEntries(rows);
    const open = rows.find((r) => !r.end_time && (!memberId || r.member_id === memberId)) ?? null;
    setActive(open);
    setLoading(false);
  }, [workspaceId, memberId]);

  useEffect(() => {
    if (wsLoading) return;
    if (!workspaceId) {
      setLoading(false);
      return;
    }
    load();
  }, [workspaceId, wsLoading, load]);

  // Recover + tick the running timer from its persisted start_time.
  useEffect(() => {
    if (tick.current) window.clearInterval(tick.current);
    if (!active) {
      setElapsed(0);
      return;
    }
    const compute = () => setElapsed(Math.max(0, (Date.now() - new Date(active.start_time).getTime()) / 1000));
    compute();
    tick.current = window.setInterval(compute, 1000);
    return () => {
      if (tick.current) window.clearInterval(tick.current);
    };
  }, [active]);

  const startTimer = useCallback(
    async (input: { task_id?: string | null; client_id?: string | null; notes?: string | null; is_billable?: boolean }) => {
      if (!workspaceId) return { error: new Error("No workspace") };
      const { error } = await supabase.from("time_entries").insert({
        workspace_id: workspaceId,
        member_id: memberId,
        task_id: input.task_id ?? null,
        client_id: input.client_id ?? null,
        notes: input.notes ?? null,
        is_billable: input.is_billable ?? true,
        start_time: new Date().toISOString(),
      });
      if (!error) await load();
      return { error };
    },
    [workspaceId, memberId, load]
  );

  const stopTimer = useCallback(async () => {
    if (!active) return;
    const end = new Date();
    const mins = Math.max(1, Math.round((end.getTime() - new Date(active.start_time).getTime()) / 60000));
    await supabase
      .from("time_entries")
      .update({ end_time: end.toISOString(), duration_minutes: mins })
      .eq("id", active.id);
    setActive(null);
    await load();
  }, [active, load]);

  const addManualEntry = useCallback(
    async (input: Partial<TimeEntry> & { duration_minutes: number }) => {
      if (!workspaceId) return { error: new Error("No workspace") };
      const start = input.start_time ? new Date(input.start_time) : new Date();
      const end = new Date(start.getTime() + input.duration_minutes * 60000);
      const { error } = await supabase.from("time_entries").insert({
        workspace_id: workspaceId,
        member_id: input.member_id ?? memberId,
        task_id: input.task_id ?? null,
        client_id: input.client_id ?? null,
        notes: input.notes ?? null,
        is_billable: input.is_billable ?? true,
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        duration_minutes: input.duration_minutes,
      });
      if (!error) await load();
      return { error };
    },
    [workspaceId, memberId, load]
  );

  const deleteEntry = useCallback(
    async (id: string) => {
      await supabase.from("time_entries").delete().eq("id", id);
      await load();
    },
    [load]
  );

  return { workspaceId, entries, active, elapsed, loading: loading || wsLoading, startTimer, stopTimer, addManualEntry, deleteEntry, reload: load };
}
