import { getAction, getMetaRawValue } from "./ad-columns";

export type SignalLevel = "critical" | "warning" | "positive" | "none";

export interface AdSignal {
  level: SignalLevel;
  label: string;
  reason: string;
  recommendation: string;
}

const SIGNAL_COLORS = {
  critical: {
    border: "#dc2626",
    bg: "bg-[#fee2e2]",
    text: "text-[#991b1b]",
    dot: "🔴",
  },
  warning: {
    border: "#d97706",
    bg: "bg-[#fef9c3]",
    text: "text-[#92400e]",
    dot: "🟡",
  },
  positive: {
    border: "#16a34a",
    bg: "bg-[#dcfce7]",
    text: "text-[#15803d]",
    dot: "🟢",
  },
  none: {
    border: "transparent",
    bg: "",
    text: "",
    dot: "",
  },
} as const;

export { SIGNAL_COLORS };

export function computeSignal(row: any): AdSignal {
  const mr = row.meta_raw || {};
  const spend = Number(row.spend) || 0;
  const impressions = Number(row.impressions) || 0;
  const clicks = Number(row.clicks) || 0;
  const revenue = Number(row.revenue) || 0;
  const conversions = Number(row.conversions) || 0;

  const roas = spend > 0 ? revenue / spend : 0;
  const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;
  const cpa = conversions > 0 ? spend / conversions : 0;
  const frequency = Number(mr.frequency || getMetaRawValue(mr, "frequency")) || 0;
  const lpv = getAction(mr, "landing_page_view");
  const linkClicks = getAction(mr, "link_click") || clicks;
  const lpvRate = linkClicks > 0 ? (lpv / linkClicks) * 100 : 100;

  // ── CRITICAL checks ──
  if (roas > 0 && roas < 0.8 && spend > 5) {
    return {
      level: "critical",
      label: "Pause",
      reason: `ROAS is ${roas.toFixed(2)}x — well below breakeven.`,
      recommendation: "Pause this campaign and reallocate budget to better performers.",
    };
  }
  if (ctr < 0.5 && spend > 10) {
    return {
      level: "critical",
      label: "Pause",
      reason: `CTR is ${ctr.toFixed(2)}% with $${spend.toFixed(0)} spent — very low engagement.`,
      recommendation: "Pause and test new creative or audience targeting.",
    };
  }
  if (spend > 10 && conversions === 0 && impressions > 500) {
    return {
      level: "critical",
      label: "Pause",
      reason: `$${spend.toFixed(0)} spent with 0 conversions.`,
      recommendation: "Pause this campaign — budget is being wasted with no results.",
    };
  }
  if (cpa > 0 && spend > 10 && roas > 0 && roas < 0.5) {
    return {
      level: "critical",
      label: "Pause",
      reason: `CPA is $${cpa.toFixed(2)} with ROAS only ${roas.toFixed(2)}x.`,
      recommendation: "Pause this campaign — cost per result is unsustainable.",
    };
  }

  // ── POSITIVE checks ──
  if (roas >= 3.5 && spend > 5) {
    return {
      level: "positive",
      label: "Scale",
      reason: `ROAS ${roas.toFixed(2)}x with strong performance.`,
      recommendation: "Increase budget by 20-30% to capture more conversions.",
    };
  }
  if (ctr > 3 && spend > 5) {
    return {
      level: "positive",
      label: "Scale",
      reason: `CTR ${ctr.toFixed(2)}% — excellent audience engagement.`,
      recommendation: "Scale this campaign — creative resonates well with audience.",
    };
  }

  // ── WARNING checks ──
  if (roas > 0 && roas >= 0.8 && roas < 1.5 && spend > 5) {
    return {
      level: "warning",
      label: "Review",
      reason: `ROAS is ${roas.toFixed(2)}x — near breakeven.`,
      recommendation: "Optimize targeting or creative to improve profitability.",
    };
  }
  if (frequency > 4) {
    return {
      level: "warning",
      label: "Review",
      reason: `Frequency is ${frequency.toFixed(1)} — audience seeing ad too often.`,
      recommendation: "Refresh creative or expand audience to reduce ad fatigue.",
    };
  }
  if (ctr > 0 && ctr < 1 && spend > 5) {
    return {
      level: "warning",
      label: "Review",
      reason: `CTR is ${ctr.toFixed(2)}% — below average.`,
      recommendation: "Test new headlines, images, or audience segments.",
    };
  }
  if (lpvRate < 40 && linkClicks > 10) {
    return {
      level: "warning",
      label: "Review",
      reason: `Landing page view rate is ${lpvRate.toFixed(0)}% — users clicking but not loading page.`,
      recommendation: "Check landing page speed and mobile experience.",
    };
  }

  return { level: "none", label: "", reason: "", recommendation: "" };
}
