import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspaceId } from "@/hooks/useWorkspaceId";

export interface PortalAccess {
  id: string;
  workspace_id: string;
  client_id: string;
  portal_email: string;
  is_active: boolean;
  visible_sections: string[];
  campaign_ids: string[];
  ad_account_ids: string[];
  permissions: Record<string, "view" | "manage">;
  last_login: string | null;
  created_at: string;
}

export function usePortalAccess() {
  const { workspaceId, loading: wsLoading } = useWorkspaceId();
  const [rows, setRows] = useState<PortalAccess[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!workspaceId) return;
    const { data } = await supabase
      .from("client_portal_access")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false });
    setRows((data ?? []) as PortalAccess[]);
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

  const provisionLogin = useCallback(
    async (accessId: string, reset = false) => {
      const { data, error } = await supabase.functions.invoke("portal-invite", {
        body: { access_id: accessId, reset },
      });
      if (error) return { error, credentials: null };
      const payload = data as { email: string; password: string | null; created: boolean };
      await load();
      return { error: null, credentials: payload };
    },
    [load]
  );

  const grantAccess = useCallback(
    async (input: {
      client_id: string;
      portal_email: string;
      visible_sections: string[];
      campaign_ids?: string[];
      permissions?: Record<string, "view" | "manage">;
    }) => {
      if (!workspaceId) return { error: new Error("No workspace"), credentials: null };
      const { data, error } = await supabase
        .from("client_portal_access")
        .insert({ workspace_id: workspaceId, ...input })
        .select("id")
        .single();
      if (error) return { error, credentials: null };
      const res = await provisionLogin(data.id);
      await load();
      return { error: res.error, credentials: res.credentials };
    },
    [workspaceId, load, provisionLogin]
  );


  const updateAccess = useCallback(
    async (id: string, patch: Partial<PortalAccess>) => {
      const { error } = await supabase.from("client_portal_access").update(patch).eq("id", id);
      if (!error) await load();
      return { error };
    },
    [load]
  );

  const revokeAccess = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("client_portal_access").delete().eq("id", id);
      if (!error) await load();
      return { error };
    },
    [load]
  );

  return { workspaceId, rows, loading, reload: load, grantAccess, updateAccess, revokeAccess, provisionLogin };
}
