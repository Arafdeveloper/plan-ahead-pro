import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type PlatformKey = "facebook" | "instagram" | "linkedin";

export interface PlatformMetrics {
  followers: number;
  posts30d: number;
  messages30d: number;
  engagement: number; // %
  growth: number; // % (0 without history)
  trend: { d: number; v: number }[]; // 30 buckets
  topPost: string | null;
}

export interface SocialAnalytics {
  loading: boolean;
  perPlatform: Record<PlatformKey, PlatformMetrics>;
  heatmap: number[][]; // 7 x 24
}

const PLATFORMS: PlatformKey[] = ["facebook", "instagram", "linkedin"];

const emptyPlatform = (): PlatformMetrics => ({
  followers: 0,
  posts30d: 0,
  messages30d: 0,
  engagement: 0,
  growth: 0,
  trend: Array.from({ length: 30 }, (_, i) => ({ d: i + 1, v: 0 })),
  topPost: null,
});

export function useSocialAnalytics(workspaceId: string | null): SocialAnalytics & { refresh: () => void } {
  const [state, setState] = useState<SocialAnalytics>({
    loading: true,
    perPlatform: {
      facebook: emptyPlatform(),
      instagram: emptyPlatform(),
      linkedin: emptyPlatform(),
    },
    heatmap: Array.from({ length: 7 }, () => Array(24).fill(0)),
  });

  const load = useCallback(async () => {
    if (!workspaceId) return;
    setState(s => ({ ...s, loading: true }));

    const now = new Date();
    const d30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const d90 = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString();

    const [accountsRes, pagesRes, postsRes, convRes] = await Promise.all([
      supabase.from("social_accounts").select("platform,followers,is_connected").eq("workspace_id", workspaceId),
      supabase.from("connected_pages").select("fan_count,is_active").eq("workspace_id", workspaceId).eq("platform", "facebook"),
      supabase.from("scheduled_posts").select("platforms,content,created_at").eq("workspace_id", workspaceId).gte("created_at", d30),
      supabase.from("social_conversations").select("platform,created_at").eq("workspace_id", workspaceId).gte("created_at", d90),
    ]);

    const perPlatform: Record<PlatformKey, PlatformMetrics> = {
      facebook: emptyPlatform(),
      instagram: emptyPlatform(),
      linkedin: emptyPlatform(),
    };

    // Followers
    for (const row of (accountsRes.data ?? []) as any[]) {
      const p = row.platform as PlatformKey;
      if (!perPlatform[p]) continue;
      if (row.is_connected) perPlatform[p].followers += row.followers ?? 0;
    }
    // FB fan_count fallback
    if (perPlatform.facebook.followers === 0) {
      for (const p of (pagesRes.data ?? []) as any[]) {
        if (p.is_active) perPlatform.facebook.followers += p.fan_count ?? 0;
      }
    }

    // Posts (30d) + latest post per platform
    const latestByPlatform: Record<string, { at: number; content: string }> = {};
    for (const row of (postsRes.data ?? []) as any[]) {
      const platforms: string[] = row.platforms ?? [];
      const t = new Date(row.created_at).getTime();
      for (const pl of platforms) {
        if (!(pl in perPlatform)) continue;
        perPlatform[pl as PlatformKey].posts30d += 1;
        if (!latestByPlatform[pl] || t > latestByPlatform[pl].at) {
          latestByPlatform[pl] = { at: t, content: row.content ?? "" };
        }
      }
    }
    for (const pl of PLATFORMS) {
      if (latestByPlatform[pl]) perPlatform[pl].topPost = latestByPlatform[pl].content.slice(0, 140);
    }

    // Conversations: 30d trend + messages + 90d heatmap
    const heatmap = Array.from({ length: 7 }, () => Array(24).fill(0));
    const trendBuckets: Record<PlatformKey, number[]> = {
      facebook: Array(30).fill(0),
      instagram: Array(30).fill(0),
      linkedin: Array(30).fill(0),
    };
    const startOfDay = new Date(now); startOfDay.setHours(0, 0, 0, 0);
    for (const row of (convRes.data ?? []) as any[]) {
      const p = row.platform as PlatformKey;
      const dt = new Date(row.created_at);
      heatmap[dt.getDay()][dt.getHours()] += 1;
      if (p in trendBuckets && dt.getTime() >= now.getTime() - 30 * 24 * 60 * 60 * 1000) {
        const daysAgo = Math.floor((startOfDay.getTime() - new Date(dt).setHours(0, 0, 0, 0)) / 86400000);
        const idx = 29 - daysAgo;
        if (idx >= 0 && idx < 30) trendBuckets[p][idx] += 1;
        perPlatform[p].messages30d += 1;
      }
    }
    // Normalize heatmap
    const hMax = Math.max(1, ...heatmap.flat());
    const heatmapNorm = heatmap.map(row => row.map(v => v / hMax));

    for (const pl of PLATFORMS) {
      perPlatform[pl].trend = trendBuckets[pl].map((v, i) => ({ d: i + 1, v }));
      const f = perPlatform[pl].followers;
      perPlatform[pl].engagement = f > 0
        ? Math.round((perPlatform[pl].messages30d / f) * 1000) / 10
        : 0;
    }

    setState({ loading: false, perPlatform, heatmap: heatmapNorm });
  }, [workspaceId]);

  useEffect(() => { load(); }, [load]);

  return { ...state, refresh: load };
}
