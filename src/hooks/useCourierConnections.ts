import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspaceId } from "@/hooks/useWorkspaceId";

export type CourierId = "steadfast" | "pathao" | "redx" | "paperfly";
export type CourierConnectionStatus = {
  courier: CourierId;
  is_enabled: boolean;
  last_synced_at: string | null;
  last_sync_error: string | null;
  updated_at: string;
};

export function useCourierConnections() {
  const { workspaceId, loading: workspaceLoading } = useWorkspaceId();
  const [connections, setConnections] = useState<CourierConnectionStatus[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!workspaceId) {
      setConnections([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.functions.invoke("courier-connections", {
      body: { action: "list", workspace_id: workspaceId },
    });
    if (!error && Array.isArray(data?.connections)) setConnections(data.connections as CourierConnectionStatus[]);
    setLoading(false);
    return { error };
  }, [workspaceId]);

  useEffect(() => {
    if (!workspaceLoading) void reload();
  }, [workspaceLoading, reload]);

  const save = useCallback(async (courier: CourierId, credentials: Record<string, string>) => {
    if (!workspaceId) return { error: new Error("Workspace not found") };
    const { error } = await supabase.functions.invoke("courier-connections", {
      body: { action: "save", workspace_id: workspaceId, courier, credentials },
    });
    if (!error) await reload();
    return { error };
  }, [workspaceId, reload]);

  const remove = useCallback(async (courier: CourierId) => {
    if (!workspaceId) return { error: new Error("Workspace not found") };
    const { error } = await supabase.functions.invoke("courier-connections", {
      body: { action: "delete", workspace_id: workspaceId, courier },
    });
    if (!error) await reload();
    return { error };
  }, [workspaceId, reload]);

  return { workspaceId, connections, loading: loading || workspaceLoading, reload, save, remove };
}