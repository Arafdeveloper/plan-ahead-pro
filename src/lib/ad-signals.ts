import { getAction, getMetaRawValue, getCostPerAction, getPrimaryConversion } from "./ad-columns";

export type SignalLevel = "critical" | "warning" | "positive" | "excellent" | "none";

export type CampaignGoal = "sales" | "leads" | "traffic" | "awareness" | "engagement" | "unknown";

export interface AdSignal {
  level: SignalLevel;
  label: string;
  reason: string;
  recommendation: string;
  goal: CampaignGoal;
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
  excellent: {
    border: "#7c3aed",
    bg: "bg-[#ede9fe]",
    text: "text-[#5b21b6]",
    dot: "🟣",
  },
  none: {
    border: "transparent",
    bg: "",
    text: "",
    dot: "",
  },
} as const;

export { SIGNAL_COLORS };

const GOAL_LABELS: Record<CampaignGoal, string> = {
  sales: "Sales / Purchase",
  leads: "Lead Generation",
  traffic: "Traffic",
  awareness: "Awareness / Reach",
  engagement: "Engagement",
  unknown: "General",
};

export { GOAL_LABELS };

/** Detect campaign goal from objective field or campaign name patterns */
export function detectGoal(row: any): CampaignGoal {
  const objective = (row.objective || "").toUpperCase();
  const name = (row.campaign_name || "").toLowerCase();

  // Objective-based detection (from Meta API)
  if (objective.includes("SALES") || objective === "CONVERSIONS" || objective.includes("PURCHASE")) return "sales";
  if (objective.includes("LEAD") || objective === "LEAD_GENERATION" || objective === "MESSAGES") return "leads";
  if (objective.includes("TRAFFIC") || objective === "LINK_CLICKS") return "traffic";
  if (objective.includes("AWARENESS") || objective === "REACH" || objective.includes("BRAND")) return "awareness";
  if (objective.includes("ENGAGEMENT") || objective === "POST_ENGAGEMENT" || objective.includes("VIDEO")) return "engagement";

  // Fallback: campaign name pattern detection
  if (/sale|purchase|shop|roas|conv/i.test(name)) return "sales";
  if (/lead|form|message|msg|whatsapp|wa\s/i.test(name)) return "leads";
  if (/traffic|click|visit|lpv|landing/i.test(name)) return "traffic";
  if (/aware|reach|brand|impression/i.test(name)) return "awareness";
  if (/engage|like|comment|share|video/i.test(name)) return "engagement";

  // Last fallback: if has revenue, it's sales; if has lead actions, it's leads
  const revenue = Number(row.revenue) || 0;
  if (revenue > 0) return "sales";
  const mr = row.meta_raw || {};
  if (getAction(mr, "leadgen_grouped") > 0 || getAction(mr, "onsite_conversion.messaging_first_reply") > 0) return "leads";

  return "unknown";
}

export function computeSignal(row: any): AdSignal {
  const mr = row.meta_raw || {};
  const spend = Number(row.spend) || 0;
  const impressions = Number(row.impressions) || 0;
  const clicks = Number(row.clicks) || 0;
  const revenue = Number(row.revenue) || 0;
  const conversions = Number(row.conversions) || 0;
  const frequency = Number(mr.frequency || getMetaRawValue(mr, "frequency")) || 0;
  const cpm = Number(mr.cpm || getMetaRawValue(mr, "cpm")) || (impressions > 0 ? (spend / impressions) * 1000 : 0);
  const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;
  const roas = spend > 0 ? revenue / spend : 0;
  const cpa = conversions > 0 ? spend / conversions : 0;

  const lpv = getAction(mr, "landing_page_view");
  const linkClicks = getAction(mr, "link_click") || clicks;
  const lpvRate = linkClicks > 0 ? (lpv / linkClicks) * 100 : 100;

  const goal = detectGoal(row);

  // Get goal-specific primary result
  const pc = getPrimaryConversion(mr, row.objective);
  const cpr = pc.count > 0 ? spend / pc.count : 0; // cost per result

  const none: AdSignal = { level: "none", label: "", reason: "", recommendation: "", goal };

  if (spend < 3) return none; // Not enough spend to evaluate

  // ── SALES campaigns — ROAS-based ──
  if (goal === "sales") {
    if (roas > 0 && roas < 0.8 && spend > 5) {
      return { level: "critical", label: "Pause", goal,
        reason: `ROAS is ${roas.toFixed(2)}x — well below breakeven.`,
        recommendation: "Pause this campaign and reallocate budget to better performers." };
    }
    if (spend > 10 && conversions === 0 && impressions > 500) {
      return { level: "critical", label: "Pause", goal,
        reason: `$${spend.toFixed(0)} spent with 0 purchases.`,
        recommendation: "Pause — no sales generated despite significant spend." };
    }
    if (roas >= 3.5 && spend > 5) {
      return { level: "positive", label: "Scale", goal,
        reason: `ROAS ${roas.toFixed(2)}x — excellent return on ad spend.`,
        recommendation: "Increase budget by 20-30% to capture more sales." };
    }
    if (roas > 0 && roas >= 0.8 && roas < 1.5 && spend > 5) {
      return { level: "warning", label: "Review", goal,
        reason: `ROAS is ${roas.toFixed(2)}x — near breakeven.`,
        recommendation: "Optimize targeting or creative to improve profitability." };
    }
  }

  // ── LEADS campaigns — CPL-based ──
  if (goal === "leads") {
    const leads = pc.count || getAction(mr, "leadgen_grouped") || getAction(mr, "onsite_conversion.messaging_first_reply") || conversions;
    const cpl = leads > 0 ? spend / leads : 0;

    if (spend > 10 && leads === 0 && impressions > 500) {
      return { level: "critical", label: "Pause", goal,
        reason: `$${spend.toFixed(0)} spent with 0 leads generated.`,
        recommendation: "Pause — budget is being wasted with no lead results." };
    }
    if (cpl > 0 && cpl > 500 && spend > 10) {
      return { level: "critical", label: "Pause", goal,
        reason: `CPL is $${cpl.toFixed(0)} — extremely high cost per lead.`,
        recommendation: "Pause and review audience targeting, ad creative, or lead form." };
    }
    if (cpl > 0 && cpl < 100 && leads >= 3) {
      return { level: "positive", label: "Scale", goal,
        reason: `CPL $${cpl.toFixed(0)} with ${leads} leads — excellent efficiency.`,
        recommendation: "Scale this campaign — cost per lead is very efficient." };
    }
    if (cpl > 0 && cpl >= 200 && cpl <= 500) {
      return { level: "warning", label: "Review", goal,
        reason: `CPL is $${cpl.toFixed(0)} — moderate cost per lead.`,
        recommendation: "Optimize form, audience, or creative to reduce lead cost." };
    }
  }

  // ── TRAFFIC campaigns — CTR + LPV based ──
  if (goal === "traffic") {
    if (ctr < 0.5 && spend > 10) {
      return { level: "critical", label: "Pause", goal,
        reason: `CTR ${ctr.toFixed(2)}% — very low click-through rate.`,
        recommendation: "Pause and test new creative or audience — ads not generating clicks." };
    }
    if (lpvRate < 30 && linkClicks > 10) {
      return { level: "critical", label: "Pause", goal,
        reason: `LPV rate ${lpvRate.toFixed(0)}% — users clicking but not landing.`,
        recommendation: "Check landing page speed and mobile experience urgently." };
    }
    if (ctr > 3 && lpvRate > 60) {
      return { level: "positive", label: "Scale", goal,
        reason: `CTR ${ctr.toFixed(2)}% with ${lpvRate.toFixed(0)}% LPV rate — great traffic quality.`,
        recommendation: "Scale — strong click-through and landing page performance." };
    }
    if (lpvRate < 50 && linkClicks > 5) {
      return { level: "warning", label: "Review", goal,
        reason: `LPV rate ${lpvRate.toFixed(0)}% — some drop-off before page load.`,
        recommendation: "Check landing page speed and mobile experience." };
    }
    if (ctr < 1 && spend > 5) {
      return { level: "warning", label: "Review", goal,
        reason: `CTR ${ctr.toFixed(2)}% — below average for traffic campaigns.`,
        recommendation: "Test new headlines, images, or audience segments." };
    }
  }

  // ── AWARENESS campaigns — CPM + Frequency based ──
  if (goal === "awareness") {
    if (cpm > 500 && spend > 10) {
      return { level: "critical", label: "Pause", goal,
        reason: `CPM $${cpm.toFixed(0)} — extremely high for awareness goal.`,
        recommendation: "Pause — cost per 1000 impressions is too high. Review placements." };
    }
    if (frequency > 6) {
      return { level: "critical", label: "Pause", goal,
        reason: `Frequency ${frequency.toFixed(1)} — severe ad fatigue.`,
        recommendation: "Pause and refresh creative or expand audience significantly." };
    }
    if (cpm < 100 && impressions > 1000) {
      return { level: "positive", label: "Scale", goal,
        reason: `CPM $${cpm.toFixed(0)} with ${(impressions / 1000).toFixed(1)}K impressions — efficient reach.`,
        recommendation: "Scale — great cost efficiency for awareness." };
    }
    if (frequency > 4) {
      return { level: "warning", label: "Review", goal,
        reason: `Frequency ${frequency.toFixed(1)} — audience seeing ad too often.`,
        recommendation: "Refresh creative or expand audience to reduce fatigue." };
    }
    if (cpm > 200 && cpm <= 500) {
      return { level: "warning", label: "Review", goal,
        reason: `CPM $${cpm.toFixed(0)} — above average for awareness.`,
        recommendation: "Review placements and targeting to lower CPM." };
    }
  }

  // ── ENGAGEMENT campaigns — Engagement rate based ──
  if (goal === "engagement") {
    const engagements = getAction(mr, "post_engagement") || 0;
    const cpe = engagements > 0 ? spend / engagements : 0;
    const engRate = impressions > 0 ? (engagements / impressions) * 100 : 0;

    if (spend > 10 && engagements === 0) {
      return { level: "critical", label: "Pause", goal,
        reason: `$${spend.toFixed(0)} spent with 0 engagements.`,
        recommendation: "Pause — content is not resonating with audience." };
    }
    if (engRate > 5 && engagements > 10) {
      return { level: "positive", label: "Scale", goal,
        reason: `${engRate.toFixed(1)}% engagement rate — excellent audience interaction.`,
        recommendation: "Scale — content strongly resonates. Consider boosting." };
    }
    if (cpe > 0 && cpe > 50) {
      return { level: "warning", label: "Review", goal,
        reason: `Cost per engagement $${cpe.toFixed(2)} — above target.`,
        recommendation: "Test different content formats to improve engagement cost." };
    }
  }

  // ── UNIVERSAL fallbacks (for "unknown" goal or no match above) ──
  if (frequency > 5) {
    return { level: "warning", label: "Review", goal,
      reason: `Frequency ${frequency.toFixed(1)} — audience fatigue risk.`,
      recommendation: "Refresh creative or expand audience." };
  }
  if (ctr < 0.5 && spend > 10) {
    return { level: "critical", label: "Pause", goal,
      reason: `CTR ${ctr.toFixed(2)}% — very low engagement.`,
      recommendation: "Pause and test new creative or targeting." };
  }
  if (ctr > 3 && spend > 5) {
    return { level: "positive", label: "Scale", goal,
      reason: `CTR ${ctr.toFixed(2)}% — excellent audience engagement.`,
      recommendation: "Scale — creative resonates well with audience." };
  }

  return none;
}
