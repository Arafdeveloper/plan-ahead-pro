import { ShoppingCart, DollarSign, Wallet, TrendingUp, Percent, Repeat, Users, Target } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Line, ComposedChart, PieChart, Pie, Cell, LineChart } from "recharts";
import { ThemedMetricCard } from "./ThemedMetricCard";
import { GoalsSection } from "./GoalsSection";
import { ProfitBreakdown } from "./ProfitBreakdown";
import { useLanguage } from "@/contexts/LanguageContext";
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

  const fmt = formatCurrency;
  const fmtShort = (v: number) => {
    if (currencySymbol === "$") {
      const usd = v / 125;
      return usd >= 1000 ? `$${(usd / 1000).toFixed(0)}K` : `$${usd.toFixed(0)}`;
    }
    return v >= 1000 ? `৳${(v / 1000).toFixed(0)}K` : `৳${v}`;
  };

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

  return (
    <div className="space-y-6">
      {/* Row 1: Sale + Profit metrics */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <ThemedMetricCard label={t("totalSaleAmount")} value={fmt(metrics.totalRevenue)} icon={DollarSign} colorTheme="purple" iconLabel={currencySymbol} progressPercent={72} />
        <ThemedMetricCard label={t("netProfit")} value={fmt(metrics.netProfit)} icon={TrendingUp} colorTheme="green" iconLabel="P" progressPercent={58} />
        <ThemedMetricCard label={t("profitMargin")} value={`${metrics.profitMargin.toFixed(1)}%`} icon={Percent} colorTheme="amber" iconLabel="%" progressPercent={45} />
        <ThemedMetricCard label={t("roas")} value={`${metrics.avgRoas.toFixed(2)}x`} icon={Repeat} colorTheme="blue" iconLabel="R" progressPercent={84} />
      </div>

      {/* Row 2: Spend + Leads */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <ThemedMetricCard label={t("adSpend")} value={fmt(metrics.totalSpend)} icon={Wallet} colorTheme="cyan" iconLabel="A" progressPercent={61} />
        <ThemedMetricCard label={t("costPerOrder")} value={fmt(metrics.confirmedOrders > 0 ? metrics.totalSpend / metrics.confirmedOrders : 0)} icon={ShoppingCart} colorTheme="pink" iconLabel="C" subtitle={`↑ Target ${fmt(500)}`} progressPercent={33} />
        <ThemedMetricCard label={t("whatsappLeads")} value={metrics.whatsappLeads.toString()} icon={Users} colorTheme="teal" iconLabel="L" progressPercent={78} />
        <ThemedMetricCard label={t("costPerLead")} value={fmt(metrics.costPerLead)} icon={Target} colorTheme="red" iconLabel="CPL" subtitle={`↑ Target ${fmt(100)}`} progressPercent={28} />
      </div>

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
