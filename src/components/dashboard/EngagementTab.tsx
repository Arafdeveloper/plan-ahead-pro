import { Heart, ThumbsUp, MessageSquare, Share2, Target, Eye } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { ThemedMetricCard } from "./ThemedMetricCard";
import { GoalsSection } from "./GoalsSection";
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

export function EngagementTab({ metrics, chartData, goals, onAddGoal, onDeleteGoal }: Props) {
  const { t, formatCurrency, currencySymbol } = useLanguage();
  const fmt = formatCurrency;

  const pie = [
    { name: t("pageLikes"), value: metrics.pageLikes, color: "#e1306c" },
    { name: t("comments"), value: metrics.comments, color: "#7c3aed" },
    { name: t("shares"), value: metrics.shares, color: "#0891b2" },
  ].filter(d => d.value > 0);

  const currentValues: Record<string, number> = {
    total_engagements: metrics.totalEngagements,
    page_likes: metrics.pageLikes,
    cost_per_engagement: metrics.costPerEngagement,
    reach: metrics.reach,
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <ThemedMetricCard label={t("totalEngagements")} value={fmtN(metrics.totalEngagements)} icon={Heart} colorTheme="pink" progressPercent={75} />
        <ThemedMetricCard label={t("pageLikes")} value={fmtN(metrics.pageLikes)} icon={ThumbsUp} colorTheme="purple" progressPercent={60} />
        <ThemedMetricCard label={t("comments")} value={fmtN(metrics.comments)} icon={MessageSquare} colorTheme="blue" progressPercent={45} />
        <ThemedMetricCard label={t("shares")} value={fmtN(metrics.shares)} icon={Share2} colorTheme="teal" progressPercent={35} />
        <ThemedMetricCard label={t("costPerEngagement")} value={fmt(metrics.costPerEngagement)} icon={Target} colorTheme="amber" progressPercent={50} />
        <ThemedMetricCard label={t("reach")} value={fmtN(metrics.reach)} icon={Eye} colorTheme="cyan" progressPercent={80} />
      </div>

      <GoalsSection tab="engagement" goals={goals} currentValues={currentValues} onAdd={onAddGoal} onDelete={onDeleteGoal} />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5">
          <h4 className="text-sm font-semibold mb-4">{t("dailyEngagementTrend")}</h4>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
              <Line type="monotone" dataKey="engagements" stroke="#e1306c" strokeWidth={2} dot={{ r: 3 }} name={t("totalEngagements")} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <h4 className="text-sm font-semibold mb-4">{t("engagementBreakdown")}</h4>
          {pie.length === 0 ? (
            <div className="flex items-center justify-center h-[250px] text-sm text-muted-foreground">No engagement data</div>
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={pie} cx="50%" cy="50%" innerRadius={50} outerRadius={90} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {pie.map((d, i) => <Cell key={i} fill={d.color} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="rounded-xl border border-border bg-card p-5 lg:col-span-2">
          <h4 className="text-sm font-semibold mb-4">{t("cpeOverTime")}</h4>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => `${currencySymbol}${currencySymbol === "$" ? (v/125).toFixed(0) : v}`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => [fmt(v)]} contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
              <Line type="monotone" dataKey="cpe" stroke="#e1306c" strokeWidth={2} dot={{ r: 3 }} name="CPE" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
