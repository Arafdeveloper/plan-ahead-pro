// Pure derivation module for the Meta Ads Auditor.
// Single source of truth: every KPI, funnel, score, and diagnosis reads from here.

export type CampaignLabel = "winner" | "scale" | "monitor" | "optimize" | "kill";

export interface RawMetaRow {
  campaign_id: string | null;
  campaign_name: string | null;
  adset_id: string | null;
  ad_id: string | null;
  effective_status: string | null;
  objective: string | null;
  date: string;
  spend: number;
  revenue: number;
  impressions: number;
  clicks: number;
  conversions: number;
  conversions_value: number | null;
  meta_raw: any;
}

export interface Delta {
  prev: number | null;
  pct: number | null;
  dir: "up" | "down" | "flat";
}

export interface Diagnosis {
  id: string;
  severity: "critical" | "warning" | "positive" | "info";
  title: string;
  recommendations: string[];
}

export interface CampaignAudit {
  campaign_id: string;
  campaign_name: string;
  objective: string | null;
  effective_status: string | null;

  // raw
  spend: number;
  revenue: number;
  impressions: number;
  reach: number;
  frequency: number | null;
  clicks: number;
  link_clicks: number;
  outbound_clicks: number;
  lpv: number;
  video_3s: number;
  thruplays: number;
  atc: number;
  ic: number;
  purchases: number;

  // computed
  ctr: number | null;
  cpm: number | null;
  cpc: number | null;
  cpa: number | null;
  aov: number | null;
  roas: number | null;
  hook_rate: number | null;
  hold_rate: number | null;
  outbound_ctr: number | null;
  lpv_rate: number | null;
  cost_per_lpv: number | null;
  atc_rate: number | null;
  checkout_rate: number | null;
  purchase_rate: number | null;
  purchase_from_checkout: number | null;
  purchase_per_100_lpv: number | null;
  revenue_per_lpv: number | null;

  // scores 0-100
  creative_score: number;
  traffic_score: number;
  landing_score: number;
  checkout_score: number;
  overall_score: number;

  campaign_label: CampaignLabel;
  deltas: Record<string, Delta>;

  // per-day series
  daily: { date: string; spend: number; revenue: number; roas: number | null }[];
}

/* ----------------------------- helpers ----------------------------- */

const safeDiv = (a: number, b: number): number | null => (b > 0 ? a / b : null);
const pct = (a: number, b: number): number | null => {
  const v = safeDiv(a, b);
  return v == null ? null : v * 100;
};

const num = (v: any): number => {
  if (typeof v === "number") return v;
  if (typeof v === "string") return parseFloat(v) || 0;
  return 0;
};

const sumActions = (arr: any): number => {
  if (!Array.isArray(arr)) return 0;
  let t = 0;
  for (const a of arr) t += num(a?.value);
  return t;
};

const actionValue = (raw: any, type: string): number => {
  if (!raw?.actions || !Array.isArray(raw.actions)) return 0;
  for (const a of raw.actions) if (a.action_type === type) return num(a.value);
  return 0;
};

/** Pull the funnel & video signals hiding in meta_raw. */
export function extractMetaSignals(raw: any) {
  const r = raw || {};
  return {
    reach: num(r.reach),
    frequency: num(r.frequency),
    inline_link_clicks: num(r.inline_link_clicks),
    outbound_clicks: sumActions(r.outbound_clicks) || actionValue(r, "outbound_click"),
    link_clicks: actionValue(r, "link_click") || num(r.inline_link_clicks),
    lpv: actionValue(r, "landing_page_view"),
    video_3s:
      sumActions(r.video_3_sec_watched_actions) || num(r.video_3_sec_watched),
    thruplays:
      sumActions(r.video_thruplay_watched_actions) ||
      num(r.video_thruplay_watched),
    atc:
      actionValue(r, "add_to_cart") ||
      actionValue(r, "offsite_conversion.fb_pixel_add_to_cart"),
    ic:
      actionValue(r, "initiate_checkout") ||
      actionValue(r, "offsite_conversion.fb_pixel_initiate_checkout"),
    purchases:
      actionValue(r, "purchase") ||
      actionValue(r, "offsite_conversion.fb_pixel_purchase") ||
      actionValue(r, "omni_purchase"),
  };
}

/* ----------------------------- benchmarks & scoring ----------------------------- */

type Band = { max: number; score: number };

// map value to 0-100 via ascending bands (higher-is-better)
const scoreBand = (v: number | null, bands: Band[]): number => {
  if (v == null) return 0;
  for (const b of bands) if (v < b.max) return b.score;
  return bands[bands.length - 1].score;
};

// inverted (lower-is-better)
const scoreBandInv = (v: number | null, bands: Band[]): number => {
  if (v == null) return 0;
  for (const b of bands) if (v < b.max) return b.score;
  return bands[bands.length - 1].score;
};

export const BENCHMARKS = {
  hook_rate: [{ max: 20, score: 40 }, { max: 30, score: 70 }, { max: Infinity, score: 95 }],
  hold_rate: [{ max: 25, score: 40 }, { max: 40, score: 70 }, { max: Infinity, score: 95 }],
  outbound_ctr: [{ max: 1, score: 40 }, { max: 2, score: 70 }, { max: Infinity, score: 95 }],
  ctr: [{ max: 1, score: 40 }, { max: 2, score: 70 }, { max: Infinity, score: 95 }],
  lpv_rate: [{ max: 60, score: 40 }, { max: 80, score: 70 }, { max: 90, score: 85 }, { max: Infinity, score: 95 }],
  purchase_rate: [{ max: 1, score: 40 }, { max: 2, score: 65 }, { max: 4, score: 85 }, { max: Infinity, score: 95 }],
  atc_rate: [{ max: 3, score: 40 }, { max: 7, score: 70 }, { max: Infinity, score: 90 }],
  checkout_rate: [{ max: 30, score: 40 }, { max: 60, score: 70 }, { max: Infinity, score: 90 }],
  purchase_from_checkout: [{ max: 30, score: 40 }, { max: 60, score: 70 }, { max: Infinity, score: 90 }],
} as const;

/* ----------------------------- core derivation ----------------------------- */

function derive(row: {
  spend: number; revenue: number; impressions: number; reach: number;
  clicks: number; link_clicks: number; outbound_clicks: number;
  lpv: number; video_3s: number; thruplays: number;
  atc: number; ic: number; purchases: number;
}) {
  const ctr = pct(row.clicks, row.impressions);
  const cpm = row.impressions > 0 ? (row.spend / row.impressions) * 1000 : null;
  const cpc = safeDiv(row.spend, row.clicks);
  const cpa = safeDiv(row.spend, row.purchases);
  const aov = safeDiv(row.revenue, row.purchases);
  const roas = safeDiv(row.revenue, row.spend);
  const hook_rate = pct(row.video_3s, row.impressions);
  const hold_rate = pct(row.thruplays, row.video_3s);
  const outbound_ctr = pct(row.outbound_clicks, row.impressions);
  const lpv_rate = pct(row.lpv, row.link_clicks || row.clicks);
  const cost_per_lpv = safeDiv(row.spend, row.lpv);
  const atc_rate = pct(row.atc, row.lpv);
  const checkout_rate = pct(row.ic, row.atc);
  const purchase_rate = pct(row.purchases, row.lpv);
  const purchase_from_checkout = pct(row.purchases, row.ic);
  const purchase_per_100_lpv = pct(row.purchases, row.lpv);
  const revenue_per_lpv = safeDiv(row.revenue, row.lpv);
  const frequency = safeDiv(row.impressions, row.reach);

  // scores
  const hookS = scoreBand(hook_rate, BENCHMARKS.hook_rate as any);
  const holdS = scoreBand(hold_rate, BENCHMARKS.hold_rate as any);
  const ctrS = scoreBand(ctr, BENCHMARKS.ctr as any);
  const lpvS = scoreBand(lpv_rate, BENCHMARKS.lpv_rate as any);
  const purS = scoreBand(purchase_rate, BENCHMARKS.purchase_rate as any);
  const outS = scoreBand(outbound_ctr, BENCHMARKS.outbound_ctr as any);
  const atcS = scoreBand(atc_rate, BENCHMARKS.atc_rate as any);
  const coS = scoreBand(checkout_rate, BENCHMARKS.checkout_rate as any);
  const pfcS = scoreBand(purchase_from_checkout, BENCHMARKS.purchase_from_checkout as any);

  const creative_score = Math.round(
    0.25 * hookS + 0.20 * holdS + 0.25 * ctrS + 0.15 * lpvS + 0.15 * purS
  );
  const traffic_score = Math.round(0.5 * ctrS + 0.5 * outS);
  const landing_score = Math.round(0.6 * lpvS + 0.4 * purS);
  const checkout_score = Math.round(0.4 * atcS + 0.3 * coS + 0.3 * pfcS);
  const overall_score = Math.round(
    0.35 * creative_score + 0.20 * traffic_score + 0.25 * landing_score + 0.20 * checkout_score
  );

  return {
    ctr, cpm, cpc, cpa, aov, roas,
    hook_rate, hold_rate, outbound_ctr,
    lpv_rate, cost_per_lpv, atc_rate, checkout_rate,
    purchase_rate, purchase_from_checkout, purchase_per_100_lpv, revenue_per_lpv,
    frequency,
    creative_score, traffic_score, landing_score, checkout_score, overall_score,
  };
}

function classify(overall: number, roas: number | null): CampaignLabel {
  const r = roas ?? 0;
  if (overall >= 90 && r >= 3) return "winner";
  if (overall >= 80 && r >= 2) return "scale";
  if (overall >= 65) return "monitor";
  if (overall >= 50) return "optimize";
  return "kill";
}

function computeDelta(curr: number | null, prev: number | null): Delta {
  if (curr == null || prev == null || prev === 0) {
    return { prev, pct: null, dir: "flat" };
  }
  const p = ((curr - prev) / Math.abs(prev)) * 100;
  return { prev, pct: p, dir: p > 1 ? "up" : p < -1 ? "down" : "flat" };
}

/* ----------------------------- public API ----------------------------- */

interface Bucket {
  spend: number; revenue: number; impressions: number; reach: number;
  clicks: number; link_clicks: number; outbound_clicks: number;
  lpv: number; video_3s: number; thruplays: number;
  atc: number; ic: number; purchases: number;
}

const emptyBucket = (): Bucket => ({
  spend: 0, revenue: 0, impressions: 0, reach: 0,
  clicks: 0, link_clicks: 0, outbound_clicks: 0,
  lpv: 0, video_3s: 0, thruplays: 0,
  atc: 0, ic: 0, purchases: 0,
});

function accumulate(rows: RawMetaRow[]): {
  byCampaign: Map<string, { name: string; objective: string | null; status: string | null; total: Bucket; daily: Map<string, Bucket> }>;
  total: Bucket;
} {
  const byCampaign = new Map<string, { name: string; objective: string | null; status: string | null; total: Bucket; daily: Map<string, Bucket> }>();
  const total = emptyBucket();

  for (const r of rows) {
    const id = r.campaign_id || r.campaign_name || "unknown";
    let bucket = byCampaign.get(id);
    if (!bucket) {
      bucket = {
        name: r.campaign_name || r.campaign_id || "Unknown",
        objective: r.objective,
        status: r.effective_status,
        total: emptyBucket(),
        daily: new Map(),
      };
      byCampaign.set(id, bucket);
    }

    const meta = extractMetaSignals(r.meta_raw);
    const spend = num(r.spend);
    const revenue = num(r.revenue);
    const impressions = num(r.impressions);
    const clicks = num(r.clicks);
    const purchases = meta.purchases || num(r.conversions);

    const inc = (b: Bucket) => {
      b.spend += spend;
      b.revenue += revenue;
      b.impressions += impressions;
      b.reach += meta.reach;
      b.clicks += clicks;
      b.link_clicks += meta.link_clicks;
      b.outbound_clicks += meta.outbound_clicks;
      b.lpv += meta.lpv;
      b.video_3s += meta.video_3s;
      b.thruplays += meta.thruplays;
      b.atc += meta.atc;
      b.ic += meta.ic;
      b.purchases += purchases;
    };

    inc(bucket.total);
    inc(total);

    let day = bucket.daily.get(r.date);
    if (!day) { day = emptyBucket(); bucket.daily.set(r.date, day); }
    inc(day);
  }

  return { byCampaign, total };
}

/**
 * Build per-campaign audits.
 * @param currentRows rows for the current date range
 * @param previousRows rows for the previous equal-length range (for deltas). Pass [] to skip.
 */
export function buildCampaignAudits(
  currentRows: RawMetaRow[],
  previousRows: RawMetaRow[] = []
): CampaignAudit[] {
  const curr = accumulate(currentRows);
  const prev = accumulate(previousRows);

  const audits: CampaignAudit[] = [];

  for (const [id, c] of curr.byCampaign) {
    const d = derive(c.total);
    const label = classify(d.overall_score, d.roas);

    const prevCamp = prev.byCampaign.get(id);
    const prevD = prevCamp ? derive(prevCamp.total) : null;

    const deltaKeys = [
      "spend", "revenue", "roas", "cpa", "cpm", "ctr",
      "hook_rate", "hold_rate", "lpv_rate", "purchase_rate", "purchase_per_100_lpv",
    ] as const;

    const deltas: Record<string, Delta> = {};
    for (const k of deltaKeys) {
      const currVal = (k === "spend" || k === "revenue")
        ? (c.total as any)[k] as number
        : (d as any)[k] as number | null;
      const prevVal = prevCamp
        ? (k === "spend" || k === "revenue"
            ? (prevCamp.total as any)[k] as number
            : (prevD as any)[k] as number | null)
        : null;
      deltas[k] = computeDelta(currVal, prevVal);
    }

    const daily = Array.from(c.daily.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, b]) => ({
        date,
        spend: b.spend,
        revenue: b.revenue,
        roas: safeDiv(b.revenue, b.spend),
      }));

    audits.push({
      campaign_id: id,
      campaign_name: c.name,
      objective: c.objective,
      effective_status: c.status,
      ...c.total,
      ...d,
      campaign_label: label,
      deltas,
      daily,
    });
  }

  // sort by spend desc so the biggest campaigns lead
  audits.sort((a, b) => b.spend - a.spend);
  return audits;
}

/** Aggregate audit across all campaigns (used for the "All campaigns" overview). */
export function buildTotalAudit(
  currentRows: RawMetaRow[],
  previousRows: RawMetaRow[] = []
): CampaignAudit | null {
  if (currentRows.length === 0) return null;
  const curr = accumulate(currentRows);
  const prev = accumulate(previousRows);
  const d = derive(curr.total);
  const prevD = previousRows.length ? derive(prev.total) : null;

  const deltaKeys = [
    "spend", "revenue", "roas", "cpa", "cpm", "ctr",
    "hook_rate", "hold_rate", "lpv_rate", "purchase_rate", "purchase_per_100_lpv",
  ] as const;
  const deltas: Record<string, Delta> = {};
  for (const k of deltaKeys) {
    const c = (k === "spend" || k === "revenue")
      ? (curr.total as any)[k] as number
      : (d as any)[k] as number | null;
    const p = previousRows.length
      ? (k === "spend" || k === "revenue"
          ? (prev.total as any)[k] as number
          : (prevD as any)[k] as number | null)
      : null;
    deltas[k] = computeDelta(c, p);
  }

  // daily across all campaigns
  const dayMap = new Map<string, Bucket>();
  for (const c of curr.byCampaign.values()) {
    for (const [date, b] of c.daily) {
      const existing = dayMap.get(date) || emptyBucket();
      (Object.keys(b) as (keyof Bucket)[]).forEach(k => { existing[k] += b[k]; });
      dayMap.set(date, existing);
    }
  }
  const daily = Array.from(dayMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, b]) => ({ date, spend: b.spend, revenue: b.revenue, roas: safeDiv(b.revenue, b.spend) }));

  return {
    campaign_id: "__all__",
    campaign_name: "All Campaigns",
    objective: null,
    effective_status: null,
    ...curr.total,
    ...d,
    campaign_label: classify(d.overall_score, d.roas),
    deltas,
    daily,
  };
}

export const healthColor = (score: number): "red" | "orange" | "yellow" | "green" =>
  score < 60 ? "red" : score < 75 ? "orange" : score < 90 ? "yellow" : "green";

export const labelMeta: Record<CampaignLabel, { title: string; tone: "green" | "blue" | "yellow" | "orange" | "red" }> = {
  winner: { title: "Winner", tone: "green" },
  scale: { title: "Scale", tone: "blue" },
  monitor: { title: "Monitor", tone: "yellow" },
  optimize: { title: "Needs Optimization", tone: "orange" },
  kill: { title: "Kill", tone: "red" },
};

export const formatMetric = (v: number | null, kind: "money" | "pct" | "num" | "x" | "ratio" = "num", digits = 2): string => {
  if (v == null || !isFinite(v)) return "—";
  if (kind === "money") return "$" + v.toLocaleString(undefined, { maximumFractionDigits: 2 });
  if (kind === "pct") return v.toFixed(digits) + "%";
  if (kind === "x") return v.toFixed(2) + "×";
  if (kind === "ratio") return v.toFixed(digits);
  return v.toLocaleString(undefined, { maximumFractionDigits: digits });
};
