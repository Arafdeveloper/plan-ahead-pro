import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
} from "recharts";
import { Loader2, RefreshCw, FileDown, TrendingUp, TrendingDown, Minus, AlertTriangle, CheckCircle2, Info, Sparkles, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip as UITooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useCampaignAudit } from "@/hooks/useCampaignAudit";
import { useWorkspaceId } from "@/hooks/useWorkspaceId";
import { supabase } from "@/integrations/supabase/client";
import { PauseCircle, PlayCircle } from "lucide-react";
import { useMetaSync } from "@/hooks/useMetaSync";
import { runAuditRules } from "@/lib/audit-rules";
import { formatMetric, healthColor, labelMeta, buildTotalAudit, type CampaignAudit } from "@/lib/campaign-audit";
import { toast } from "sonner";
import BreakdownSection from "@/components/ads/BreakdownSection";
import { useReadOnly } from "@/contexts/ReadOnlyContext";

/* -------- small primitives -------- */

const toneBg: Record<string, string> = {
  green: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  blue: "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30",
  yellow: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
  orange: "bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30",
  red: "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30",
};

const healthHex = (h: ReturnType<typeof healthColor>) =>
  h === "green" ? "hsl(152 60% 40%)" : h === "yellow" ? "hsl(48 92% 50%)" : h === "orange" ? "hsl(30 92% 50%)" : "hsl(0 72% 51%)";

function Delta({ pct, dir }: { pct: number | null; dir: "up" | "down" | "flat" }) {
  if (pct == null) return <span className="text-[11px] text-muted-foreground">—</span>;
  const Icon = dir === "up" ? TrendingUp : dir === "down" ? TrendingDown : Minus;
  const cls = dir === "up" ? "text-emerald-500" : dir === "down" ? "text-red-500" : "text-muted-foreground";
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-[11px]", cls)}>
      <Icon className="h-3 w-3" />{Math.abs(pct).toFixed(1)}%
    </span>
  );
}

function KpiCard({ label, value, tip, delta }: { label: string; value: string; tip: string; delta?: CampaignAudit["deltas"][string] }) {
  return (
    <div className="rounded-xl border bg-card/60 backdrop-blur p-3 flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-muted-foreground uppercase tracking-wide">{label}</span>
        <UITooltip>
          <TooltipTrigger asChild><Info className="h-3 w-3 text-muted-foreground/60" /></TooltipTrigger>
          <TooltipContent className="max-w-xs text-xs">{tip}</TooltipContent>
        </UITooltip>
      </div>
      <div className="text-xl font-semibold leading-tight">{value}</div>
      {delta && <div>vs prev <Delta pct={delta.pct} dir={delta.dir} /></div>}
    </div>
  );
}

function ScoreRing({ score, size = 88 }: { score: number; size?: number }) {
  const h = healthColor(score);
  const color = healthHex(h);
  const r = (size - 12) / 2;
  const c = 2 * Math.PI * r;
  const off = c - (score / 100) * c;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={8} className="stroke-muted" fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={8} stroke={color} fill="none"
          strokeDasharray={c} strokeDashoffset={off} strokeLinecap="round" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-semibold">{score}</span>
        <span className="text-[9px] text-muted-foreground uppercase">/100</span>
      </div>
    </div>
  );
}

function ScoreBar({ label, score }: { label: string; score: number }) {
  const color = healthHex(healthColor(score));
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{score}</span>
      </div>
      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${score}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

/* -------- funnel -------- */

function Funnel({ a }: { a: CampaignAudit }) {
  const stages = [
    { label: "Impressions", value: a.impressions },
    { label: "Link Clicks", value: a.link_clicks || a.clicks },
    { label: "Landing Page Views", value: a.lpv },
    { label: "Add to Cart", value: a.atc },
    { label: "Initiate Checkout", value: a.ic },
    { label: "Purchases", value: a.purchases },
  ];
  const max = Math.max(...stages.map(s => s.value), 1);
  return (
    <div className="space-y-2">
      {stages.map((s, i) => {
        const prev = i > 0 ? stages[i - 1].value : null;
        const drop = prev && prev > 0 ? ((prev - s.value) / prev) * 100 : null;
        const width = (s.value / max) * 100;
        return (
          <div key={s.label} className="space-y-1">
            <div className="flex items-baseline justify-between text-xs">
              <span className="text-muted-foreground">{s.label}</span>
              <span className="font-medium tabular-nums">{s.value.toLocaleString()}</span>
            </div>
            <div className="h-6 rounded bg-muted/50 overflow-hidden">
              <div className="h-full rounded bg-gradient-to-r from-primary/70 to-primary transition-all"
                   style={{ width: `${Math.max(2, width)}%` }} />
            </div>
            {drop != null && (
              <div className="text-[10px] text-muted-foreground">
                Drop-off vs previous stage: <span className={drop > 70 ? "text-red-500 font-medium" : "text-foreground"}>{drop.toFixed(1)}%</span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* -------- Section wrapper -------- */

function Section({ title, children, right }: { title: React.ReactNode; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <section className="rounded-xl border bg-card/60 backdrop-blur p-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        {right}
      </div>
      {children}
    </section>
  );
}

/* -------- CSV export -------- */

function exportCsv(audits: CampaignAudit[]) {
  const cols: (keyof CampaignAudit)[] = [
    "campaign_name", "campaign_label", "spend", "revenue", "roas", "cpa", "cpm", "ctr",
    "hook_rate", "hold_rate", "outbound_ctr", "lpv_rate", "cost_per_lpv",
    "atc_rate", "checkout_rate", "purchase_rate", "purchase_from_checkout",
    "revenue_per_lpv", "overall_score", "creative_score", "traffic_score", "landing_score", "checkout_score",
  ];
  const header = cols.join(",");
  const rows = audits.map(a => cols.map(c => {
    const v = (a as any)[c];
    if (v == null) return "";
    if (typeof v === "string") return `"${v.replace(/"/g, '""')}"`;
    return v;
  }).join(","));
  const csv = [header, ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = `campaign-audit-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/* -------- main page -------- */

export default function AdsAuditor() {
  const { readOnly } = useReadOnly();

  const { audits, total, loading, hasData, refetch, currRows, prevRows } = useCampaignAudit();
  const { sync, syncing, connected } = useMetaSync(refetch);
  const workspaceId = useWorkspaceId();
  /** Empty set = all campaigns. */
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [toggling, setToggling] = useState(false);

  const isAll = selectedIds.length === 0;

  const toggleCampaign = (id: string) =>
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));

  const setCampaignStatus = async (status: "ACTIVE" | "PAUSED") => {
    if (!workspaceId || isAll) return;
    setToggling(true);
    try {
      for (const campaignId of selectedIds) {
        const { data, error } = await supabase.functions.invoke("meta-campaign-toggle", {
          body: { workspace_id: workspaceId, campaign_id: campaignId, status },
        });
        if (error || (data as any)?.error) throw new Error((data as any)?.error || error?.message);
      }
      toast.success(
        `${selectedIds.length} campaign${selectedIds.length > 1 ? "s" : ""} ${status === "PAUSED" ? "paused" : "activated"} on Meta`
      );
    } catch (e) {
      toast.error(`Failed: ${(e as Error).message}`);
    } finally {
      setToggling(false);
    }
  };

  const selected = useMemo(() => {
    if (isAll) return total;
    if (selectedIds.length === 1) {
      return audits.find(a => a.campaign_id === selectedIds[0]) ?? total;
    }
    const set = new Set(selectedIds);
    const c = currRows.filter(r => r.campaign_id && set.has(r.campaign_id));
    const p = prevRows.filter(r => r.campaign_id && set.has(r.campaign_id));
    const agg = buildTotalAudit(c, p);
    return agg ? { ...agg, campaign_name: `${selectedIds.length} campaigns selected` } : total;
  }, [selectedIds, isAll, audits, total, currRows, prevRows]);

  const diagnoses = useMemo(() => (selected ? runAuditRules(selected) : []), [selected]);


  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" /> AdliQ AI Meta Ads Auditor
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Per-campaign diagnosis — every metric explained, every problem flagged.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {connected && !readOnly && (
              <Button onClick={sync} disabled={syncing} variant="outline" size="sm">
                {syncing ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="mr-1.5 h-3.5 w-3.5" />}
                Sync Now
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => exportCsv(audits)} disabled={!hasData}>
              <FileDown className="mr-1.5 h-3.5 w-3.5" /> CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()} disabled={!hasData}>
              <FileDown className="mr-1.5 h-3.5 w-3.5" /> PDF
            </Button>
          </div>
        </div>

        {loading && !hasData && (
          <div className="rounded-xl border p-10 text-center text-muted-foreground">
            <Loader2 className="h-6 w-6 mx-auto animate-spin mb-2" /> Loading campaign data…
          </div>
        )}

        {!loading && !hasData && (
          <div className="rounded-xl border p-10 text-center">
            <p className="text-sm text-muted-foreground mb-3">No campaign data in this date range.</p>
            {!connected && <Link to="/admin/ads" className="text-sm text-primary underline">Connect Meta →</Link>}
          </div>
        )}

        {hasData && selected && (
          <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-4">
            {/* Campaign rail */}
            <aside className="rounded-xl border bg-card/60 backdrop-blur p-2 h-fit lg:sticky lg:top-4">
              <button
                onClick={() => setSelectedIds([])}
                className={cn(
                  "w-full text-left rounded-lg p-2.5 mb-1 border transition-colors",
                  isAll ? "border-primary bg-primary/5" : "border-transparent hover:bg-muted/50"
                )}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold">All Campaigns</span>
                  <span className="text-[10px] text-muted-foreground">{audits.length}</span>
                </div>
                <div className="flex items-center gap-2 text-[10px]">
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    {audits.filter(a => a.effective_status === "ACTIVE").length} Active
                  </span>
                  <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                    {audits.filter(a => a.effective_status !== "ACTIVE").length} Paused
                  </span>
                </div>
                <div className="text-[11px] text-muted-foreground mt-1">{formatMetric(total!.spend, "money")} spend</div>
              </button>

              <div className="flex items-center justify-between px-1 pb-1.5 text-[10px] text-muted-foreground">
                <span>{isAll ? "Select campaigns to compare" : `${selectedIds.length} selected`}</span>
                <div className="flex items-center gap-2">
                  <button className="hover:text-foreground underline" onClick={() => setSelectedIds(audits.map(a => a.campaign_id))}>
                    Select all
                  </button>
                  {!isAll && (
                    <button className="hover:text-foreground underline" onClick={() => setSelectedIds([])}>
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="max-h-[70vh] overflow-y-auto space-y-1 pr-1">
                {audits.map(a => {
                  const meta = labelMeta[a.campaign_label];
                  const isActive = a.effective_status === "ACTIVE";
                  const checked = selectedIds.includes(a.campaign_id);
                  return (
                    <button
                      key={a.campaign_id}
                      onClick={() => toggleCampaign(a.campaign_id)}
                      className={cn(
                        "w-full text-left rounded-lg p-2.5 border transition-colors",
                        checked ? "border-primary bg-primary/5" : "border-transparent hover:bg-muted/50"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-medium truncate flex-1 flex items-center gap-1.5">
                          <span
                            className={cn(
                              "h-3.5 w-3.5 shrink-0 rounded border flex items-center justify-center",
                              checked ? "bg-primary border-primary text-primary-foreground" : "border-border"
                            )}
                          >
                            {checked && <Check className="h-2.5 w-2.5" />}
                          </span>
                          <span
                            className={cn(
                              "h-2 w-2 shrink-0 rounded-full",
                              isActive ? "bg-emerald-500" : "bg-amber-500"
                            )}
                            title={isActive ? "Active" : "Paused"}
                          />
                          {a.campaign_name}
                        </span>
                        <span className={cn("text-[9px] px-1.5 py-0.5 rounded border uppercase font-medium", toneBg[meta.tone])}>
                          {meta.title}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>{formatMetric(a.spend, "money")}</span>
                        <span style={{ color: healthHex(healthColor(a.overall_score)) }}>
                          Score {a.overall_score}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </aside>


            {/* Detail */}
            <div className="flex flex-col gap-4 min-w-0">
              {/* Health + Scores */}
              <Section
                title={
                  <span className="flex items-center gap-2">
                    {selected.campaign_name}
                    {selectedIds.length === 1 && (
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded border uppercase font-medium",
                          selected.effective_status === "ACTIVE"
                            ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                            : "border-amber-500/30 bg-amber-500/15 text-amber-600 dark:text-amber-400"
                        )}
                      >
                        <span className={cn("h-1.5 w-1.5 rounded-full", selected.effective_status === "ACTIVE" ? "bg-emerald-500" : "bg-amber-500")} />
                        {selected.effective_status === "ACTIVE" ? "Active" : "Paused"}
                      </span>
                    )}
                    <span className="text-muted-foreground font-normal">— Health Overview</span>
                  </span>
                }
                right={!isAll && connected && !readOnly ? (
                  <div className="flex items-center gap-1.5">
                    <Button size="sm" variant="outline" disabled={toggling} onClick={() => setCampaignStatus("PAUSED")}>
                      <PauseCircle className="mr-1.5 h-3.5 w-3.5" /> Pause
                    </Button>
                    <Button size="sm" variant="outline" disabled={toggling} onClick={() => setCampaignStatus("ACTIVE")}>
                      <PlayCircle className="mr-1.5 h-3.5 w-3.5" /> Activate
                    </Button>
                  </div>
                ) : undefined}
              >
                <div className="grid grid-cols-1 md:grid-cols-[auto_1fr_1fr] gap-6 items-center">
                  <div className="flex items-center gap-4">
                    <ScoreRing score={selected.overall_score} />
                    <div>
                      <div className={cn("inline-block text-[10px] px-2 py-0.5 rounded border uppercase font-semibold", toneBg[labelMeta[selected.campaign_label].tone])}>
                        {labelMeta[selected.campaign_label].title}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">Overall Health</div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <ScoreBar label="Creative" score={selected.creative_score} />
                    <ScoreBar label="Traffic" score={selected.traffic_score} />
                  </div>
                  <div className="space-y-2">
                    <ScoreBar label="Landing" score={selected.landing_score} />
                    <ScoreBar label="Checkout" score={selected.checkout_score} />
                  </div>
                </div>
              </Section>

              {/* AI Diagnosis */}
              <Section title="AI Diagnosis">
                <div className="space-y-2">
                  {diagnoses.map(d => {
                    const Icon = d.severity === "critical" ? AlertTriangle : d.severity === "positive" ? CheckCircle2 : Info;
                    const tone = d.severity === "critical" ? "red" : d.severity === "warning" ? "orange" : d.severity === "positive" ? "green" : "blue";
                    return (
                      <div key={d.id} className={cn("rounded-lg border p-3", toneBg[tone])}>
                        <div className="flex items-start gap-2">
                          <Icon className="h-4 w-4 mt-0.5 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-semibold">{d.title}</div>
                            <ul className="mt-1.5 text-xs space-y-0.5 list-disc list-inside opacity-90">
                              {d.recommendations.map((r, i) => <li key={i}>{r}</li>)}
                            </ul>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Section>

              {/* Breakdowns */}
              <BreakdownSection campaignIds={selectedIds} />



              {/* KPI grid */}
              <Section title="Key Metrics">
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
                  <KpiCard label="Spend" value={formatMetric(selected.spend, "money")} tip="Total money spent on this campaign in the selected range." delta={selected.deltas.spend} />
                  <KpiCard label="Revenue" value={formatMetric(selected.revenue, "money")} tip="Total attributed revenue from Meta." delta={selected.deltas.revenue} />
                  <KpiCard label="ROAS" value={formatMetric(selected.roas, "x")} tip="Return on ad spend = Revenue / Spend." delta={selected.deltas.roas} />
                  <KpiCard label="Purchases" value={selected.purchases.toLocaleString()} tip="Purchase conversions attributed to this campaign." />
                  <KpiCard label="CPA" value={formatMetric(selected.cpa, "money")} tip="Cost per acquisition = Spend / Purchases." delta={selected.deltas.cpa} />
                  <KpiCard label="CPM" value={formatMetric(selected.cpm, "money")} tip="Cost per 1,000 impressions." delta={selected.deltas.cpm} />
                  <KpiCard label="CTR" value={formatMetric(selected.ctr, "pct")} tip="Click-through rate = Clicks / Impressions × 100." delta={selected.deltas.ctr} />
                  <KpiCard label="CPC" value={formatMetric(selected.cpc, "money")} tip="Cost per click = Spend / Clicks." />
                  <KpiCard label="Landing Page Views" value={selected.lpv.toLocaleString()} tip="Users who actually saw your landing page after clicking." />
                  <KpiCard label="Purchase / 100 LPV" value={formatMetric(selected.purchase_per_100_lpv, "num")} tip="Purchases per 100 landing page views." delta={selected.deltas.purchase_per_100_lpv} />
                  <KpiCard label="Health Score" value={String(selected.overall_score)} tip="Weighted composite of Creative, Traffic, Landing, Checkout scores." />
                  <KpiCard label="Frequency" value={formatMetric(selected.frequency, "ratio")} tip="Average times each user saw the ad. > 3 signals fatigue." />
                </div>
              </Section>

              {/* Creative + Traffic */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Section title="Creative Analysis">
                  <div className="grid grid-cols-2 gap-2">
                    <KpiCard label="Hook Rate" value={formatMetric(selected.hook_rate, "pct")} tip="3-sec video plays / Impressions × 100. 30%+ excellent." delta={selected.deltas.hook_rate} />
                    <KpiCard label="Hold Rate" value={formatMetric(selected.hold_rate, "pct")} tip="ThruPlays / 3-sec plays × 100. 40%+ excellent." delta={selected.deltas.hold_rate} />
                    <KpiCard label="Outbound CTR" value={formatMetric(selected.outbound_ctr, "pct")} tip="Outbound clicks / Impressions × 100. 2%+ excellent." />
                    <KpiCard label="Creative Score" value={String(selected.creative_score)} tip="Weighted: Hook 25%, Hold 20%, CTR 25%, LPV 15%, Purchase 15%." />
                  </div>
                </Section>
                <Section title="Traffic Quality">
                  <div className="grid grid-cols-2 gap-2">
                    <KpiCard label="Link Clicks" value={selected.link_clicks.toLocaleString()} tip="Clicks that specifically went to the link destination." />
                    <KpiCard label="Outbound Clicks" value={selected.outbound_clicks.toLocaleString()} tip="Clicks that took the user off Meta." />
                    <KpiCard label="LPV Rate" value={formatMetric(selected.lpv_rate, "pct")} tip="LPV / Link Clicks × 100. Low = page speed issue." delta={selected.deltas.lpv_rate} />
                    <KpiCard label="Cost per LPV" value={formatMetric(selected.cost_per_lpv, "money")} tip="Spend / Landing Page Views." />
                  </div>
                </Section>
              </div>

              {/* Funnel */}
              <Section title="Funnel Analysis">
                <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr] gap-6">
                  <Funnel a={selected} />
                  <div className="grid grid-cols-2 gap-2 self-start">
                    <KpiCard label="ATC Rate" value={formatMetric(selected.atc_rate, "pct")} tip="Add-to-Cart / LPV × 100." />
                    <KpiCard label="Checkout Rate" value={formatMetric(selected.checkout_rate, "pct")} tip="Initiate Checkout / ATC × 100." />
                    <KpiCard label="Purchase Rate" value={formatMetric(selected.purchase_rate, "pct")} tip="Purchases / LPV × 100." delta={selected.deltas.purchase_rate} />
                    <KpiCard label="Purchase / IC" value={formatMetric(selected.purchase_from_checkout, "pct")} tip="Purchases / Initiate Checkout × 100." />
                  </div>
                </div>
              </Section>

              {/* Revenue Analysis */}
              <Section title="Revenue Analysis">
                <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                  <KpiCard label="Revenue" value={formatMetric(selected.revenue, "money")} tip="Total revenue attributed by Meta." />
                  <KpiCard label="ROAS" value={formatMetric(selected.roas, "x")} tip="Revenue / Spend." />
                  <KpiCard label="CPA" value={formatMetric(selected.cpa, "money")} tip="Spend / Purchases." />
                  <KpiCard label="AOV" value={formatMetric(selected.aov, "money")} tip="Revenue / Purchases (average order value)." />
                  <KpiCard label="Revenue / LPV" value={formatMetric(selected.revenue_per_lpv, "money")} tip="Revenue divided by landing page views." />
                </div>
              </Section>

              {/* Daily trend */}
              <Section title="Daily Trend">
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={selected.daily}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="date" tickFormatter={d => d.slice(5)} fontSize={10} />
                      <YAxis yAxisId="l" fontSize={10} />
                      <YAxis yAxisId="r" orientation="right" fontSize={10} />
                      <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                      <Line yAxisId="l" type="monotone" dataKey="spend" stroke="hsl(220 80% 60%)" strokeWidth={2} dot={false} name="Spend" />
                      <Line yAxisId="l" type="monotone" dataKey="revenue" stroke="hsl(152 60% 45%)" strokeWidth={2} dot={false} name="Revenue" />
                      <Line yAxisId="r" type="monotone" dataKey="roas" stroke="hsl(38 92% 55%)" strokeWidth={2} dot={false} name="ROAS" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </Section>
            </div>
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}
