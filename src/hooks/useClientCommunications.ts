import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspaceId } from "@/hooks/useWorkspaceId";
import type { CommType } from "@/lib/client-utils";

export interface Communication {
  id: string;
  workspace_id: string;
  client_id: string;
  type: string;
  summary: string;
  logged_by: string | null;
  logged_by_name: string | null;
  created_at: string;
}

export function useClientCommunications(clientId?: string) {
  const { workspaceId } = useWorkspaceId();
  const { user } = useAuth();
  const [items, setItems] = useState<Communication[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!clientId) return;
    const { data } = await supabase
      .from("client_communications")
      .select("*")
      .eq("client_id", clientId)
      .order("created_at", { ascending: false });
    setItems((data ?? []) as Communication[]);
    setLoading(false);
  }, [clientId]);

  useEffect(() => {
    load();
  }, [load]);

  const logCommunication = useCallback(
    async (input: { type: CommType; summary: string; created_at?: string }) => {
      if (!workspaceId || !clientId) return { error: new Error("Missing context") };
      const { error } = await supabase.from("client_communications").insert({
        workspace_id: workspaceId,
        client_id: clientId,
        type: input.type,
        summary: input.summary,
        logged_by: user?.id ?? null,
        logged_by_name: user?.email ?? null,
        ...(input.created_at ? { created_at: input.created_at } : {}),
      });
      if (!error) {
        await supabase
          .from("clients")
          .update({ last_activity_at: new Date().toISOString() })
          .eq("id", clientId);
        await load();
      }
      return { error };
    },
    [workspaceId, clientId, user, load]
  );

  const deleteCommunication = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("client_communications").delete().eq("id", id);
      if (!error) await load();
      return { error };
    },
    [load]
  );

  return { items, loading, reload: load, logCommunication, deleteCommunication };
}
