import { useState, useEffect } from "react";
import { useDateRange } from "@/contexts/DateRangeContext";
import { useGoalBasedDashboard } from "@/hooks/useGoalBasedDashboard";
import { useDashboardGoals } from "@/hooks/useDashboardGoals";
import { useLanguage } from "@/contexts/LanguageContext";
import { useMetaSync } from "@/hooks/useMetaSync";
import { AiSummaryCard } from "@/components/dashboard/AiSummaryCard";
import { SalesTab } from "@/components/dashboard/SalesTab";
import { LeadsTab } from "@/components/dashboard/LeadsTab";
import { EngagementTab } from "@/components/dashboard/EngagementTab";
import { AwarenessTab } from "@/components/dashboard/AwarenessTab";
import { TrafficTab } from "@/components/dashboard/TrafficTab";
import { RecentActivityFeed } from "@/components/dashboard/RecentActivityFeed";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { RefreshCw, Loader2 } from "lucide-react";
import type { TranslationKey } from "@/contexts/LanguageContext";

const TABS = [
  { key: "sales", labelKey: "sales" as TranslationKey },
  { key: "leads", labelKey: "leads" as TranslationKey },
  { key: "engagement", labelKey: "engagement" as TranslationKey },
  { key: "awareness", labelKey: "awareness" as TranslationKey },
  { key: "traffic", labelKey: "traffic" as TranslationKey },
] as const;

type TabKey = typeof TABS[number]["key"];

const Index = () => {
  const { from, to } = useDateRange();
  const { metrics, chartData, campaigns, loading, refetch } = useGoalBasedDashboard(from, to);
  const { goals, addGoal, deleteGoal } = useDashboardGoals();
  const [activeTab, setActiveTab] = useState<TabKey>("sales");
  const { t } = useLanguage();
  const { sync, syncing, connected, checkConnection } = useMetaSync(refetch);

  useEffect(() => { checkConnection(); }, [checkConnection]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("dashboard")}</h1>
          <p className="text-muted-foreground">Your ads intelligence at a glance.</p>
        </div>
        {connected && (
          <Button onClick={sync} disabled={syncing} variant="outline" size="sm">
            {syncing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
            {t("syncNow")}
          </Button>
        )}
      </div>

      <AiSummaryCard metrics={metrics} campaigns={campaigns} goals={goals} loading={loading} />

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
            {t(tab.labelKey)}
          </button>
        ))}
      </div>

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

      <RecentActivityFeed campaigns={campaigns} loading={loading} />
    </div>
  );
};

export default Index;
