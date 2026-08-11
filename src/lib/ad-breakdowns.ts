// Registry + parsing helpers for Meta ad breakdown visualisations.

export type ChartKind = "donut" | "bar" | "line";

export interface BreakdownDef {
  id: string;
  label: string;
  /** Meta `breakdowns=` param. Empty when time_increment is used instead. */
  key: string;
  chart: ChartKind;
  /** Dimension fields present on each Meta row, used to build the label. */
  dims: string[];
  timeIncrement?: number;
}

export const BREAKDOWNS: BreakdownDef[] = [
  { id: "gender", label: "Gender", key: "gender", chart: "donut", dims: ["gender"] },
  { id: "country", label: "Country / Region", key: "country", chart: "bar", dims: ["country"] },
  {
    id: "placement",
    label: "Placement",
    key: "publisher_platform,platform_position",
    chart: "donut",
    dims: ["publisher_platform", "platform_position"],
  },
  { id: "age", label: "Age", key: "age", chart: "bar", dims: ["age"] },
  { id: "age_gender", label: "Age & Gender", key: "age,gender", chart: "bar", dims: ["age", "gender"] },
  { id: "platform", label: "Platform", key: "publisher_platform", chart: "donut", dims: ["publisher_platform"] },
  { id: "device", label: "Device", key: "impression_device", chart: "donut", dims: ["impression_device"] },
  { id: "day", label: "Day", key: "day", chart: "line", dims: ["date_start"], timeIncrement: 1 },
  {
    id: "hour",
    label: "Time of Day",
    key: "hourly_stats_aggregated_by_advertiser_time_zone",
    chart: "bar",
    dims: ["hourly_stats_aggregated_by_advertiser_time_zone"],
  },
  {
    id: "demographics",
    label: "Demographics",
    key: "age,gender,country",
    chart: "bar",
    dims: ["age", "gender", "country"],
  },
];

export const DEFAULT_BREAKDOWNS = ["gender", "country", "placement"];

export const byId = (id: string) => BREAKDOWNS.find(b => b.id === id);

export type MetricKey = "spend" | "impressions" | "clicks" | "purchases" | "revenue" | "roas" | "ctr";

export const METRIC_OPTIONS: { key: MetricKey; label: string }[] = [
  { key: "spend", label: "Spend" },
  { key: "impressions", label: "Impressions" },
  { key: "clicks", label: "Clicks" },
  { key: "purchases", label: "Purchases" },
  { key: "revenue", label: "Revenue" },
  { key: "roas", label: "ROAS" },
];

export interface BreakdownPoint {
  label: string;
  spend: number;
  impressions: number;
  clicks: number;
  purchases: number;
  revenue: number;
  ctr: number;
  roas: number;
}

const num = (v: unknown) => {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? "0"));
  return Number.isFinite(n) ? n : 0;
};

const findAction = (arr: any, type: string) => {
  if (!Array.isArray(arr)) return 0;
  for (const a of arr) if (a?.action_type === type) return num(a.value);
  return 0;
};

const prettyDim = (v: string) =>
  String(v)
    .replace(/_/g, " ")
    .replace(/\b\w/g, c => c.toUpperCase());

export function rowLabel(raw: any, def: BreakdownDef): string {
  const parts = def.dims
    .map(d => raw?.[d])
    .filter(v => v !== undefined && v !== null && v !== "")
    .map(v => (def.id === "hour" ? String(v).slice(0, 5) : prettyDim(String(v))));
  return parts.length ? parts.join(" · ") : "Unknown";
}

/** Aggregate raw Meta rows into chart points, sorted by spend desc (label asc for time series). */
export function aggregateRows(rows: any[], def: BreakdownDef): BreakdownPoint[] {
  const map = new Map<string, BreakdownPoint>();
  for (const raw of rows) {
    const label = rowLabel(raw, def);
    const cur =
      map.get(label) ??
      { label, spend: 0, impressions: 0, clicks: 0, purchases: 0, revenue: 0, ctr: 0, roas: 0 };
    cur.spend += num(raw.spend);
    cur.impressions += num(raw.impressions);
    cur.clicks += num(raw.clicks);
    cur.purchases += findAction(raw.actions, "purchase");
    cur.revenue += findAction(raw.action_values, "purchase");
    map.set(label, cur);
  }
  const out = Array.from(map.values()).map(p => ({
    ...p,
    ctr: p.impressions > 0 ? (p.clicks / p.impressions) * 100 : 0,
    roas: p.spend > 0 ? p.revenue / p.spend : 0,
  }));
  if (def.chart === "line" || def.id === "hour") {
    return out.sort((a, b) => a.label.localeCompare(b.label));
  }
  return out.sort((a, b) => b.spend - a.spend);
}

export function formatValue(v: number, metric: MetricKey): string {
  switch (metric) {
    case "spend":
    case "revenue":
      return `$${v.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
    case "roas":
      return `${v.toFixed(2)}x`;
    case "ctr":
      return `${v.toFixed(2)}%`;
    default:
      return v.toLocaleString(undefined, { maximumFractionDigits: 0 });
  }
}

export const CHART_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];
