import { DashboardMetricCard } from "@/components/dashboard/DashboardMetricCard";
import { DashboardChart } from "@/components/dashboard/DashboardChart";
import { AiInsightsPanel } from "@/components/dashboard/AiInsightsPanel";
import { Repeat, DollarSign, TrendingUp, Target, MousePointerClick, ShoppingCart } from "lucide-react";

const METRICS = [
  { label: "ROAS", value: 3.82, format: "multiplier" as const, trend: 12.4, icon: Repeat, accentColor: "#7c3aed" },
  { label: "Ad Spend", value: 8420, format: "currency" as const, trend: -3.2, icon: DollarSign, accentColor: "#0891b2" },
  { label: "Net Profit", value: 14650, format: "currency" as const, trend: 8.7, icon: TrendingUp, accentColor: "#16a34a" },
  { label: "CPA", value: 22.4, format: "currency" as const, trend: -5.1, icon: Target, accentColor: "#dc2626" },
  { label: "CTR", value: 3.28, format: "percent" as const, trend: 2.3, icon: MousePointerClick, accentColor: "#d97706" },
  { label: "Conversions", value: 376, format: "number" as const, trend: 15.8, icon: ShoppingCart, accentColor: "#0e7490" },
];

const Index = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Your ads intelligence at a glance.</p>
      </div>

      {/* Metric cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {METRICS.map((m, i) => (
          <DashboardMetricCard key={m.label} {...m} delay={i * 60} />
        ))}
      </div>

      {/* Chart + AI Insights */}
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <DashboardChart />
        </div>
        <div className="lg:col-span-2">
          <AiInsightsPanel />
        </div>
      </div>
    </div>
  );
};

export default Index;
