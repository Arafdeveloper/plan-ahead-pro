import { useMemo, useState } from "react";
import {
  ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, Legend,
} from "recharts";
import { Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAdBreakdowns } from "@/hooks/useAdBreakdowns";
import TargetingSignals from "@/components/ads/TargetingSignals";
import { buildTargetingReport, SIGNAL_DIMS } from "@/lib/targeting-signals";
import {
  BREAKDOWNS, DEFAULT_BREAKDOWNS, CHART_COLORS, METRIC_OPTIONS,
  aggregateRows, byId, formatValue,
  type BreakdownDef, type MetricKey,
} from "@/lib/ad-breakdowns";

const STORAGE_KEY = "adliq_auditor_breakdowns";

function readStored(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_BREAKDOWNS;
    const arr = JSON.parse(raw);
    return Array.isArray(arr) && arr.length ? arr.filter((id: string) => !!byId(id)) : DEFAULT_BREAKDOWNS;
  } catch {
    return DEFAULT_BREAKDOWNS;
  }
}

function BreakdownCard({
  def, raws, syncing, onRefresh,
}: {
  def: BreakdownDef;
  raws: any[];
  syncing: boolean;
  onRefresh: () => void;
}) {
  const [metric, setMetric] = useState<MetricKey>("spend");
  const points = useMemo(() => aggregateRows(raws, def), [raws, def]);
  const top = def.chart === "line" ? points : points.slice(0, 12);
  const totalMetric = top.reduce((s, p) => s + (p[metric] as number), 0);

  return (
    <div className="rounded-xl border bg-card/60 backdrop-blur p-3 flex flex-col gap-2 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold">{def.label}</h3>
        <div className="flex items-center gap-1">
          <select
            value={metric}
            onChange={e => setMetric(e.target.value as MetricKey)}
            className="h-7 rounded-md border bg-background text-[11px] px-1.5"
          >
            {METRIC_OPTIONS.map(m => <option key={m.key} value={m.key}>{m.label}</option>)}
          </select>
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={onRefresh} disabled={syncing}>
            {syncing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
          </Button>
        </div>
      </div>

      {syncing && points.length === 0 ? (
        <div className="h-52 flex items-center justify-center text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin mr-2" /> Fetching from Meta…
        </div>
      ) : points.length === 0 ? (
        <div className="h-52 flex items-center justify-center text-xs text-muted-foreground text-center px-4">
          No data for this breakdown in the selected range.
        </div>
      ) : (
        <>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              {def.chart === "donut" ? (
                <PieChart>
                  <Pie data={top} dataKey={metric} nameKey="label" innerRadius="52%" outerRadius="80%" paddingAngle={2}>
                    {top.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                  </Pie>
                  <RTooltip
                    formatter={(v: any) => formatValue(Number(v), metric)}
                    contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12, color: "hsl(var(--popover-foreground))" }}
                  />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                </PieChart>
              ) : def.chart === "line" ? (
                <LineChart data={top} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} width={44} />
                  <RTooltip
                    formatter={(v: any) => formatValue(Number(v), metric)}
                    contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12, color: "hsl(var(--popover-foreground))" }}
                  />
                  <Line type="monotone" dataKey={metric} stroke={CHART_COLORS[0]} strokeWidth={2} dot={false} />
                </LineChart>
              ) : (
                <BarChart data={top} layout="vertical" margin={{ top: 5, right: 12, left: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 10 }} />
                  <YAxis type="category" dataKey="label" tick={{ fontSize: 10 }} width={110} />
                  <RTooltip
                    formatter={(v: any) => formatValue(Number(v), metric)}
                    contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12, color: "hsl(var(--popover-foreground))" }}
                  />
                  <Bar dataKey={metric} radius={[0, 4, 4, 0]}>
                    {top.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                  </Bar>
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>

          <div className="max-h-44 overflow-y-auto">
            <table className="w-full text-[11px]">
              <thead className="sticky top-0 bg-card">
                <tr className="text-muted-foreground">
                  <th className="text-left font-medium py-1">{def.label}</th>
                  <th className="text-right font-medium">Spend</th>
                  <th className="text-right font-medium">Impr.</th>
                  <th className="text-right font-medium">CTR</th>
                  <th className="text-right font-medium">Purch.</th>
                  <th className="text-right font-medium">ROAS</th>
                </tr>
              </thead>
              <tbody>
                {top.map(p => (
                  <tr key={p.label} className="border-t border-border/50">
                    <td className="py-1 pr-2 truncate max-w-[140px]">{p.label}</td>
                    <td className="text-right tabular-nums">{formatValue(p.spend, "spend")}</td>
                    <td className="text-right tabular-nums">{p.impressions.toLocaleString()}</td>
                    <td className="text-right tabular-nums">{p.ctr.toFixed(2)}%</td>
                    <td className="text-right tabular-nums">{p.purchases.toLocaleString()}</td>
                    <td className="text-right tabular-nums">{p.roas.toFixed(2)}x</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="text-[10px] text-muted-foreground">
            Total {METRIC_OPTIONS.find(m => m.key === metric)?.label}: {formatValue(totalMetric, metric)}
          </div>
        </>
      )}
    </div>
  );
}

export default function BreakdownSection({ campaignIds }: { campaignIds: string[] }) {
  const [enabled, setEnabled] = useState<string[]>(readStored);

  // Signal dimensions are always fetched so recommendations stay complete,
  // even when their chips are toggled off.
  const fetched = useMemo(
    () => Array.from(new Set([...enabled, ...SIGNAL_DIMS])).filter(id => !!byId(id)),
    [enabled]
  );
  const { rows, syncingKeys, syncBreakdown, refreshAll } = useAdBreakdowns(fetched);

  const toggle = (id: string) => {
    setEnabled(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };

  const idsSig = campaignIds.join("|");
  const scoped = useMemo(() => {
    if (campaignIds.length === 0) return rows;
    const set = new Set(campaignIds);
    return rows.filter(r => set.has(r.campaign_id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, idsSig]);


  const report = useMemo(() => {
    const map: Record<string, any[]> = {};
    for (const id of SIGNAL_DIMS) {
      const def = byId(id);
      if (!def) continue;
      map[id] = scoped.filter(r => r.breakdown_key === def.key).map(r => r.meta_raw);
    }
    return buildTargetingReport(map);
  }, [scoped]);

  const anySyncing = syncingKeys.length > 0;

  return (
    <section className="rounded-xl border bg-card/60 backdrop-blur p-4">
      <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
        <h2 className="text-sm font-semibold">Breakdowns</h2>
        <Button size="sm" variant="outline" onClick={refreshAll} disabled={anySyncing}>
          {anySyncing ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="mr-1.5 h-3.5 w-3.5" />}
          Refresh breakdowns
        </Button>
      </div>

      <div className="flex flex-wrap gap-1.5 mb-3">
        {BREAKDOWNS.map(b => (
          <button
            key={b.id}
            onClick={() => toggle(b.id)}
            className={cn(
              "text-[11px] px-2.5 py-1 rounded-full border transition-colors",
              enabled.includes(b.id)
                ? "border-primary bg-primary/10 text-primary font-medium"
                : "border-border text-muted-foreground hover:bg-muted/50"
            )}
          >
            {b.label}
          </button>
        ))}
      </div>

      <TargetingSignals report={report} />


      {enabled.length === 0 ? (
        <p className="text-xs text-muted-foreground">Select at least one breakdown above.</p>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
          {enabled.map(id => {
            const def = byId(id);
            if (!def) return null;
            const raws = scoped.filter(r => r.breakdown_key === def.key).map(r => r.meta_raw);
            return (
              <BreakdownCard
                key={id}
                def={def}
                raws={raws}
                syncing={syncingKeys.includes(def.key)}
                onRefresh={() => syncBreakdown(def)}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
