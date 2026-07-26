import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspaceId } from "@/hooks/useWorkspaceId";

export interface AttendanceRecord {
  id: string;
  workspace_id: string;
  member_id: string;
  date: string;
  check_in: string | null;
  check_out: string | null;
  status: string;
}

export interface LeaveRequest {
  id: string;
  workspace_id: string;
  member_id: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  reason: string | null;
  status: string;
  created_at: string;
}

export interface Holiday {
  id: string;
  workspace_id: string;
  name: string;
  date: string;
}

export function useAttendance() {
  const { workspaceId, loading: wsLoading } = useWorkspaceId();
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true);
    const [a, l, h] = await Promise.all([
      supabase.from("attendance").select("*").eq("workspace_id", workspaceId).order("date", { ascending: false }).limit(1000),
      supabase.from("leave_requests").select("*").eq("workspace_id", workspaceId).order("created_at", { ascending: false }),
      supabase.from("holidays").select("*").eq("workspace_id", workspaceId).order("date", { ascending: true }),
    ]);
    setRecords((a.data ?? []) as AttendanceRecord[]);
    setLeaves((l.data ?? []) as LeaveRequest[]);
    setHolidays((h.data ?? []) as Holiday[]);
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

  const todayStr = new Date().toISOString().slice(0, 10);

  const checkIn = useCallback(
    async (memberId: string) => {
      if (!workspaceId) return;
      const now = new Date();
      const late = now.getHours() >= 10;
      await supabase.from("attendance").upsert(
        {
          workspace_id: workspaceId,
          member_id: memberId,
          date: todayStr,
          check_in: now.toISOString(),
          status: late ? "late" : "present",
        },
        { onConflict: "workspace_id,member_id,date" }
      );
      await load();
    },
    [workspaceId, todayStr, load]
  );

  const checkOut = useCallback(
    async (memberId: string) => {
      if (!workspaceId) return;
      await supabase
        .from("attendance")
        .update({ check_out: new Date().toISOString() })
        .eq("workspace_id", workspaceId)
        .eq("member_id", memberId)
        .eq("date", todayStr);
      await load();
    },
    [workspaceId, todayStr, load]
  );

  const setStatus = useCallback(
    async (memberId: string, date: string, status: string) => {
      if (!workspaceId) return;
      await supabase
        .from("attendance")
        .upsert({ workspace_id: workspaceId, member_id: memberId, date, status }, { onConflict: "workspace_id,member_id,date" });
      await load();
    },
    [workspaceId, load]
  );

  const requestLeave = useCallback(
    async (input: { member_id: string; leave_type: string; start_date: string; end_date: string; reason?: string }) => {
      if (!workspaceId) return { error: new Error("No workspace") };
      const { error } = await supabase.from("leave_requests").insert({ ...input, workspace_id: workspaceId });
      if (!error) await load();
      return { error };
    },
    [workspaceId, load]
  );

  const decideLeave = useCallback(
    async (id: string, status: "approved" | "rejected") => {
      await supabase.from("leave_requests").update({ status }).eq("id", id);
      await load();
    },
    [load]
  );

  const addHoliday = useCallback(
    async (name: string, date: string) => {
      if (!workspaceId) return;
      await supabase.from("holidays").insert({ workspace_id: workspaceId, name, date });
      await load();
    },
    [workspaceId, load]
  );

  const deleteHoliday = useCallback(
    async (id: string) => {
      await supabase.from("holidays").delete().eq("id", id);
      await load();
    },
    [load]
  );

  return {
    workspaceId,
    records,
    leaves,
    holidays,
    loading: loading || wsLoading,
    reload: load,
    checkIn,
    checkOut,
    setStatus,
    requestLeave,
    decideLeave,
    addHoliday,
    deleteHoliday,
  };
}
