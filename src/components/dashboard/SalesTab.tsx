import { ShoppingCart, CheckCircle, XCircle, DollarSign, Wallet, TrendingUp, Percent, Repeat } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Line, ComposedChart, PieChart, Pie, Cell, LineChart } from "recharts";
import { GoalMetricCard } from "./GoalMetricCard";
import { ProfitCalculator } from "./ProfitCalculator";
import { GoalsSection } from "./GoalsSection";
import type { TabMetrics, ChartDay } from "@/hooks/useGoalBasedDashboard";
import type { Goal } from "@/hooks/useDashboardGoals";

const fmt = (v: number) => "৳" + v.toLocaleString("en-IN", { maximumFractionDigits: 0 });
const fmtShort = (v: number) => v >= 1000 ? `৳${(v / 1000).toFixed(0)}K` : `৳${v}`;

interface Props {
  metrics: TabMetrics;
  chartData: ChartDay[];
  goals: Goal[];
  onAddGoal: (g: Omit<Goal, "id">) => void;
  onDeleteGoal: (id: string) => void;
}

export function SalesTab({ metrics, chartData, goals, onAddGoal, onDeleteGoal }: Props) {
  const ordersPie = [
    { name: "Confirmed", value: metrics.confirmedOrders, color: "#16a34a" },
    { name: "Cancelled", value: metrics.cancelledOrders, color: "#dc2626" },
    { name: "Pending", value: metrics.pendingOrders, color: "#d97706" },
  ].filter(d => d.value > 0);

  const currentValues: Record<string, number> = {
    revenue: metrics.totalRevenue,
    confirmed_orders: metrics.confirmedOrders,
    net_profit: metrics.netProfit,
    roas: metrics.avgRoas,
  };

  return (
    <div className="space-y-6">
      {/* Orders row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <GoalMetricCard label="Total Orders" value={metrics.totalOrders.toString()} icon={ShoppingCart} borderColor="#0891b2" />
        <GoalMetricCard label="Confirmed Orders" value={metrics.confirmedOrders.toString()} icon={CheckCircle} borderColor="#0891b2" />
        <GoalMetricCard label="Cancelled" value={metrics.cancelledOrders.toString()} icon={XCircle} borderColor="#0891b2" />
        <GoalMetricCard label="Revenue" value={fmt(metrics.orderRevenue)} icon={DollarSign} borderColor="#0891b2" />
      </div>

      {/* Profit row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <GoalMetricCard label="Ad Spend" value={fmt(metrics.totalSpend)} icon={Wallet} borderColor="#7c3aed" />
        <GoalMetricCard label="Net Profit" value={fmt(metrics.netProfit)} icon={TrendingUp} borderColor="#16a34a" />
        <GoalMetricCard label="Profit Margin" value={`${metrics.profitMargin.toFixed(1)}%`} icon={Percent} borderColor="#16a34a" />
        <GoalMetricCard label="ROAS" value={`${metrics.avgRoas.toFixed(2)}x`} icon={Repeat} borderColor="#7c3aed" />
      </div>

      {/* Profit Calculator */}
      <ProfitCalculator totalSpend={metrics.totalSpend} totalOrders={metrics.totalOrders} confirmedOrders={metrics.confirmedOrders} totalRevenue={metrics.totalRevenue} />

      {/* Goals */}
      <GoalsSection tab="sales" goals={goals} currentValues={currentValues} onAdd={onAddGoal} onDelete={onDeleteGoal} />

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Revenue vs Ad Spend */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h4 className="text-sm font-semibold mb-4">Revenue vs Ad Spend</h4>
          <ResponsiveContainer width="100%" height={280}>
            <ComposedChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={fmtShort} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => [fmt(v)]} contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
              <Bar dataKey="revenue" fill="#16a34a" radius={[4, 4, 0, 0]} name="Revenue" />
              <Bar dataKey="spend" fill="#7c3aed" radius={[4, 4, 0, 0]} name="Ad Spend" />
              <Line type="monotone" dataKey="profit" stroke="#0891b2" strokeWidth={2} dot={false} name="Net Profit" />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Orders Breakdown Donut */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h4 className="text-sm font-semibold mb-4">Orders Breakdown</h4>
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

        {/* Profit Margin Trend */}
        <div className="rounded-xl border border-border bg-card p-5 lg:col-span-2">
          <h4 className="text-sm font-semibold mb-4">Profit Margin Trend</h4>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => [`${v.toFixed(1)}%`]} contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
              <Line type="monotone" dataKey="profitMargin" stroke="#16a34a" strokeWidth={2} dot={{ r: 3 }} name="Margin %" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
