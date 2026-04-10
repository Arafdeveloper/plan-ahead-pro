import { Eye, BarChart3, Repeat, DollarSign, Users, Brain, AlertTriangle } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, ReferenceLine } from "recharts";
import { GoalMetricCard } from "./GoalMetricCard";
import { GoalsSection } from "./GoalsSection";
import type { TabMetrics, ChartDay } from "@/hooks/useGoalBasedDashboard";
import type { Goal } from "@/hooks/useDashboardGoals";

const fmtN = (v: number) => v.toLocaleString("en-IN");
const fmt = (v: number) => "৳" + v.toLocaleString("en-IN", { maximumFractionDigits: 0 });

interface Props {
  metrics: TabMetrics;
  chartData: ChartDay[];
  goals: Goal[];
  onAddGoal: (g: Omit<Goal, "id">) => void;
  onDeleteGoal: (id: string) => void;
}

export function AwarenessTab({ metrics, chartData, goals, onAddGoal, onDeleteGoal }: Props) {
  const currentValues: Record<string, number> = {
    reach: metrics.reach,
    frequency: metrics.frequency,
    cpm: metrics.cpm,
    impressions: metrics.impressions,
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <GoalMetricCard label="Reach" value={fmtN(metrics.reach)} icon={Eye} borderColor="#d97706" />
        <GoalMetricCard label="Impressions" value={fmtN(metrics.impressions)} icon={BarChart3} borderColor="#d97706" />
        <GoalMetricCard label="Frequency" value={metrics.frequency.toFixed(2)} icon={Repeat} borderColor="#d97706" />
        <GoalMetricCard label="CPM" value={fmt(metrics.cpm)} icon={DollarSign} borderColor="#d97706" />
        <GoalMetricCard label="Unique Reach" value={fmtN(metrics.uniqueReach)} icon={Users} borderColor="#d97706" />
        <GoalMetricCard label="Ad Recall Rate" value={`${metrics.adRecallRate.toFixed(1)}%`} icon={Brain} borderColor="#d97706" />
      </div>

      {/* Frequency Alert */}
      {metrics.frequency > 4 && (
        <div className="rounded-xl border border-yellow-300 bg-yellow-50 dark:bg-yellow-950/30 dark:border-yellow-800 p-5">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="w-5 h-5 text-yellow-600" />
            <h4 className="text-sm font-semibold text-yellow-800 dark:text-yellow-400">Ad Fatigue Risk</h4>
          </div>
          <p className="text-sm text-yellow-700 dark:text-yellow-300">
            Frequency is <strong>{metrics.frequency.toFixed(1)}</strong> — your audience is seeing your ad too often.
            Consider refreshing your creative or expanding your audience.
          </p>
        </div>
      )}

      <GoalsSection tab="awareness" goals={goals} currentValues={currentValues} onAdd={onAddGoal} onDelete={onDeleteGoal} />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5">
          <h4 className="text-sm font-semibold mb-4">Reach Trend</h4>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
              <Line type="monotone" dataKey="reach" stroke="#d97706" strokeWidth={2} dot={{ r: 3 }} name="Reach" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <h4 className="text-sm font-semibold mb-4">Impressions vs Reach</h4>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
              <Bar dataKey="impressions" fill="#d97706" radius={[4, 4, 0, 0]} name="Impressions" />
              <Bar dataKey="reach" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Reach" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <h4 className="text-sm font-semibold mb-4">Frequency Over Time</h4>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
              <ReferenceLine y={4} stroke="#dc2626" strokeDasharray="5 5" label={{ value: "Warning", fill: "#dc2626", fontSize: 11 }} />
              <Line type="monotone" dataKey="frequency" stroke="#d97706" strokeWidth={2} dot={{ r: 3 }} name="Frequency" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <h4 className="text-sm font-semibold mb-4">CPM Over Time</h4>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => `৳${v}`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => [fmt(v)]} contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
              <Line type="monotone" dataKey="cpm" stroke="#d97706" strokeWidth={2} dot={{ r: 3 }} name="CPM" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
