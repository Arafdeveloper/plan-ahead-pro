import { DashboardMetricCard } from "@/components/dashboard/DashboardMetricCard";
import { DashboardChart } from "@/components/dashboard/DashboardChart";
import { AiInsightsPanel } from "@/components/dashboard/AiInsightsPanel";
import { useDashboardData } from "@/hooks/useDashboardData";
import { useDateRange } from "@/contexts/DateRangeContext";
import { Repeat, DollarSign, TrendingUp, Target, MousePointerClick, ShoppingCart } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const Index = () => {
  const { from, to } = useDateRange();
  const { metrics, chartData, insights, loading } = useDashboardData(from, to);

  const METRICS = [
    { label: "ROAS", value: metrics.avgRoas, format: "multiplier" as const, icon: Repeat, accentColor: "#7c3aed" },
    { label: "Ad Spend", value: metrics.totalSpend, format: "currency" as const, icon: DollarSign, accentColor: "#0891b2" },
    { label: "Net Profit", value: metrics.netProfit, format: "currency" as const, icon: TrendingUp, accentColor: "#16a34a" },
    { label: "CPA", value: metrics.avgCpa, format: "currency" as const, icon: Target, accentColor: "#dc2626" },
    { label: "CTR", value: metrics.avgCtr, format: "percent" as const, icon: MousePointerClick, accentColor: "#d97706" },
    { label: "Conversions", value: metrics.totalConversions, format: "number" as const, icon: ShoppingCart, accentColor: "#0e7490" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Your ads intelligence at a glance.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-[120px] rounded-xl" />
            ))
          : METRICS.map((m, i) => (
              <DashboardMetricCard key={m.label} {...m} trend={0} delay={i * 60} />
            ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <DashboardChart data={chartData} loading={loading} />
        </div>
        <div className="lg:col-span-2">
          <AiInsightsPanel insights={insights} loading={loading} />
        </div>
      </div>
    </div>
  );
};

export default Index;
