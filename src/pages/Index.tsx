import { useState } from "react";
import { useDateRange } from "@/contexts/DateRangeContext";
import { useGoalBasedDashboard } from "@/hooks/useGoalBasedDashboard";
import { useDashboardGoals } from "@/hooks/useDashboardGoals";
import { AiSummaryCard } from "@/components/dashboard/AiSummaryCard";
import { SalesTab } from "@/components/dashboard/SalesTab";
import { LeadsTab } from "@/components/dashboard/LeadsTab";
import { EngagementTab } from "@/components/dashboard/EngagementTab";
import { AwarenessTab } from "@/components/dashboard/AwarenessTab";
import { TrafficTab } from "@/components/dashboard/TrafficTab";
import { RecentActivityFeed } from "@/components/dashboard/RecentActivityFeed";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "sales", label: "Sales" },
  { key: "leads", label: "Leads" },
  { key: "engagement", label: "Engagement" },
  { key: "awareness", label: "Awareness" },
  { key: "traffic", label: "Traffic" },
] as const;

type TabKey = typeof TABS[number]["key"];

const Index = () => {
  const { from, to } = useDateRange();
  const { metrics, chartData, campaigns, loading } = useGoalBasedDashboard(from, to);
  const { goals, addGoal, deleteGoal } = useDashboardGoals();
  const [activeTab, setActiveTab] = useState<TabKey>("sales");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Your ads intelligence at a glance.</p>
      </div>

      {/* AI Summary */}
      <AiSummaryCard metrics={metrics} campaigns={campaigns} goals={goals} loading={loading} />

      {/* Goal Tabs */}
      <div className="flex gap-1 border-b border-border overflow-x-auto">
        {TABS.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              "px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap border-b-2",
              activeTab === tab.key
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {loading ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[100px] rounded-xl" />)}
          </div>
          <Skeleton className="h-[300px] rounded-xl" />
        </div>
      ) : (
        <div className="animate-in fade-in-0 duration-200">
          {activeTab === "sales" && (
            <SalesTab metrics={metrics} chartData={chartData} goals={goals} onAddGoal={addGoal} onDeleteGoal={deleteGoal} />
          )}
          {activeTab === "leads" && (
            <LeadsTab metrics={metrics} chartData={chartData} campaigns={campaigns} goals={goals} onAddGoal={addGoal} onDeleteGoal={deleteGoal} />
          )}
          {activeTab === "engagement" && (
            <EngagementTab metrics={metrics} chartData={chartData} goals={goals} onAddGoal={addGoal} onDeleteGoal={deleteGoal} />
          )}
          {activeTab === "awareness" && (
            <AwarenessTab metrics={metrics} chartData={chartData} goals={goals} onAddGoal={addGoal} onDeleteGoal={deleteGoal} />
          )}
          {activeTab === "traffic" && (
            <TrafficTab metrics={metrics} chartData={chartData} goals={goals} onAddGoal={addGoal} onDeleteGoal={deleteGoal} />
          )}
        </div>
      )}

      {/* Recent Activity Feed */}
      <RecentActivityFeed campaigns={campaigns} loading={loading} />
    </div>
  );
};

export default Index;
