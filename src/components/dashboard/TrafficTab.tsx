import { MousePointerClick, Eye, Percent, DollarSign, ExternalLink, ArrowRight } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, ReferenceLine } from "recharts";
import { ThemedMetricCard } from "./ThemedMetricCard";
import { GoalsSection } from "./GoalsSection";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/LanguageContext";
import type { TabMetrics, ChartDay } from "@/hooks/useGoalBasedDashboard";
import type { Goal } from "@/hooks/useDashboardGoals";

const fmtN = (v: number) => v.toLocaleString("en-IN");

interface Props {
  metrics: TabMetrics;
  chartData: ChartDay[];
  goals: Goal[];
  onAddGoal: (g: Omit<Goal, "id">) => void;
  onDeleteGoal: (id: string) => void;
}

export function TrafficTab({ metrics, chartData, goals, onAddGoal, onDeleteGoal }: Props) {
  const { t, formatCurrency, currencySymbol } = useLanguage();
  const fmt = formatCurrency;

  const lpvHealth = metrics.lpvRate > 70 ? { label: `🟢 ${t("excellent")}`, color: "text-green-600" }
    : metrics.lpvRate > 50 ? { label: `🟡 ${t("good")}`, color: "text-yellow-600" }
    : metrics.lpvRate > 30 ? { label: `🟠 ${t("needsOptimization")}`, color: "text-orange-500" }
    : { label: `🔴 ${t("landingPageIssue")}`, color: "text-red-500" };

  const currentValues: Record<string, number> = {
    link_clicks: metrics.linkClicks,
    landing_page_views: metrics.landingPageViews,
    lpv_rate: metrics.lpvRate,
    cpc: metrics.cpc,
  };

  const funnel = [
    { label: t("impressions"), value: metrics.impressions },
    { label: t("linkClicks"), value: metrics.linkClicks },
    { label: "LPV", value: metrics.landingPageViews },
    { label: t("results"), value: metrics.totalConversions },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <ThemedMetricCard label={t("linkClicks")} value={fmtN(metrics.linkClicks)} icon={MousePointerClick} colorTheme="purple" progressPercent={70} />
        <ThemedMetricCard label={t("landingPageViews")} value={fmtN(metrics.landingPageViews)} icon={Eye} colorTheme="blue" progressPercent={60} />
        <ThemedMetricCard label={t("lpvRate")} value={`${metrics.lpvRate.toFixed(1)}%`} icon={Percent} colorTheme="amber" progressPercent={metrics.lpvRate} />
        <ThemedMetricCard label={t("cpc")} value={fmt(metrics.cpc)} icon={DollarSign} colorTheme="green" progressPercent={45} />
        <ThemedMetricCard label={t("costPerLpv")} value={fmt(metrics.costPerLpv)} icon={DollarSign} colorTheme="cyan" progressPercent={55} />
        <ThemedMetricCard label={t("outboundClicks")} value={fmtN(metrics.outboundClicks)} icon={ExternalLink} colorTheme="teal" progressPercent={50} />
      </div>

      <div className="rounded-xl border border-border bg-card p-5" style={{ borderTopWidth: "3px", borderTopColor: "#4f46e5" }}>
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold">{t("lpvRateHealth")}</h4>
          <span className={cn("text-sm font-medium", lpvHealth.color)}>
            {metrics.lpvRate.toFixed(1)}% — {lpvHealth.label}
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-5">
        <h4 className="text-sm font-semibold mb-4">{t("trafficFunnel")}</h4>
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
          <h4 className="text-sm font-semibold mb-4">{t("dailyTraffic")}</h4>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
              <Bar dataKey="linkClicks" fill="#4f46e5" radius={[4, 4, 0, 0]} name={t("linkClicks")} />
              <Bar dataKey="lpv" fill="#818cf8" radius={[4, 4, 0, 0]} name="LPV" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <h4 className="text-sm font-semibold mb-4">{t("lpvRateTrend")}</h4>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => [`${v.toFixed(1)}%`]} contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
              <ReferenceLine y={70} stroke="#16a34a" strokeDasharray="5 5" />
              <Line type="monotone" dataKey="lpvRate" stroke="#4f46e5" strokeWidth={2} dot={{ r: 3 }} name={t("lpvRate")} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 lg:col-span-2">
          <h4 className="text-sm font-semibold mb-4">{t("cpcOverTime")}</h4>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => `${currencySymbol}${currencySymbol === "$" ? (v/125).toFixed(0) : v}`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => [fmt(v)]} contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
              <Line type="monotone" dataKey="cpc" stroke="#4f46e5" strokeWidth={2} dot={{ r: 3 }} name={t("cpc")} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
