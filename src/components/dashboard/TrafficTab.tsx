import { MousePointerClick, Eye, Percent, DollarSign, ExternalLink, ArrowRight } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, ReferenceLine } from "recharts";
import { GoalMetricCard } from "./GoalMetricCard";
import { GoalsSection } from "./GoalsSection";
import { cn } from "@/lib/utils";
import type { TabMetrics, ChartDay } from "@/hooks/useGoalBasedDashboard";
import type { Goal } from "@/hooks/useDashboardGoals";

const fmt = (v: number) => "৳" + v.toLocaleString("en-IN", { maximumFractionDigits: 0 });
const fmtN = (v: number) => v.toLocaleString("en-IN");

interface Props {
  metrics: TabMetrics;
  chartData: ChartDay[];
  goals: Goal[];
  onAddGoal: (g: Omit<Goal, "id">) => void;
  onDeleteGoal: (id: string) => void;
}

export function TrafficTab({ metrics, chartData, goals, onAddGoal, onDeleteGoal }: Props) {
  const lpvHealth = metrics.lpvRate > 70 ? { label: "🟢 Excellent", color: "text-green-600" }
    : metrics.lpvRate > 50 ? { label: "🟡 Good", color: "text-yellow-600" }
    : metrics.lpvRate > 30 ? { label: "🟠 Needs optimization", color: "text-orange-500" }
    : { label: "🔴 Landing page issue", color: "text-red-500" };

  const currentValues: Record<string, number> = {
    link_clicks: metrics.linkClicks,
    landing_page_views: metrics.landingPageViews,
    lpv_rate: metrics.lpvRate,
    cpc: metrics.cpc,
  };

  // Funnel data
  const funnel = [
    { label: "Impressions", value: metrics.impressions },
    { label: "Clicks", value: metrics.linkClicks },
    { label: "LPV", value: metrics.landingPageViews },
    { label: "Conversions", value: metrics.totalConversions },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <GoalMetricCard label="Link Clicks" value={fmtN(metrics.linkClicks)} icon={MousePointerClick} borderColor="#4f46e5" />
        <GoalMetricCard label="Landing Page Views" value={fmtN(metrics.landingPageViews)} icon={Eye} borderColor="#4f46e5" />
        <GoalMetricCard label="LPV Rate" value={`${metrics.lpvRate.toFixed(1)}%`} icon={Percent} borderColor="#4f46e5" />
        <GoalMetricCard label="CPC" value={fmt(metrics.cpc)} icon={DollarSign} borderColor="#4f46e5" />
        <GoalMetricCard label="Cost per LPV" value={fmt(metrics.costPerLpv)} icon={DollarSign} borderColor="#4f46e5" />
        <GoalMetricCard label="Outbound Clicks" value={fmtN(metrics.outboundClicks)} icon={ExternalLink} borderColor="#4f46e5" />
      </div>

      {/* LPV Rate Health */}
      <div className="rounded-xl border border-border bg-card p-5" style={{ borderTopWidth: "3px", borderTopColor: "#4f46e5" }}>
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold">LPV Rate Health</h4>
          <span className={cn("text-sm font-medium", lpvHealth.color)}>
            {metrics.lpvRate.toFixed(1)}% — {lpvHealth.label}
          </span>
        </div>
      </div>

      {/* Traffic Funnel */}
      <div className="rounded-xl border border-border bg-card p-5">
        <h4 className="text-sm font-semibold mb-4">Traffic Funnel</h4>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          {funnel.map((step, i) => (
            <div key={step.label} className="flex items-center gap-2">
              <div className="text-center">
                <p className="text-lg font-bold">{fmtN(step.value)}</p>
                <p className="text-xs text-muted-foreground">{step.label}</p>
                {i > 0 && funnel[i - 1].value > 0 && (
                  <p className="text-xs text-primary font-medium">{((step.value / funnel[i - 1].value) * 100).toFixed(1)}%</p>
                )}
              </div>
              {i < funnel.length - 1 && <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" />}
            </div>
          ))}
        </div>
      </div>

      <GoalsSection tab="traffic" goals={goals} currentValues={currentValues} onAdd={onAddGoal} onDelete={onDeleteGoal} />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5">
          <h4 className="text-sm font-semibold mb-4">Daily Traffic</h4>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
              <Bar dataKey="linkClicks" fill="#4f46e5" radius={[4, 4, 0, 0]} name="Link Clicks" />
              <Bar dataKey="lpv" fill="#818cf8" radius={[4, 4, 0, 0]} name="LPV" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <h4 className="text-sm font-semibold mb-4">LPV Rate Trend</h4>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => [`${v.toFixed(1)}%`]} contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
              <ReferenceLine y={70} stroke="#16a34a" strokeDasharray="5 5" label={{ value: "Target", fill: "#16a34a", fontSize: 11 }} />
              <Line type="monotone" dataKey="lpvRate" stroke="#4f46e5" strokeWidth={2} dot={{ r: 3 }} name="LPV Rate" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 lg:col-span-2">
          <h4 className="text-sm font-semibold mb-4">CPC Over Time</h4>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => `৳${v}`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => [fmt(v)]} contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
              <Line type="monotone" dataKey="cpc" stroke="#4f46e5" strokeWidth={2} dot={{ r: 3 }} name="CPC" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
