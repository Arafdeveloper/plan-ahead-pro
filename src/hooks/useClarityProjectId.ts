import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspaceId } from "./useWorkspaceId";

export function useClarityProjectId() {
  const { workspaceId } = useWorkspaceId();
  const [projectId, setProjectId] = useState<string | null>(null);
  const [apiToken, setApiToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!workspaceId) { setProjectId(null); setApiToken(null); setLoading(false); return; }
    setLoading(true);
    const { data } = await supabase
      .from("workspaces")
      .select("clarity_project_id, clarity_api_token")
      .eq("id", workspaceId)
      .maybeSingle();
    setProjectId((data as any)?.clarity_project_id ?? null);
    setApiToken((data as any)?.clarity_api_token ?? null);
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => { load(); }, [load]);

  const save = useCallback(async (value: string) => {
    if (!workspaceId) return { error: new Error("No workspace") };
    setSaving(true);
    const clean = value.trim() || null;
    const { error } = await supabase
      .from("workspaces")
      .update({ clarity_project_id: clean } as any)
      .eq("id", workspaceId);
    setSaving(false);
    if (!error) setProjectId(clean);
    return { error };
  }, [workspaceId]);

  const saveToken = useCallback(async (value: string) => {
    if (!workspaceId) return { error: new Error("No workspace") };
    setSaving(true);
    const clean = value.trim() || null;
    const { error } = await supabase
      .from("workspaces")
      .update({ clarity_api_token: clean } as any)
      .eq("id", workspaceId);
    setSaving(false);
    if (!error) setApiToken(clean);
    return { error };
  }, [workspaceId]);

  return { projectId, apiToken, loading, saving, save, saveToken, reload: load };
}
