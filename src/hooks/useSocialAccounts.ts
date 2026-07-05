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
    const [{ data: socialRows }, { data: pageRows }] = await Promise.all([
      supabase.from("social_accounts").select("*").eq("workspace_id", workspaceId),
      supabase.from("connected_pages").select("*").eq("workspace_id", workspaceId),
    ]);

    const merged: SocialAccount[] = [...((socialRows ?? []) as SocialAccount[])];
    const has = (p: string) => merged.some(a => a.platform === p && a.is_connected);

    // Reuse Facebook / Instagram pages already connected via Social Leads inbox
    for (const p of (pageRows ?? []) as any[]) {
      if (!has("facebook")) {
        merged.push({
          id: `page-fb-${p.id}`,
          workspace_id: workspaceId,
          platform: "facebook",
          account_name: p.page_name ?? "Facebook Page",
          account_id: p.page_id ?? null,
          followers: p.followers_count ?? 0,
          is_connected: true,
          connected_at: p.created_at ?? new Date().toISOString(),
        });
      }
      if (p.instagram_business_id && !has("instagram")) {
        merged.push({
          id: `page-ig-${p.id}`,
          workspace_id: workspaceId,
          platform: "instagram",
          account_name: p.instagram_username ? `@${p.instagram_username}` : "Instagram",
          account_id: p.instagram_business_id,
          followers: 0,
          is_connected: true,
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
