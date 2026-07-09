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
  };
}
