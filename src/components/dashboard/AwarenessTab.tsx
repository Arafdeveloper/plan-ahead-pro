import { Eye, BarChart3, Repeat, DollarSign, Users, Brain, AlertTriangle } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, ReferenceLine } from "recharts";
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

export function AwarenessTab({ metrics, chartData, goals, onAddGoal, onDeleteGoal }: Props) {
  const { t, formatCurrency, currencySymbol } = useLanguage();
  const fmt = formatCurrency;

  const currentValues: Record<string, number> = {
    reach: metrics.reach,
    frequency: metrics.frequency,
    cpm: metrics.cpm,
    impressions: metrics.impressions,
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <ThemedMetricCard label={t("reach")} value={fmtN(metrics.reach)} icon={Eye} colorTheme="amber" progressPercent={70} />
        <ThemedMetricCard label={t("impressions")} value={fmtN(metrics.impressions)} icon={BarChart3} colorTheme="purple" progressPercent={85} />
        <ThemedMetricCard label={t("frequency")} value={metrics.frequency.toFixed(2)} icon={Repeat} colorTheme="pink" progressPercent={metrics.frequency > 4 ? 95 : 45} />
        <ThemedMetricCard label={t("cpm")} value={fmt(metrics.cpm)} icon={DollarSign} colorTheme="blue" progressPercent={55} />
        <ThemedMetricCard label={t("uniqueReach")} value={fmtN(metrics.uniqueReach)} icon={Users} colorTheme="teal" progressPercent={65} />
        <ThemedMetricCard label={t("adRecallRate")} value={`${metrics.adRecallRate.toFixed(1)}%`} icon={Brain} colorTheme="cyan" progressPercent={metrics.adRecallRate} />
      </div>

      {metrics.frequency > 4 && (
        <div className="rounded-xl border border-yellow-300 bg-yellow-50 dark:bg-yellow-950/30 dark:border-yellow-800 p-5">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="w-5 h-5 text-yellow-600" />
            <h4 className="text-sm font-semibold text-yellow-800 dark:text-yellow-400">{t("adFatigueRisk")}</h4>
          </div>
          <p className="text-sm text-yellow-700 dark:text-yellow-300">
            {t("frequency")} <strong>{metrics.frequency.toFixed(1)}</strong>
          </p>
        </div>
      )}

      <GoalsSection tab="awareness" goals={goals} currentValues={currentValues} onAdd={onAddGoal} onDelete={onDeleteGoal} />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5">
          <h4 className="text-sm font-semibold mb-4">{t("reachTrend")}</h4>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
              <Line type="monotone" dataKey="reach" stroke="#d97706" strokeWidth={2} dot={{ r: 3 }} name={t("reach")} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <h4 className="text-sm font-semibold mb-4">{t("impressionsVsReach")}</h4>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
              <Bar dataKey="impressions" fill="#d97706" radius={[4, 4, 0, 0]} name={t("impressions")} />
              <Bar dataKey="reach" fill="#f59e0b" radius={[4, 4, 0, 0]} name={t("reach")} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <h4 className="text-sm font-semibold mb-4">{t("frequencyOverTime")}</h4>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
              <ReferenceLine y={4} stroke="#dc2626" strokeDasharray="5 5" label={{ value: "Warning", fill: "#dc2626", fontSize: 11 }} />
              <Line type="monotone" dataKey="frequency" stroke="#d97706" strokeWidth={2} dot={{ r: 3 }} name={t("frequency")} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <h4 className="text-sm font-semibold mb-4">{t("cpmOverTime")}</h4>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => `${currencySymbol}${currencySymbol === "$" ? (v/125).toFixed(0) : v}`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => [fmt(v)]} contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
              <Line type="monotone" dataKey="cpm" stroke="#d97706" strokeWidth={2} dot={{ r: 3 }} name={t("cpm")} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
