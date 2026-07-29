import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspaceId } from "@/hooks/useWorkspaceId";
import {
  type ChecklistItem,
  type OnboardingStage,
  freshChecklist,
} from "@/lib/client-utils";

export interface OnboardingRow {
  id: string;
  workspace_id: string;
  client_id: string;
  stage: string;
  checklist: ChecklistItem[];
  assigned_member: string | null;
  stage_entered_at: string;
  started_at: string;
  completed_at: string | null;
}

export function useOnboarding() {
  const { workspaceId, loading: wsLoading } = useWorkspaceId();
  const [rows, setRows] = useState<OnboardingRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!workspaceId) return;
    const { data } = await supabase
      .from("onboarding_progress")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("started_at", { ascending: true });
    setRows(
      ((data ?? []) as unknown[]).map((r) => {
        const row = r as OnboardingRow;
        return {
          ...row,
          checklist: Array.isArray(row.checklist) ? row.checklist : freshChecklist(),
        };
      })
    );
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

  const startOnboarding = useCallback(
    async (clientId: string, assignedMember: string | null) => {
      if (!workspaceId) return { error: new Error("No workspace") };
      const { error } = await supabase.from("onboarding_progress").insert({
        workspace_id: workspaceId,
        client_id: clientId,
        stage: "New",
        checklist: freshChecklist() as never,
        assigned_member: assignedMember,
      });
      if (!error) await load();
      return { error };
    },
    [workspaceId, load]
  );

  const setStage = useCallback(
    async (id: string, stage: OnboardingStage) => {
      const { error } = await supabase
        .from("onboarding_progress")
        .update({
          stage,
          stage_entered_at: new Date().toISOString(),
          completed_at: stage === "Live" ? new Date().toISOString() : null,
        })
        .eq("id", id);
      if (!error) await load();
      return { error };
    },
    [load]
  );

  const toggleItem = useCallback(
    async (row: OnboardingRow, key: string, done: boolean) => {
      const checklist = row.checklist.map((i) => (i.key === key ? { ...i, done } : i));
      const allDone = checklist.every((i) => i.done);
      const contractSigned = checklist.find((i) => i.key === "contract_signed")?.done;

      let stage = row.stage;
      // Auto-actions
      if (allDone) stage = "Live";
      else if (contractSigned && row.stage === "New") stage = "Documents Collected";

      const stageChanged = stage !== row.stage;
      const { error } = await supabase
        .from("onboarding_progress")
        .update({
          checklist: checklist as never,
          stage,
          ...(stageChanged ? { stage_entered_at: new Date().toISOString() } : {}),
          completed_at: stage === "Live" ? new Date().toISOString() : null,
        })
        .eq("id", row.id);

      if (!error && stage === "Live" && row.stage !== "Live") {
        // Seed a health entry so the client immediately appears on the health chart.
        const period = new Date();
        period.setDate(1);
        await supabase.from("client_health_history").upsert(
          {
            workspace_id: row.workspace_id,
            client_id: row.client_id,
            period: period.toISOString().slice(0, 10),
            score: 100,
            breakdown: {} as never,
          },
          { onConflict: "client_id,period" }
        );
      }
      if (!error) await load();
      return { error, stageChanged, stage };
    },
    [load]
  );

  const removeOnboarding = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("onboarding_progress").delete().eq("id", id);
      if (!error) await load();
      return { error };
    },
    [load]
  );

  return { workspaceId, rows, loading, reload: load, startOnboarding, setStage, toggleItem, removeOnboarding };
}
