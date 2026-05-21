import { ShoppingCart, DollarSign, Wallet, TrendingUp, Percent, Repeat, Eye, MousePointerClick, Activity, Gauge, Target as TargetIcon, Package } from "lucide-react";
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
    return v >= 1000 ? `$${(v / 1000).toFixed(0)}K` : `$${v.toFixed(0)}`;
  };
  const fmtCompact = (v: number) => {
    if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
    if (v >= 1_000) return `${(v / 1_000).toFixed(1)}K`;
    return v.toFixed(0);
  };

  const totalSales = metrics.totalConversions;
  const avgCtr = metrics.totalImpressions > 0 ? (metrics.totalClicks / metrics.totalImpressions) * 100 : 0;
  const avgCpc = metrics.totalClicks > 0 ? metrics.totalSpend / metrics.totalClicks : 0;
  const totalResults = metrics.ordersCreated + metrics.websitePurchases;
  const costPerResult = totalResults > 0 ? metrics.totalSpend / totalResults : 0;
  const cpmLabel = metrics.cpm > 0 && metrics.cpm < 200 ? t("veryEfficient") : metrics.cpm < 500 ? t("averageLabel") : t("highLabel");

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
      {/* Row 1: Spend, Reach, ROAS, CTR, CPC */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <ThemedMetricCard label={t("totalSpend")} value={fmt(metrics.totalSpend)} icon={Wallet} colorTheme="cyan" iconLabel={currencySymbol} subtitle={`${metrics.campaignCount} ${t("campaignsLabel")}`} progressPercent={70} />
        <ThemedMetricCard label={t("totalReach")} value={fmtCompact(metrics.reach)} icon={Eye} colorTheme="blue" iconLabel="R" subtitle={`${fmtCompact(metrics.totalImpressions)} ${t("impressionsLabel")}`} progressPercent={65} />
        <ThemedMetricCard label={t("avgRoas")} value={`${metrics.avgRoas.toFixed(2)}x`} icon={Repeat} colorTheme="green" iconLabel="R" subtitle={t("targetRoas")} progressPercent={Math.min(metrics.avgRoas * 20, 100)} />
        <ThemedMetricCard label={t("avgCtr")} value={`${avgCtr.toFixed(2)}%`} icon={MousePointerClick} colorTheme="green" iconLabel="%" subtitle={t("benchmarkCtr")} progressPercent={Math.min(avgCtr * 15, 100)} />
        <ThemedMetricCard label={t("avgCpc")} value={fmt(avgCpc)} icon={DollarSign} colorTheme="purple" iconLabel={currencySymbol} subtitle={t("benchmarkCpc")} progressPercent={60} />
      </div>

      {/* Row 2: Frequency, CPM, Cost/Result, Total Sale, Orders Created */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <ThemedMetricCard label={t("avgFrequency")} value={metrics.frequency.toFixed(2)} icon={Activity} colorTheme={metrics.frequency >= 3 ? "amber" : "teal"} iconLabel="F" subtitle={t("dangerZoneFreq")} progressPercent={Math.min(metrics.frequency * 25, 100)} />
        <ThemedMetricCard label={t("avgCpm")} value={fmt(metrics.cpm)} icon={Gauge} colorTheme="green" iconLabel={currencySymbol} subtitle={cpmLabel} progressPercent={50} />
        <ThemedMetricCard label={t("costPerResult")} value={fmt(costPerResult)} icon={TargetIcon} colorTheme="pink" iconLabel="C" subtitle={`${fmtCompact(totalResults)} ${t("resultsLabel")}`} progressPercent={55} />
        <ThemedMetricCard label={t("totalSaleAmount")} value={fmt(metrics.totalRevenue)} icon={DollarSign} colorTheme="purple" iconLabel={currencySymbol} subtitle={`${totalSales} ${t("totalSales").toLowerCase()}`} progressPercent={72} />
        <ThemedMetricCard label={t("ordersCreated")} value={fmtCompact(metrics.ordersCreated)} icon={Package} colorTheme="blue" iconLabel="O" subtitle={`${metrics.ordersCreated} ${t("purchasesLabel")}`} progressPercent={68} />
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
