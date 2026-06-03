import { X } from "lucide-react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { SIGNAL_COLORS, GOAL_LABELS, detectGoal, type SignalLevel, type CampaignGoal } from "@/lib/ad-signals";
import { cn } from "@/lib/utils";
import { getAction, getMetaRawValue, getPrimaryConversion } from "@/lib/ad-columns";

interface SignalDetailPanelProps {
  open: boolean;
  onClose: () => void;
  row: any | null;
  signal: {
    level: SignalLevel;
    label: string;
    reason: string;
    recommendation: string;
    goal?: CampaignGoal;
    ruleName?: string;
  };
}

function fmt(v: number, type: "currency" | "number" | "percent" | "multiplier"): string {
  if (!v && v !== 0) return "—";
  switch (type) {
    case "currency":
      return "$" + v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    case "number":
      return v.toLocaleString(undefined, { maximumFractionDigits: 0 });
    case "percent":
      return v.toFixed(2) + "%";
    case "multiplier":
      return v.toFixed(2) + "x";
  }
}

function generateReasonBullets(row: any, level: SignalLevel, goal: CampaignGoal): string[] {
  if (!row) return [];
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
  const cpm = Number(mr.cpm || getMetaRawValue(mr, "cpm")) || (impressions > 0 ? (spend / impressions) * 1000 : 0);
  const pc = getPrimaryConversion(mr, row.objective);
  const lpv = getAction(mr, "landing_page_view");
  const linkClicks = getAction(mr, "link_click") || clicks;
  const lpvRate = linkClicks > 0 ? (lpv / linkClicks) * 100 : 100;

  const bullets: string[] = [];

  if (goal === "sales") {
    if (level === "critical") {
      if (roas > 0 && roas < 1) bullets.push(`ROAS is ${roas.toFixed(2)}x — below breakeven`);
      if (cpa > 0) bullets.push(`CPA ${fmt(cpa, "currency")} — high acquisition cost`);
      if (spend > 0 && conversions === 0) bullets.push(`${fmt(spend, "currency")} spent with 0 purchases`);
      if (ctr < 1) bullets.push(`CTR ${ctr.toFixed(2)}% — low engagement for sales`);
    } else if (level === "warning") {
      if (roas > 0 && roas < 1.5) bullets.push(`ROAS ${roas.toFixed(2)}x — near breakeven`);
      if (cpa > 0) bullets.push(`CPA ${fmt(cpa, "currency")} — needs optimization`);
      if (frequency > 3) bullets.push(`Frequency ${frequency.toFixed(1)} — ad fatigue risk`);
    } else if (level === "positive") {
      if (roas >= 2) bullets.push(`ROAS ${roas.toFixed(2)}x — strong return on spend`);
      if (pc.count > 0) bullets.push(`${pc.count} ${pc.label} generated`);
      if (cpa > 0) bullets.push(`CPA ${fmt(cpa, "currency")} — efficient acquisition`);
    }
  } else if (goal === "leads") {
    const leads = pc.count || getAction(mr, "leadgen_grouped") || getAction(mr, "onsite_conversion.messaging_first_reply") || conversions;
    const cpl = leads > 0 ? spend / leads : 0;

    if (level === "critical") {
      if (cpl > 0) bullets.push(`CPL ${fmt(cpl, "currency")} — very high cost per lead`);
      if (spend > 0 && leads === 0) bullets.push(`${fmt(spend, "currency")} spent with 0 leads`);
      if (ctr < 1) bullets.push(`CTR ${ctr.toFixed(2)}% — low ad engagement`);
    } else if (level === "warning") {
      if (cpl > 0) bullets.push(`CPL ${fmt(cpl, "currency")} — moderate, needs improvement`);
      if (frequency > 3) bullets.push(`Frequency ${frequency.toFixed(1)} — audience fatigue risk`);
      if (ctr < 1.5) bullets.push(`CTR ${ctr.toFixed(2)}% — below average for lead ads`);
    } else if (level === "positive") {
      if (cpl > 0) bullets.push(`CPL ${fmt(cpl, "currency")} — excellent cost per lead`);
      if (leads > 0) bullets.push(`${leads} ${pc.label || "leads"} generated`);
      if (ctr > 2) bullets.push(`CTR ${ctr.toFixed(2)}% — strong engagement`);
    }
  } else if (goal === "traffic") {
    if (level === "critical") {
      if (ctr < 0.5) bullets.push(`CTR ${ctr.toFixed(2)}% — very low for traffic goal`);
      if (lpvRate < 40) bullets.push(`LPV rate ${lpvRate.toFixed(0)}% — users not loading page`);
      if (spend > 0 && lpv === 0) bullets.push(`${fmt(spend, "currency")} spent with 0 landing page views`);
    } else if (level === "warning") {
      if (lpvRate < 50) bullets.push(`LPV rate ${lpvRate.toFixed(0)}% — drop-off before page load`);
      if (ctr < 1) bullets.push(`CTR ${ctr.toFixed(2)}% — below average for traffic`);
      if (frequency > 3) bullets.push(`Frequency ${frequency.toFixed(1)} — ad fatigue risk`);
    } else if (level === "positive") {
      if (ctr > 2) bullets.push(`CTR ${ctr.toFixed(2)}% — excellent click-through rate`);
      if (lpvRate > 60) bullets.push(`LPV rate ${lpvRate.toFixed(0)}% — great page load rate`);
      if (lpv > 0) bullets.push(`${lpv} landing page views generated`);
    }
  } else if (goal === "awareness") {
    if (level === "critical") {
      if (cpm > 300) bullets.push(`CPM ${fmt(cpm, "currency")} — very high for reach goal`);
      if (frequency > 5) bullets.push(`Frequency ${frequency.toFixed(1)} — severe ad fatigue`);
      bullets.push(`Review placements and audience targeting`);
    } else if (level === "warning") {
      if (cpm > 150) bullets.push(`CPM ${fmt(cpm, "currency")} — above average`);
      if (frequency > 3) bullets.push(`Frequency ${frequency.toFixed(1)} — audience seeing ad often`);
      if (ctr < 0.5) bullets.push(`CTR ${ctr.toFixed(2)}% — low for awareness`);
    } else if (level === "positive") {
      if (cpm < 100) bullets.push(`CPM ${fmt(cpm, "currency")} — efficient cost per reach`);
      if (impressions > 1000) bullets.push(`${fmt(impressions, "number")} impressions delivered`);
      const reach = Number(mr.reach || 0);
      if (reach > 0) bullets.push(`${fmt(reach, "number")} people reached`);
    }
  } else if (goal === "engagement") {
    const engagements = getAction(mr, "post_engagement") || 0;
    const cpe = engagements > 0 ? spend / engagements : 0;
    const engRate = impressions > 0 ? (engagements / impressions) * 100 : 0;

    if (level === "critical") {
      if (spend > 0 && engagements === 0) bullets.push(`${fmt(spend, "currency")} spent with 0 engagements`);
      if (ctr < 0.5) bullets.push(`CTR ${ctr.toFixed(2)}% — content not resonating`);
      bullets.push(`Consider changing creative or audience`);
    } else if (level === "warning") {
      if (cpe > 0) bullets.push(`Cost per engagement ${fmt(cpe, "currency")} — above target`);
      if (frequency > 3) bullets.push(`Frequency ${frequency.toFixed(1)} — ad fatigue risk`);
      if (engRate < 2) bullets.push(`${engRate.toFixed(1)}% engagement rate — below average`);
    } else if (level === "positive") {
      if (engRate > 3) bullets.push(`${engRate.toFixed(1)}% engagement rate — excellent`);
      if (engagements > 0) bullets.push(`${fmt(engagements, "number")} total engagements`);
      if (cpe > 0) bullets.push(`Cost per engagement ${fmt(cpe, "currency")} — efficient`);
    }
  } else {
    // Unknown / general fallback
    if (level === "critical") {
      if (ctr < 0.5) bullets.push(`CTR ${ctr.toFixed(2)}% — very low engagement`);
      if (spend > 0 && conversions === 0) bullets.push(`${fmt(spend, "currency")} spent with 0 results`);
    } else if (level === "warning") {
      if (frequency > 3) bullets.push(`Frequency ${frequency.toFixed(1)} — ad fatigue risk`);
      if (ctr < 1) bullets.push(`CTR ${ctr.toFixed(2)}% — below average`);
    } else if (level === "positive") {
      if (ctr > 2) bullets.push(`CTR ${ctr.toFixed(2)}% — excellent engagement`);
      if (pc.count > 0) bullets.push(`${pc.count} ${pc.label} generated`);
    }
  }

  if (bullets.length === 0) bullets.push(`Performance metrics triggered this signal`);
  return bullets.slice(0, 3);
}

/** Get goal-specific metrics to show in panel */
function getGoalMetrics(row: any, goal: CampaignGoal) {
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
  const reach = Number(mr.reach || 0);
  const cpm = Number(mr.cpm || getMetaRawValue(mr, "cpm")) || (impressions > 0 ? (spend / impressions) * 1000 : 0);
  const pc = getPrimaryConversion(mr, row.objective);
  const lpv = getAction(mr, "landing_page_view");
  const linkClicks = getAction(mr, "link_click") || clicks;
  const lpvRate = linkClicks > 0 ? (lpv / linkClicks) * 100 : 0;

  const base = [{ label: "Spend", value: fmt(spend, "currency") }];

  switch (goal) {
    case "sales":
      return [
        ...base,
        { label: "ROAS", value: roas > 0 ? fmt(roas, "multiplier") : "—" },
        { label: "CPA", value: cpa > 0 ? fmt(cpa, "currency") : "—" },
        { label: "CTR", value: fmt(ctr, "percent") },
        { label: "Frequency", value: frequency > 0 ? frequency.toFixed(1) : "—" },
        { label: "Revenue", value: revenue > 0 ? fmt(revenue, "currency") : "—" },
      ];
    case "leads": {
      const leads = pc.count || getAction(mr, "leadgen_grouped") || getAction(mr, "onsite_conversion.messaging_first_reply") || conversions;
      const cpl = leads > 0 ? spend / leads : 0;
      return [
        ...base,
        { label: "CPL", value: cpl > 0 ? fmt(cpl, "currency") : "—" },
        { label: "Leads", value: leads > 0 ? fmt(leads, "number") : "—" },
        { label: "CTR", value: fmt(ctr, "percent") },
        { label: "Frequency", value: frequency > 0 ? frequency.toFixed(1) : "—" },
        { label: "Reach", value: reach > 0 ? fmt(reach, "number") : "—" },
      ];
    }
    case "traffic":
      return [
        ...base,
        { label: "CTR", value: fmt(ctr, "percent") },
        { label: "LPV Rate", value: lpvRate > 0 ? lpvRate.toFixed(0) + "%" : "—" },
        { label: "LPVs", value: lpv > 0 ? fmt(lpv, "number") : "—" },
        { label: "CPC", value: clicks > 0 ? fmt(spend / clicks, "currency") : "—" },
        { label: "Frequency", value: frequency > 0 ? frequency.toFixed(1) : "—" },
      ];
    case "awareness":
      return [
        ...base,
        { label: "CPM", value: cpm > 0 ? fmt(cpm, "currency") : "—" },
        { label: "Reach", value: reach > 0 ? fmt(reach, "number") : "—" },
        { label: "Impressions", value: fmt(impressions, "number") },
        { label: "Frequency", value: frequency > 0 ? frequency.toFixed(1) : "—" },
        { label: "CTR", value: fmt(ctr, "percent") },
      ];
    case "engagement": {
      const engagements = getAction(mr, "post_engagement") || 0;
      const cpe = engagements > 0 ? spend / engagements : 0;
      return [
        ...base,
        { label: "Engagements", value: engagements > 0 ? fmt(engagements, "number") : "—" },
        { label: "CPE", value: cpe > 0 ? fmt(cpe, "currency") : "—" },
        { label: "CTR", value: fmt(ctr, "percent") },
        { label: "Frequency", value: frequency > 0 ? frequency.toFixed(1) : "—" },
        { label: "Reach", value: reach > 0 ? fmt(reach, "number") : "—" },
      ];
    }
    default:
      return [
        ...base,
        { label: "ROAS", value: roas > 0 ? fmt(roas, "multiplier") : "—" },
        { label: "CPA", value: cpa > 0 ? fmt(cpa, "currency") : "—" },
        { label: "CTR", value: fmt(ctr, "percent") },
        { label: "Frequency", value: frequency > 0 ? frequency.toFixed(1) : "—" },
        { label: "Reach", value: reach > 0 ? fmt(reach, "number") : "—" },
      ];
  }
}

const HEADER_COLORS: Record<SignalLevel, { bg: string; text: string }> = {
  critical: { bg: "bg-[#dc2626]", text: "text-white" },
  warning: { bg: "bg-[#d97706]", text: "text-white" },
  positive: { bg: "bg-[#16a34a]", text: "text-white" },
  excellent: { bg: "bg-[#7c3aed]", text: "text-white" },
  none: { bg: "bg-muted", text: "text-foreground" },
};

export function SignalDetailPanel({ open, onClose, row, signal }: SignalDetailPanelProps) {
  if (!row) return null;

  const goal = signal.goal || detectGoal(row);
  const bullets = generateReasonBullets(row, signal.level, goal);
  const header = HEADER_COLORS[signal.level];
  const colors = SIGNAL_COLORS[signal.level];
  const metrics = getGoalMetrics(row, goal);

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="right" className="p-0 w-[340px] sm:max-w-[340px] border-l border-border" style={{ maxWidth: 340 }}>
        {/* Header */}
        <div className={cn("px-4 py-3 flex items-center justify-between", header.bg, header.text)}>
          <div>
            <div className="text-sm font-semibold flex items-center gap-1.5">
              {colors.dot} {signal.label || "Signal"}
            </div>
            <div className="text-xs opacity-90 mt-0.5 truncate max-w-[260px]">{row.campaign_name}</div>
          </div>
          <button onClick={onClose} className="rounded p-1 hover:bg-white/20 transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Goal badge */}
        <div className="px-4 pt-3 pb-1">
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
            Goal: {GOAL_LABELS[goal]}
          </span>
        </div>

        {/* Section 1: Why */}
        <div className="px-4 py-3 border-b border-border">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2.5">
            Why this signal?
          </h3>
          <ul className="space-y-2">
            {bullets.map((b, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                <span
                  className="mt-1.5 h-1.5 w-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: colors.border !== "transparent" ? colors.border : "hsl(var(--muted-foreground))" }}
                />
                {b}
              </li>
            ))}
          </ul>
          {signal.recommendation && (
            <div className="mt-3 text-xs text-muted-foreground italic">
              💡 {signal.recommendation}
            </div>
          )}
          {signal.ruleName && (
            <div className="mt-2 text-[11px] text-muted-foreground">
              Matched rule: <span className="font-medium text-foreground">{signal.ruleName}</span>
            </div>
          )}
        </div>

        {/* Section 2: Metrics */}
        <div className="px-4 py-4">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2.5">
            Campaign Metrics
          </h3>
          <div className="grid grid-cols-2 gap-x-4 gap-y-3">
            {metrics.map((m) => (
              <div key={m.label}>
                <div className="text-[11px] text-muted-foreground">{m.label}</div>
                <div className="text-sm font-semibold text-foreground">{m.value}</div>
              </div>
            ))}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
