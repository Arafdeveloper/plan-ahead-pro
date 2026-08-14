// Derives targeting recommendations (scale / cut / projected impact) from Meta breakdown rows.
// Pure logic — no network, no React.

import { aggregateRows, byId, type BreakdownPoint, type BreakdownDef } from "./ad-breakdowns";

export type Verdict = "winner" | "waste" | "neutral" | "insufficient";
export type Confidence = "high" | "medium" | "low";

export interface Segment extends BreakdownPoint {
  dimId: string;
  dimLabel: string;
  cpa: number;
  spendShare: number;
  purchaseShare: number;
  verdict: Verdict;
  confidence: Confidence;
}

export interface ProjectedImpact {
  wastedSpend: number;
  extraRevenue: number;
  extraPurchases: number;
  currentRoas: number;
  projectedRoas: number;
  winnerRoas: number;
}

export interface TargetingReport {
  hasData: boolean;
  totalSpend: number;
  totalRevenue: number;
  totalPurchases: number;
  blendedRoas: number;
  blendedCpa: number;
  byDim: { def: BreakdownDef; segments: Segment[] }[];
  winners: Segment[];
  waste: Segment[];
  headline: { dimId: string; dimLabel: string; values: string[] }[];
  projected: ProjectedImpact;
}

/** Dimensions used to build recommendations, in headline order. */
export const SIGNAL_DIMS = ["age", "gender", "placement", "platform", "device", "country"];

const MIN_SPEND_SHARE = 0.05; // 5% of campaign spend
const MIN_PURCHASES = 3;

function confidenceOf(spendShare: number, purchases: number): Confidence {
  if (spendShare >= 0.15 && purchases >= 10) return "high";
  if (spendShare >= MIN_SPEND_SHARE || purchases >= MIN_PURCHASES) return "medium";
  return "low";
}

function buildSegments(
  def: BreakdownDef,
  raws: any[],
): { segments: Segment[]; spend: number; revenue: number; purchases: number } {
  const points = aggregateRows(raws, def);
  const spend = points.reduce((s, p) => s + p.spend, 0);
  const revenue = points.reduce((s, p) => s + p.revenue, 0);
  const purchases = points.reduce((s, p) => s + p.purchases, 0);
  const blendedRoas = spend > 0 ? revenue / spend : 0;

  const segments: Segment[] = points.map(p => {
    const spendShare = spend > 0 ? p.spend / spend : 0;
    const purchaseShare = purchases > 0 ? p.purchases / purchases : 0;
    const cpa = p.purchases > 0 ? p.spend / p.purchases : 0;
    const rated = spendShare >= MIN_SPEND_SHARE || p.purchases >= MIN_PURCHASES;

    let verdict: Verdict = "neutral";
    if (!rated) {
      verdict = "insufficient";
    } else if (p.roas >= Math.max(1, blendedRoas * 1.2) && p.purchases >= MIN_PURCHASES) {
      verdict = "winner";
    } else if (p.roas < 1 || (p.purchases === 0 && spendShare >= MIN_SPEND_SHARE)) {
      verdict = "waste";
    }

    return {
      ...p,
      dimId: def.id,
      dimLabel: def.label,
      cpa,
      spendShare,
      purchaseShare,
      verdict,
      confidence: confidenceOf(spendShare, p.purchases),
    };
  });

  return { segments, spend, revenue, purchases };
}

function projectImpact(winners: Segment[], waste: Segment[], totalSpend: number, totalRevenue: number): ProjectedImpact {
  const wastedSpend = waste.reduce((s, w) => s + w.spend, 0);
  const wastedRevenue = waste.reduce((s, w) => s + w.revenue, 0);
  const winSpend = winners.reduce((s, w) => s + w.spend, 0);
  const winRevenue = winners.reduce((s, w) => s + w.revenue, 0);
  const winPurch = winners.reduce((s, w) => s + w.purchases, 0);
  const winnerRoas = winSpend > 0 ? winRevenue / winSpend : 0;
  const winnerCpa = winPurch > 0 ? winSpend / winPurch : 0;

  const extraRevenue = Math.max(0, wastedSpend * winnerRoas - wastedRevenue);
  const extraPurchases = winnerCpa > 0 ? Math.floor(wastedSpend / winnerCpa) : 0;
  const currentRoas = totalSpend > 0 ? totalRevenue / totalSpend : 0;
  const projectedRoas = totalSpend > 0 ? (totalRevenue + extraRevenue) / totalSpend : 0;

  return { wastedSpend, extraRevenue, extraPurchases, currentRoas, projectedRoas, winnerRoas };
}

/**
 * @param rawsByDim map of breakdown id -> raw Meta rows already scoped to the selected campaign & range
 */
export function buildTargetingReport(rawsByDim: Record<string, any[]>): TargetingReport {
  const byDim: { def: BreakdownDef; segments: Segment[] }[] = [];
  let totalSpend = 0, totalRevenue = 0, totalPurchases = 0;
  let baseSet = false;

  for (const id of SIGNAL_DIMS) {
    const def = byId(id);
    const raws = rawsByDim[id];
    if (!def || !raws || raws.length === 0) continue;
    const { segments, spend, revenue, purchases } = buildSegments(def, raws);
    if (segments.length === 0) continue;
    byDim.push({ def, segments });
    // Every dimension covers the same spend; take the first as the campaign baseline.
    if (!baseSet && spend > 0) {
      totalSpend = spend;
      totalRevenue = revenue;
      totalPurchases = purchases;
      baseSet = true;
    }
  }

  const allSegments = byDim.flatMap(d => d.segments);
  const winners = allSegments
    .filter(s => s.verdict === "winner")
    .sort((a, b) => b.revenue - a.revenue);
  const waste = allSegments
    .filter(s => s.verdict === "waste")
    .sort((a, b) => b.spend - a.spend);

  // Headline: top winning values per dimension (max 2 each), de-duplicated by dimension.
  const headline = byDim
    .map(d => ({
      dimId: d.def.id,
      dimLabel: d.def.label,
      values: d.segments
        .filter(s => s.verdict === "winner")
        .slice(0, 2)
        .map(s => s.label),
    }))
    .filter(h => h.values.length > 0);

  // Avoid double-counting the same spend across dimensions in the projection:
  // use only the dimension that surfaces the largest wasted spend.
  const wasteByDim = new Map<string, Segment[]>();
  for (const w of waste) {
    wasteByDim.set(w.dimId, [...(wasteByDim.get(w.dimId) ?? []), w]);
  }
  let bestWaste: Segment[] = [];
  for (const list of wasteByDim.values()) {
    const sum = list.reduce((s, w) => s + w.spend, 0);
    if (sum > bestWaste.reduce((s, w) => s + w.spend, 0)) bestWaste = list;
  }
  const winnersByDim = winners.filter(w => w.dimId === (bestWaste[0]?.dimId ?? winners[0]?.dimId));

  const projected = projectImpact(
    winnersByDim.length ? winnersByDim : winners.slice(0, 3),
    bestWaste,
    totalSpend,
    totalRevenue,
  );

  return {
    hasData: byDim.length > 0 && totalSpend > 0,
    totalSpend,
    totalRevenue,
    totalPurchases,
    blendedRoas: totalSpend > 0 ? totalRevenue / totalSpend : 0,
    blendedCpa: totalPurchases > 0 ? totalSpend / totalPurchases : 0,
    byDim,
    winners,
    waste,
    headline,
    projected,
  };
}
