import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { canManage, canView, type PortalPermissions } from "@/lib/portal-sections";

export interface PortalSessionRow {
  id: string;
  workspace_id: string;
  client_id: string;
  portal_email: string;
  is_active: boolean;
  visible_sections: string[];
  campaign_ids: string[];
  ad_account_ids: string[];
  permissions: PortalPermissions;
}

/**
 * Detects whether the signed-in user is a client-portal user (not an agency member)
 * and returns what they are allowed to see/do.
 *
 * RLS only exposes the caller's own portal row, so a plain select is enough.
 */
export function usePortalSession() {
  const { user, loading: authLoading } = useAuth();
  const [access, setAccess] = useState<PortalSessionRow | null>(null);
  const [isAgencyMember, setIsAgencyMember] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) {
      setAccess(null);
      setIsAgencyMember(false);
      setLoading(false);
      return;
    }
    setLoading(true);
    const [{ data: members }, { data: portal }] = await Promise.all([
      supabase.from("workspace_members").select("workspace_id").eq("user_id", user.id).limit(1),
      supabase
        .from("client_portal_access")
        .select("id, workspace_id, client_id, portal_email, is_active, visible_sections, campaign_ids, ad_account_ids, permissions")
        .eq("is_active", true)
        .limit(1),
    ]);

    const agency = !!members?.[0]?.workspace_id;
    setIsAgencyMember(agency);

    const row = portal?.[0] as any;
    // Agency members always win: their own row (if any) must not downgrade them.
    setAccess(!agency && row ? ({ ...row, permissions: (row.permissions ?? {}) as PortalPermissions } as PortalSessionRow) : null);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    load();
  }, [authLoading, load]);

  return {
    loading: loading || authLoading,
    access,
    isPortalClient: !!access,
    isAgencyMember,
    workspaceId: access?.workspace_id ?? null,
    permissions: access?.permissions ?? null,
    canView: (section: string) => canView(access?.permissions, section),
    canManage: (section: string) => canManage(access?.permissions, section),
    reload: load,
  };
}
