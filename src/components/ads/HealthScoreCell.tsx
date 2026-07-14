import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  buildCampaignAudits,
  healthColor,
  labelMeta,
  formatMetric,
  type RawMetaRow,
  type CampaignAudit,
} from "@/lib/campaign-audit";

function scoreFromRow(row: any): CampaignAudit | null {
  const synth: RawMetaRow = {
    campaign_id: row.campaign_id || row.campaign_name || "row",
    campaign_name: row.campaign_name || "Row",
    adset_id: null,
    ad_id: null,
    effective_status: row.effective_status || null,
    objective: row.objective || null,
    date: "1970-01-01",
    spend: Number(row.spend) || 0,
    revenue: Number(row.revenue) || 0,
    impressions: Number(row.impressions) || 0,
    clicks: Number(row.clicks) || 0,
    conversions: Number(row.conversions) || 0,
    conversions_value: null,
    meta_raw: row.meta_raw || {},
  };
  const audits = buildCampaignAudits([synth], []);
  return audits[0] || null;
}

const colorClasses: Record<ReturnType<typeof healthColor>, string> = {
  red: "bg-destructive/15 text-destructive border-destructive/30",
  orange: "bg-warning/15 text-warning border-warning/40",
  yellow: "bg-yellow-500/15 text-yellow-600 dark:text-yellow-400 border-yellow-500/30",
  green: "bg-success/15 text-success border-success/30",
};

function Bar({ label, value }: { label: string; value: number }) {
  const c = healthColor(value);
  const barColor =
    c === "green" ? "bg-success" :
    c === "yellow" ? "bg-yellow-500" :
    c === "orange" ? "bg-warning" : "bg-destructive";
  return (
    <div>
      <div className="flex items-center justify-between text-[11px] mb-1">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold tabular-nums">{value}</span>
      </div>
      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
        <div className={cn("h-full rounded-full transition-all", barColor)} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </div>
    </div>
  );
}

export function HealthScoreCell({ row }: { row: any }) {
  const audit = scoreFromRow(row);
  if (!audit) return <span className="text-muted-foreground text-xs">—</span>;

  const score = audit.overall_score;
  const c = healthColor(score);
  const meta = labelMeta[audit.campaign_label];

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          onClick={(e) => e.stopPropagation()}
          className={cn(
            "inline-flex items-center justify-center min-w-[42px] rounded-md border px-2 py-1 text-xs font-bold tabular-nums transition-transform hover:scale-105 cursor-pointer",
            colorClasses[c],
          )}
          title={`Health score · click for details`}
        >
          {score}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs text-muted-foreground">Health Score</div>
            <div className="text-2xl font-bold tabular-nums">{score}<span className="text-sm text-muted-foreground">/100</span></div>
          </div>
          <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold border", colorClasses[c])}>
            {meta.title}
          </span>
        </div>

        <div className="space-y-2.5 pt-1">
          <Bar label="Creative" value={audit.creative_score} />
          <Bar label="Traffic" value={audit.traffic_score} />
          <Bar label="Landing" value={audit.landing_score} />
          <Bar label="Checkout" value={audit.checkout_score} />
        </div>

        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border text-center">
          <div>
            <div className="text-[10px] text-muted-foreground">ROAS</div>
            <div className="text-sm font-semibold">{formatMetric(audit.roas, "x")}</div>
          </div>
          <div>
            <div className="text-[10px] text-muted-foreground">CTR</div>
            <div className="text-sm font-semibold">{formatMetric(audit.ctr, "pct")}</div>
          </div>
          <div>
            <div className="text-[10px] text-muted-foreground">CPA</div>
            <div className="text-sm font-semibold">{formatMetric(audit.cpa, "money")}</div>
          </div>
        </div>

        <p className="text-[11px] text-muted-foreground leading-relaxed pt-1 border-t border-border">
          Overall = 35% Creative + 20% Traffic + 25% Landing + 20% Checkout. Click a campaign to open the full Ads Auditor for deeper analysis.
        </p>
      </PopoverContent>
    </Popover>
  );
}
