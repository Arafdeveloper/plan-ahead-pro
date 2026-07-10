import { useCallback, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspaceId } from "./useWorkspaceId";

export interface ClarityInsight {
  metricName: string;
  information: Array<Record<string, string>>;
}

export function useClarityMetrics() {
  const { workspaceId } = useWorkspaceId();
  const [data, setData] = useState<ClarityInsight[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [days, setDays] = useState(1);

  const fetchMetrics = useCallback(async (numOfDays = 1) => {
    if (!workspaceId) return;
    setLoading(true); setError(null);
    const { data: resp, error: err } = await supabase.functions.invoke("clarity-metrics", {
      body: { workspaceId, numOfDays },
    });
    setLoading(false);
    if (err) { setError(err.message); return; }
    if ((resp as any)?.error) { setError((resp as any).error); return; }
    setData((resp as any).data as ClarityInsight[]);
    setDays((resp as any).days ?? numOfDays);
  }, [workspaceId]);

  return { data, loading, error, days, fetchMetrics };
}

export interface BreakdownRow {
  key: string;
  sessions: number;
  users: number;
  botSessions: number;
}

export interface UrlRow {
  url: string;
  count: number;
}

// Helpers to derive summary metrics from Clarity insights payload
export function summarize(insights: ClarityInsight[] | null) {
  if (!insights) return null;
  const get = (name: string) => insights.find((i) => i.metricName === name);

  const sumField = (metric: string, field: string) => {
    const m = get(metric);
    if (!m) return 0;
    return m.information.reduce((s, row) => s + Number(row[field] ?? 0), 0);
  };

  const traffic = get("Traffic");
  const totalSessions = traffic
    ? traffic.information.reduce((s, r) => s + Number(r.totalSessionCount ?? 0), 0)
    : 0;
  const totalUsers = traffic
    ? traffic.information.reduce((s, r) => s + Number(r.distantUserCount ?? 0), 0)
    : 0;
  const botSessions = traffic
    ? traffic.information.reduce((s, r) => s + Number(r.totalBotSessionCount ?? 0), 0)
    : 0;

  // Breakdown builder — Clarity returns one row per dimension value with a dimension key
  // e.g. { Device: "Mobile", totalSessionCount: "123", distantUserCount: "80", totalBotSessionCount: "2" }
  const breakdown = (dimensionKey: string): BreakdownRow[] => {
    if (!traffic) return [];
    const map = new Map<string, BreakdownRow>();
    for (const row of traffic.information) {
      const key = String(row[dimensionKey] ?? "").trim();
      if (!key) continue;
      const prev = map.get(key) ?? { key, sessions: 0, users: 0, botSessions: 0 };
      prev.sessions += Number(row.totalSessionCount ?? 0);
      prev.users += Number(row.distantUserCount ?? 0);
      prev.botSessions += Number(row.totalBotSessionCount ?? 0);
      map.set(key, prev);
    }
    return [...map.values()].sort((a, b) => b.sessions - a.sessions);
  };

  // Top URLs — Clarity groups friction metrics by URL when available
  const topUrls = (metric: string, field = "subTotal"): UrlRow[] => {
    const m = get(metric);
    if (!m) return [];
    const map = new Map<string, number>();
    for (const row of m.information) {
      const url = String(row.Url ?? row.url ?? row.URL ?? "").trim();
      if (!url) continue;
      map.set(url, (map.get(url) ?? 0) + Number(row[field] ?? 0));
    }
    return [...map.entries()]
      .map(([url, count]) => ({ url, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  };

  const popularPages = get("PopularPages");
  const topPages: UrlRow[] = popularPages
    ? popularPages.information
        .map((r) => ({
          url: String(r.Url ?? r.url ?? r.URL ?? "").trim(),
          count: Number(r.sessionsCount ?? r.subTotal ?? 0),
        }))
        .filter((r) => r.url)
        .sort((a, b) => b.count - a.count)
        .slice(0, 5)
    : [];

  return {
    totalSessions,
    totalUsers,
    botSessions,
    engagedSessions: sumField("EngagedSessionCount", "sessionsCount"),
    scrollDepth: Number(get("ScrollDepth")?.information[0]?.averageScrollDepth ?? 0),
    avgEngagementSec: Number(get("AverageEngagementTime")?.information[0]?.averageEngagementTime ?? 0),
    rageClicks: sumField("RageClickCount", "subTotal"),
    deadClicks: sumField("DeadClickCount", "subTotal"),
    quickbacks: sumField("QuickbackClickCount", "subTotal"),
    excessiveScroll: sumField("ExcessiveScroll", "subTotal"),
    jsErrors: sumField("ScriptErrorCount", "subTotal"),
    byDevice: breakdown("Device"),
    byOS: breakdown("OS"),
    byCountry: breakdown("Country"),
    byBrowser: [] as BreakdownRow[],
    byReferrer: [] as BreakdownRow[],
    topPages,
    topRageUrls: topUrls("RageClickCount"),
    topDeadUrls: topUrls("DeadClickCount"),
    pagesPerSession: 0,
    newUserSessions: 0,
    returningUserSessions: 0,
    performance: { score: 0, lcp: "", inp: "", cls: "" },
    botBreakdown: [] as BreakdownRow[],
    dateRange: "",
    projectName: "",
  };
}

export type ClaritySummary = NonNullable<ReturnType<typeof summarize>>;
