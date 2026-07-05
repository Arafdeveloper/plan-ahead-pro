import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface SocialAccount {
  id: string;
  workspace_id: string;
  platform: string;
  account_name: string | null;
  account_id: string | null;
  followers: number;
  is_connected: boolean;
  connected_at: string;
}

export function useSocialAccounts(workspaceId: string | null) {
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true);
    const { data } = await supabase
      .from("social_accounts")
      .select("*")
      .eq("workspace_id", workspaceId);
    setAccounts((data ?? []) as SocialAccount[]);
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => { refresh(); }, [refresh]);

  const upsertMock = useCallback(async (platform: string) => {
    if (!workspaceId) return;
    await supabase.from("social_accounts").insert({
      workspace_id: workspaceId,
      platform,
      account_name: `Demo ${platform}`,
      is_connected: false,
      followers: 0,
    });
    await refresh();
  }, [workspaceId, refresh]);

  return { accounts, loading, refresh, upsertMock };
}
