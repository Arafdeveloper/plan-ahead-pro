import { X } from "lucide-react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { SIGNAL_COLORS, type SignalLevel } from "@/lib/ad-signals";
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

function generateReasonBullets(row: any, level: SignalLevel): string[] {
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
  const reach = Number(mr.reach || 0);
  const pc = getPrimaryConversion(mr, row.objective);

  const bullets: string[] = [];

  if (level === "critical") {
    if (roas > 0 && roas < 1) bullets.push(`ROAS is ${roas.toFixed(2)}x — below breakeven`);
    if (cpa > 0) bullets.push(`CPA ${fmt(cpa, "currency")} — high cost per conversion`);
    if (spend > 0 && conversions === 0) bullets.push(`${fmt(spend, "currency")} spent with 0 conversions`);
    if (ctr < 1 && impressions > 100) bullets.push(`CTR ${ctr.toFixed(2)}% — very low engagement`);
    if (bullets.length === 0) bullets.push(`Performance metrics below thresholds`);
  } else if (level === "warning") {
    if (frequency > 3) bullets.push(`Frequency ${frequency.toFixed(1)} — audience seeing ad too often`);
    if (roas > 0 && roas < 1.5) bullets.push(`ROAS ${roas.toFixed(2)}x — near breakeven`);
    if (ctr > 0 && ctr < 1) bullets.push(`CTR ${ctr.toFixed(2)}% — below average`);
    if (cpa > 0) bullets.push(`CPA ${fmt(cpa, "currency")} — needs optimization`);
    if (bullets.length === 0) bullets.push(`Some metrics need attention`);
  } else if (level === "positive") {
    if (roas >= 2) bullets.push(`ROAS ${roas.toFixed(2)}x — strong return`);
    if (ctr >= 2) bullets.push(`CTR ${ctr.toFixed(2)}% — excellent engagement`);
    if (cpa > 0 && roas >= 2) bullets.push(`CPA ${fmt(cpa, "currency")} — efficient spend`);
    if (pc.count > 0) bullets.push(`${pc.count} ${pc.label} generated`);
    if (bullets.length === 0) bullets.push(`Performance is above targets`);
  }

  return bullets.slice(0, 3);
}

const HEADER_COLORS: Record<SignalLevel, { bg: string; text: string }> = {
  critical: { bg: "bg-[#dc2626]", text: "text-white" },
  warning: { bg: "bg-[#d97706]", text: "text-white" },
  positive: { bg: "bg-[#16a34a]", text: "text-white" },
  none: { bg: "bg-muted", text: "text-foreground" },
};

export function SignalDetailPanel({ open, onClose, row, signal }: SignalDetailPanelProps) {
  if (!row) return null;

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

  const bullets = generateReasonBullets(row, signal.level);
  const header = HEADER_COLORS[signal.level];
  const colors = SIGNAL_COLORS[signal.level];

  const metrics = [
    { label: "Spend", value: fmt(spend, "currency") },
    { label: "ROAS", value: roas > 0 ? fmt(roas, "multiplier") : "—" },
    { label: "CPA", value: cpa > 0 ? fmt(cpa, "currency") : "—" },
    { label: "CTR", value: fmt(ctr, "percent") },
    { label: "Frequency", value: frequency > 0 ? frequency.toFixed(1) : "—" },
    { label: "Reach", value: reach > 0 ? fmt(reach, "number") : "—" },
  ];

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

        {/* Section 1: Why */}
        <div className="px-4 py-4 border-b border-border">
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
          {signal.ruleName && (
            <div className="mt-3 text-[11px] text-muted-foreground">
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
