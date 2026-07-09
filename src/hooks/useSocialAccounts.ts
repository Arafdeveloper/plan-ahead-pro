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

interface ConnectedPageRow {
  id: string;
  page_id: string | null;
  page_name: string | null;
  fan_count: number | null;
  is_active: boolean | null;
  created_at: string | null;
}

export function useSocialAccounts(workspaceId: string | null) {
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true);
    const [{ data: socialRows }, { data: pageRows }] = await Promise.all([
      supabase
        .from("social_accounts")
        .select("id,workspace_id,platform,account_name,account_id,followers,is_connected,connected_at")
        .eq("workspace_id", workspaceId),
      supabase
        .from("connected_pages")
        .select("id,page_id,page_name,fan_count,is_active,created_at")
        .eq("workspace_id", workspaceId),
    ]);

    const merged: SocialAccount[] = [...((socialRows ?? []) as SocialAccount[])];
    const hasFacebookAccounts = merged.some((account) => account.platform === "facebook");

    // Reuse Facebook / Instagram pages already connected via Social Leads inbox
    for (const p of (pageRows ?? []) as ConnectedPageRow[]) {
      if (!hasFacebookAccounts && p.page_id) {
        merged.push({
          id: `page-fb-${p.id}`,
          workspace_id: workspaceId,
          platform: "facebook",
          account_name: p.page_name ?? "Facebook Page",
          account_id: p.page_id ?? null,
          followers: p.fan_count ?? 0,
          is_connected: p.is_active !== false,
          connected_at: p.created_at ?? new Date().toISOString(),
        });
      }
    }

    setAccounts(merged);
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => { refresh(); }, [refresh]);

  const upsertMock = useCallback(async (platform: string) => {
    if (!workspaceId) return;
    const existing = accounts.find(a => a.platform === platform);
    const names: Record<string, string> = {
      facebook: "AdliQ Facebook Page",
      instagram: "@adliq",
      linkedin: "AdliQ",
    };
    const followers = Math.floor(2000 + Math.random() * 12000);
    if (existing) {
      await supabase.from("social_accounts")
        .update({ is_connected: true, account_name: names[platform] ?? `Demo ${platform}`, followers, connected_at: new Date().toISOString() })
        .eq("id", existing.id);
    } else {
      await supabase.from("social_accounts").insert({
        workspace_id: workspaceId,
        platform,
        account_name: names[platform] ?? `Demo ${platform}`,
        is_connected: true,
        followers,
      });
    }
    await refresh();
  }, [workspaceId, accounts, refresh]);

  return { accounts, loading, refresh, upsertMock };
}
