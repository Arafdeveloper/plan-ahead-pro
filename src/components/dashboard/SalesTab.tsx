import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Line, ComposedChart, PieChart, Pie, Cell, LineChart } from "recharts";
import { Settings2 } from "lucide-react";
import { useState } from "react";
import { ThemedMetricCard } from "./ThemedMetricCard";
import { GoalsSection } from "./GoalsSection";
import { ProfitBreakdown } from "./ProfitBreakdown";
import { SalesMetricsEditor } from "./SalesMetricsEditor";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSalesMetricPrefs } from "@/hooks/useSalesMetricPrefs";
import { SALES_METRICS } from "@/lib/sales-metrics";
import type { TabMetrics, ChartDay } from "@/hooks/useGoalBasedDashboard";
import type { Goal } from "@/hooks/useDashboardGoals";

interface Props {
  metrics: TabMetrics;
  chartData: ChartDay[];
  goals: Goal[];
  onAddGoal: (g: Omit<Goal, "id">) => void;
  onDeleteGoal: (id: string) => void;
}

export function SalesTab({ metrics, chartData, goals, onAddGoal, onDeleteGoal }: Props) {
  const { t, formatCurrency, currencySymbol } = useLanguage();
  const { selectedKeys, setSelectedKeys } = useSalesMetricPrefs();
  const [editorOpen, setEditorOpen] = useState(false);

  const fmt = formatCurrency;
  const fmtShort = (v: number) => (v >= 1000 ? `$${(v / 1000).toFixed(0)}K` : `$${v.toFixed(0)}`);
  const fmtCompact = (v: number) => {
    if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
    if (v >= 1_000) return `${(v / 1_000).toFixed(1)}K`;
    return v.toFixed(0);
  };

  const helpers = { t, fmt, fmtCompact, currencySymbol };

  const ordersPie = [
    { name: t("confirmed"), value: metrics.confirmedOrders, color: "#16a34a" },
    { name: t("cancelled"), value: metrics.cancelledOrders, color: "#dc2626" },
    { name: t("pending"), value: metrics.pendingOrders, color: "#d97706" },
  ].filter(d => d.value > 0);

  const currentValues: Record<string, number> = {
    revenue: metrics.totalRevenue,
    confirmed_orders: metrics.confirmedOrders,
    net_profit: metrics.netProfit,
    roas: metrics.avgRoas,
  };

  const selectedMetrics = SALES_METRICS.filter(m => selectedKeys.includes(m.key));

  return (
    <div className="space-y-6">
      {/* Metrics header */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-muted-foreground">Metrics</h3>
        <Button variant="outline" size="sm" onClick={() => setEditorOpen(true)} className="gap-2">
          <Settings2 className="h-4 w-4" />
          Edit
        </Button>
      </div>

      {/* Dynamic metric grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {selectedMetrics.map(def => {
          const { value, subtitle, progressPercent } = def.compute(metrics, helpers);
          return (
            <ThemedMetricCard
              key={def.key}
              label={def.labelOverride ?? t(def.labelKey as any)}
              value={value}
              icon={def.icon}
              colorTheme={def.theme}
              iconLabel={def.iconLabel(helpers)}
              subtitle={subtitle}
              progressPercent={progressPercent}
            />
          );
        })}
      </div>

      <SalesMetricsEditor
        open={editorOpen}
        onOpenChange={setEditorOpen}
        selectedKeys={selectedKeys}
        onSave={setSelectedKeys}
      />

      {/* Profit Breakdown */}
      <ProfitBreakdown />

      {/* Goals */}
      <GoalsSection tab="sales" goals={goals} currentValues={currentValues} onAdd={onAddGoal} onDelete={onDeleteGoal} />

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5">
          <h4 className="text-sm font-semibold mb-4">{t("revenueVsAdSpend")}</h4>
          <ResponsiveContainer width="100%" height={280}>
            <ComposedChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={fmtShort} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => [fmt(v)]} contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
              <Bar dataKey="revenue" fill="#16a34a" radius={[4, 4, 0, 0]} name={t("revenue")} />
              <Bar dataKey="spend" fill="#7c3aed" radius={[4, 4, 0, 0]} name={t("adSpend")} />
              <Line type="monotone" dataKey="profit" stroke="#0891b2" strokeWidth={2} dot={false} name={t("netProfit")} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <h4 className="text-sm font-semibold mb-4">{t("ordersBreakdown")}</h4>
          {ordersPie.length === 0 ? (
            <div className="flex items-center justify-center h-[280px] text-sm text-muted-foreground">No orders data</div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={ordersPie} cx="50%" cy="50%" innerRadius={60} outerRadius={100} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {ordersPie.map((d, i) => <Cell key={i} fill={d.color} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="rounded-xl border border-border bg-card p-5 lg:col-span-2">
          <h4 className="text-sm font-semibold mb-4">{t("profitMarginTrend")}</h4>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => [`${v.toFixed(1)}%`]} contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
              <Line type="monotone" dataKey="profitMargin" stroke="#16a34a" strokeWidth={2} dot={{ r: 3 }} name={t("profitMargin")} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
