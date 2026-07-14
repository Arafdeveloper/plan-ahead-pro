// Creative Score computation — pure, reads meta_raw + row.
// Formula matches the approved plan (see .lovable/plan.md).
import { getAction, getMetaRawValue } from "@/lib/ad-columns";

export interface CreativeMetrics {
  hook_rate: number | null;         // %
  hold_rate: number | null;         // %
  ctr_link: number | null;          // %
  lpv_rate: number | null;          // %
  purchase_rate_lpv: number | null; // %
  creative_score: number | null;    // 0–100
  stars: number;                    // 0–5 (0 when score is null)
}

const WEIGHTS = {
  hook_rate: 0.25,
  hold_rate: 0.20,
  ctr_link: 0.25,
  lpv_rate: 0.15,
  purchase_rate_lpv: 0.15,
} as const;

const TARGETS = {
  hook_rate: 30,        // %
  hold_rate: 25,        // %
  ctr_link: 2.5,        // %
  lpv_rate: 85,         // %
  purchase_rate_lpv: 3, // %
} as const;

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

function toArraySum(v: any): number {
  if (Array.isArray(v)) {
    return v.reduce((s, x) => s + (parseFloat(x?.value) || 0), 0);
  }
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

export function computeCreativeMetrics(row: any): CreativeMetrics {
  const mr = row?.meta_raw || {};
  const impressions = Number(row?.impressions) || Number(mr?.impressions) || 0;

  // 3-second video plays: Meta API returns `video_play_actions` array.
  const video3s = toArraySum(mr.video_3_sec_watched_actions || mr.video_play_actions);
  const thruplays = toArraySum(mr.video_thruplay_watched_actions);
  const lpv = getAction(mr, "landing_page_view");
  const linkClicks =
    getAction(mr, "link_click") ||
    Number(getMetaRawValue(mr, "inline_link_clicks")) ||
    Number(row?.clicks) ||
    0;
  const purchases =
    getAction(mr, "purchase") ||
    getAction(mr, "offsite_conversion.fb_pixel_purchase") ||
    getAction(mr, "omni_purchase") ||
    Number(row?.conversions) || 0;

  const hook_rate = impressions > 0 && video3s > 0 ? (video3s / impressions) * 100 : null;
  const hold_rate = video3s > 0 && thruplays > 0 ? (thruplays / video3s) * 100 : null;
  const ctr_link = impressions > 0 && linkClicks > 0 ? (linkClicks / impressions) * 100 : null;
  const lpv_rate = linkClicks > 0 && lpv > 0 ? (lpv / linkClicks) * 100 : null;
  const purchase_rate_lpv = lpv > 0 && purchases > 0 ? (purchases / lpv) * 100 : null;

  // Score: sum only components that have a value; renormalize weights.
  const parts: Array<[keyof typeof WEIGHTS, number | null]> = [
    ["hook_rate", hook_rate],
    ["hold_rate", hold_rate],
    ["ctr_link", ctr_link],
    ["lpv_rate", lpv_rate],
    ["purchase_rate_lpv", purchase_rate_lpv],
  ];
  let weightSum = 0;
  let weightedTotal = 0;
  for (const [k, v] of parts) {
    if (v == null) continue;
    const w = WEIGHTS[k];
    weightSum += w;
    weightedTotal += w * clamp01(v / TARGETS[k]);
  }
  const creative_score = weightSum > 0 ? Math.round((weightedTotal / weightSum) * 100) : null;
  const stars = scoreToStars(creative_score);

  return { hook_rate, hold_rate, ctr_link, lpv_rate, purchase_rate_lpv, creative_score, stars };
}

export function scoreToStars(score: number | null): number {
  if (score == null) return 0;
  if (score >= 85) return 5;
  if (score >= 70) return 4;
  if (score >= 55) return 3;
  if (score >= 40) return 2;
  return 1;
}

export function scoreColor(score: number | null): {
  text: string; bg: string; border: string;
} {
  if (score == null) return { text: "text-muted-foreground", bg: "bg-muted", border: "border-border" };
  if (score >= 85) return { text: "text-success", bg: "bg-success/15", border: "border-success/30" };
  if (score >= 70) return { text: "text-success", bg: "bg-success/10", border: "border-success/20" };
  if (score >= 55) return { text: "text-warning", bg: "bg-warning/15", border: "border-warning/30" };
  if (score >= 40) return { text: "text-warning", bg: "bg-warning/10", border: "border-warning/20" };
  return { text: "text-destructive", bg: "bg-destructive/15", border: "border-destructive/30" };
}
