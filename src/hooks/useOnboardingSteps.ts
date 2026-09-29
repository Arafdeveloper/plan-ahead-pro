import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const ONBOARDING_STEPS = [
  { key: "contract", label: "Contract Signed" },
  { key: "ad_access", label: "Ad Account Access Granted" },
  { key: "bm_setup", label: "Business Manager Setup" },
  { key: "structure", label: "Campaign Structure Created" },
  { key: "launch", label: "First Campaign Launched" },
] as const;

export interface OnboardingStep {
  id: string;
  client_id: string;
  step_key: string;
  done: boolean;
  completed_at: string | null;
  notes: string | null;
}

const db = supabase as unknown as { from: (t: string) => any };

export function useOnboardingSteps(workspaceId: string | null, onComplete?: () => void) {
  const [steps, setSteps] = useState<OnboardingStep[]>([]);

  const load = useCallback(async () => {
    if (!workspaceId) return;
    const { data } = await db.from("client_onboarding_steps").select("*").eq("workspace_id", workspaceId);
    setSteps((data ?? []) as OnboardingStep[]);
  }, [workspaceId]);

  useEffect(() => { load(); }, [load]);

  const save = useCallback(
    async (clientId: string, stepKey: string, patch: { done?: boolean; notes?: string | null }) => {
      if (!workspaceId) return;
      const existing = steps.find((s) => s.client_id === clientId && s.step_key === stepKey);
      const done = patch.done ?? existing?.done ?? false;
      const row = {
        workspace_id: workspaceId,
        client_id: clientId,
        step_key: stepKey,
        done,
        notes: patch.notes !== undefined ? patch.notes : existing?.notes ?? null,
        completed_at: done ? existing?.completed_at ?? new Date().toISOString() : null,
      };
      await db.from("client_onboarding_steps").upsert(row, { onConflict: "client_id,step_key" });
      await load();
      const doneCount = ONBOARDING_STEPS.filter((s) =>
        s.key === stepKey ? done : steps.find((x) => x.client_id === clientId && x.step_key === s.key)?.done
      ).length;
      if (doneCount === ONBOARDING_STEPS.length) onComplete?.();
    },
    [workspaceId, steps, load, onComplete]
  );

  return { steps, save, reload: load };
}
