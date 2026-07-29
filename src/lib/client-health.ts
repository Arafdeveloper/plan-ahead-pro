import { supabase } from "@/integrations/supabase/client";

export interface HealthBreakdown {
  campaignPerformance: number; // 0-1
  responseTime: number;
  paymentTimeliness: number;
  communicationFrequency: number;
  satisfaction: number;
}

export const HEALTH_WEIGHTS = {
  campaignPerformance: 30,
  responseTime: 20,
  paymentTimeliness: 25,
  communicationFrequency: 15,
  satisfaction: 10,
} as const;

export const HEALTH_LABELS: Record<keyof HealthBreakdown, string> = {
  campaignPerformance: "Campaign performance",
  responseTime: "Response time to client",
  paymentTimeliness: "Payment timeliness",
  communicationFrequency: "Communication frequency",
  satisfaction: "Satisfaction rating",
};

export function scoreFromBreakdown(b: HealthBreakdown) {
  return Math.round(
    (Object.keys(HEALTH_WEIGHTS) as (keyof HealthBreakdown)[]).reduce(
      (sum, k) => sum + clamp01(b[k]) * HEALTH_WEIGHTS[k],
      0
    )
  );
}

function clamp01(n: number) {
  if (!Number.isFinite(n)) return 0;
  return Math.min(1, Math.max(0, n));
}

export interface RiskAlert {
  level: "warning" | "critical";
  message: string;
}

export interface ClientHealth {
  score: number;
  breakdown: HealthBreakdown;
  alerts: RiskAlert[];
  roasThisMonth: number;
  roasLastMonth: number;
  spendThisMonth: number;
  conversionsThisMonth: number;
  daysSinceLastComm: number | null;
}

function monthStart(offset = 0) {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + offset);
  d.setHours(0, 0, 0, 0);
  return d;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

/**
 * Computes a live health score from real data instead of trusting a stale column.
 */
export async function computeClientHealth(
  workspaceId: string,
  clientId: string
): Promise<ClientHealth> {
  const thisStart = monthStart(0);
  const lastStart = monthStart(-1);

  const [metricsRes, invoicesRes, commsRes, tasksRes] = await Promise.all([
    supabase
      .from("ad_metrics")
      .select("date,spend,revenue,conversions")
      .eq("workspace_id", workspaceId)
      .gte("date", iso(lastStart)),
    supabase
      .from("invoices")
      .select("due_date,paid_at,status")
      .eq("workspace_id", workspaceId)
      .eq("client_id", clientId),
    supabase
      .from("client_communications")
      .select("created_at")
      .eq("workspace_id", workspaceId)
      .eq("client_id", clientId)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("team_tasks")
      .select("client_rating,created_at,completed_at")
      .eq("workspace_id", workspaceId)
      .eq("client_id", clientId),
  ]);

  const metrics = metricsRes.data ?? [];
  const invoices = invoicesRes.data ?? [];
  const comms = commsRes.data ?? [];
  const tasks = tasksRes.data ?? [];

  // --- campaign performance ---
  const agg = (from: Date, to?: Date) =>
    metrics
      .filter((m) => {
        const d = new Date(m.date);
        return d >= from && (!to || d < to);
      })
      .reduce(
        (a, m) => ({
          spend: a.spend + Number(m.spend ?? 0),
          revenue: a.revenue + Number(m.revenue ?? 0),
          conversions: a.conversions + Number(m.conversions ?? 0),
        }),
        { spend: 0, revenue: 0, conversions: 0 }
      );

  const cur = agg(thisStart);
  const prev = agg(lastStart, thisStart);
  const roasThisMonth = cur.spend > 0 ? cur.revenue / cur.spend : 0;
  const roasLastMonth = prev.spend > 0 ? prev.revenue / prev.spend : 0;
  // ROAS of 3.0 or better is a full score.
  const campaignPerformance = roasThisMonth > 0 ? clamp01(roasThisMonth / 3) : 0.5;

  // --- payment timeliness ---
  const settled = invoices.filter((i) => i.status === "paid" || i.status === "overdue");
  const onTime = settled.filter(
    (i) => i.paid_at && i.due_date && new Date(i.paid_at) <= new Date(`${i.due_date}T23:59:59`)
  ).length;
  const overdueOpen = invoices.filter(
    (i) => i.status !== "paid" && i.due_date && new Date(i.due_date) < new Date()
  ).length;
  const paymentTimeliness = settled.length ? onTime / settled.length : overdueOpen ? 0.3 : 1;

  // --- communication frequency: expect roughly weekly contact ---
  const last30 = comms.filter(
    (c) => Date.now() - new Date(c.created_at).getTime() < 30 * 86_400_000
  ).length;
  const communicationFrequency = clamp01(last30 / 4);
  const daysSinceLastComm = comms.length
    ? Math.floor((Date.now() - new Date(comms[0].created_at).getTime()) / 86_400_000)
    : null;

  // --- response time: gap between consecutive communications (proxy for responsiveness) ---
  let responseTime = 0.6;
  if (comms.length >= 2) {
    const gaps: number[] = [];
    for (let i = 0; i < Math.min(comms.length - 1, 10); i++) {
      gaps.push(
        (new Date(comms[i].created_at).getTime() - new Date(comms[i + 1].created_at).getTime()) /
          86_400_000
      );
    }
    const avgGap = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    // <=2 days between touchpoints = perfect, >=14 days = 0
    responseTime = clamp01((14 - avgGap) / 12);
  }

  // --- satisfaction ---
  const rated = tasks.filter((t) => t.client_rating != null);
  const satisfaction = rated.length
    ? clamp01(
        rated.reduce((a, t) => a + Number(t.client_rating), 0) / rated.length / 5
      )
    : 0.7;

  const breakdown: HealthBreakdown = {
    campaignPerformance,
    responseTime,
    paymentTimeliness,
    communicationFrequency,
    satisfaction,
  };

  const alerts: RiskAlert[] = [];
  if (daysSinceLastComm === null) {
    alerts.push({ level: "warning", message: "No communication has ever been logged for this client" });
  } else if (daysSinceLastComm >= 14) {
    alerts.push({
      level: daysSinceLastComm >= 30 ? "critical" : "warning",
      message: `No communication logged in ${daysSinceLastComm} days`,
    });
  }
  if (roasLastMonth > 0 && roasThisMonth < roasLastMonth * 0.6) {
    alerts.push({
      level: "critical",
      message: `Campaign ROAS dropped ${Math.round((1 - roasThisMonth / roasLastMonth) * 100)}% this month`,
    });
  }
  if (overdueOpen > 0) {
    alerts.push({
      level: "critical",
      message: `${overdueOpen} invoice${overdueOpen > 1 ? "s are" : " is"} past the due date`,
    });
  }
  if (rated.length === 0) {
    alerts.push({ level: "warning", message: "No satisfaction rating captured yet" });
  }

  return {
    score: scoreFromBreakdown(breakdown),
    breakdown,
    alerts,
    roasThisMonth,
    roasLastMonth,
    spendThisMonth: cur.spend,
    conversionsThisMonth: cur.conversions,
    daysSinceLastComm,
  };
}

/** Persists the score on the client row and snapshots it for the trend chart. */
export async function persistHealth(
  workspaceId: string,
  clientId: string,
  health: ClientHealth
) {
  const period = iso(monthStart(0));
  await Promise.all([
    supabase.from("clients").update({ health_score: health.score }).eq("id", clientId),
    supabase
      .from("client_health_history")
      .upsert(
        {
          workspace_id: workspaceId,
          client_id: clientId,
          period,
          score: health.score,
          breakdown: health.breakdown as unknown as Record<string, number>,
        },
        { onConflict: "client_id,period" }
      ),
  ]);
}
