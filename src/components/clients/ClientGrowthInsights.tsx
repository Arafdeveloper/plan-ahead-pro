import { useMemo } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card } from "@/components/ui/card";
import { Lightbulb } from "lucide-react";
import type { ClientRecord } from "@/hooks/useClients";
import { CLIENT_SOURCES, isMarketplace, sourceLabel } from "@/lib/client-sources";
import { formatMoney } from "@/lib/client-utils";

const MP = "hsl(217 80% 60%)";
const OFF = "hsl(152 55% 48%)";

function trend(series: number[]) {
  const last = series.slice(-3).reduce((a, b) => a + b, 0);
  const prev = series.slice(-6, -3).reduce((a, b) => a + b, 0);
  if (prev === 0 && last === 0) return { label: "No data", cls: "text-muted-foreground" };
  if (prev === 0) return { label: "Rising", cls: "text-[hsl(152_55%_48%)]" };
  const ch = (last - prev) / prev;
  if (ch > 0.15) return { label: "Rising", cls: "text-[hsl(152_55%_48%)]" };
  if (ch < -0.15) return { label: "Falling", cls: "text-destructive" };
  return { label: "Flat", cls: "text-[hsl(217_80%_60%)]" };
}

export function ClientGrowthInsights({ clients }: { clients: ClientRecord[] }) {
  const data = useMemo(() => {
    const now = new Date();
    const months = Array.from({ length: 9 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 8 + i, 1);
      return { key: `${d.getFullYear()}-${d.getMonth()}`, month: d.toLocaleString("en", { month: "short" }), marketplace: 0, off: 0 };
    });
    const bySource: Record<string, { count: number; total: number }> = {};
    for (const c of clients) {
      const src = c.source || "other";
      bySource[src] ??= { count: 0, total: 0 };
      bySource[src].count++;
      if (c.status === "active") bySource[src].total += Number(c.monthly_value ?? 0);
      const d = new Date(c.contract_start || c.created_at);
      const m = months.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`);
      if (m) isMarketplace(src) ? m.marketplace++ : m.off++;
    }
    const grand = Object.values(bySource).reduce((a, b) => a + b.total, 0);
    const rows = CLIENT_SOURCES.filter((s) => bySource[s.value]).map((s) => {
      const r = bySource[s.value];
      return { source: s.label, value: s.value, count: r.count, total: r.total, avg: r.count ? r.total / r.count : 0, share: grand ? (r.total / grand) * 100 : 0 };
    }).sort((a, b) => b.total - a.total);
    let crossover: string | null = null;
    for (let i = 1; i < months.length; i++)
      if (months[i].off > months[i].marketplace && months[i - 1].off <= months[i - 1].marketplace) crossover = months[i].month;
    return { months, rows, crossover };
  }, [clients]);

  const offT = trend(data.months.map((m) => m.off));
  const mpT = trend(data.months.map((m) => m.marketplace));
  const topAvg = [...data.rows].sort((a, b) => b.avg - a.avg)[0];
  const overallAvg = data.rows.reduce((a, r) => a + r.total, 0) / Math.max(1, data.rows.reduce((a, r) => a + r.count, 0));

  return (
    <div className="space-y-4">
      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Client growth by channel</h2>
            <p className="text-sm text-muted-foreground">New clients per month, last 9 months</p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-4">
          <div><p className="text-xs text-muted-foreground">Off-marketplace trend</p><p className={`text-2xl font-semibold ${offT.cls}`}>{offT.label}</p></div>
          <div><p className="text-xs text-muted-foreground">Marketplace trend</p><p className={`text-2xl font-semibold ${mpT.cls}`}>{mpT.label}</p></div>
          <div><p className="text-xs text-muted-foreground">Crossover point</p><p className="text-2xl font-semibold text-foreground">{data.crossover ?? "—"}</p></div>
        </div>
        <div className="mt-4 h-64">
          <ResponsiveContainer>
            <AreaChart data={data.months}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
              <YAxis allowDecimals={false} stroke="hsl(var(--muted-foreground))" fontSize={12} />
              <Tooltip contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
              <Legend />
              <Area type="monotone" dataKey="marketplace" name="Marketplace (Upwork, Fiverr)" stroke={MP} fill={MP} fillOpacity={0.12} strokeWidth={2} dot={{ r: 4 }} />
              <Area type="monotone" dataKey="off" name="Off-marketplace" stroke={OFF} fill={OFF} fillOpacity={0.12} strokeWidth={2} strokeDasharray="6 4" dot={{ r: 4 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <h3 className="font-semibold text-foreground">Monthly revenue by source</h3>
          <p className="mb-3 text-xs text-muted-foreground">Active clients' monthly retainer</p>
          {data.rows.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Set a source on your clients to see the breakdown.</p>
          ) : (
            <>
              <div className="h-48">
                <ResponsiveContainer>
                  <BarChart data={data.rows}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="source" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} tickFormatter={(v) => `$${v}`} />
                    <Tooltip formatter={(v: number) => formatMoney(v)} contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                    <Bar dataKey="total" name="Monthly $" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <table className="mt-3 w-full text-sm">
                <thead className="text-xs text-muted-foreground">
                  <tr className="border-b border-border"><th className="py-2 text-left">Source</th><th className="text-right">Clients</th><th className="text-right">Monthly</th><th className="text-right">Avg / client</th><th className="text-right">Share</th></tr>
                </thead>
                <tbody>
                  {data.rows.map((r) => (
                    <tr key={r.value} className="border-b border-border/50 text-foreground">
                      <td className="py-2">{r.source}</td><td className="text-right">{r.count}</td>
                      <td className="text-right">{formatMoney(r.total)}</td><td className="text-right">{formatMoney(r.avg)}</td>
                      <td className="text-right">{r.share.toFixed(0)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-2"><Lightbulb className="h-4 w-4 text-primary" /><h3 className="font-semibold text-foreground">Growth opportunity</h3></div>
          {topAvg && topAvg.avg > 0 ? (
            <div className="mt-3 space-y-3 text-sm">
              <p className="text-foreground"><b>{topAvg.source}</b> clients pay {formatMoney(topAvg.avg)}/month on average{overallAvg > 0 && ` — ${(topAvg.avg / overallAvg).toFixed(1)}x your overall average`}.</p>
              <p className="text-muted-foreground">Invest more time here to grow revenue fastest.</p>
              <p className="text-muted-foreground">Off-marketplace is <b className="text-foreground">{offT.label.toLowerCase()}</b>, marketplace is <b className="text-foreground">{mpT.label.toLowerCase()}</b>.</p>
            </div>
          ) : <p className="mt-3 text-sm text-muted-foreground">Add sources and retainers to get a suggestion.</p>}
        </Card>
      </div>
    </div>
  );
}

export { sourceLabel };
