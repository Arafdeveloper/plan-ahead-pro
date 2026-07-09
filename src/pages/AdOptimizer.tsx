import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BarChart3, Shield, Wallet, Lightbulb, FileDown, RefreshCw, Loader2, Gauge, Eye } from "lucide-react";
import { useCROData } from "@/hooks/useCROData";
import { useAdOptimizerStore } from "@/hooks/useAdOptimizerStore";
import { useMetaSync } from "@/hooks/useMetaSync";
import { KeyMetricsTab } from "@/components/ad-optimizer/KeyMetricsTab";
import { SignalAuditTab } from "@/components/ad-optimizer/SignalAuditTab";
import { BudgetRulesTab } from "@/components/ad-optimizer/BudgetRulesTab";
import { HiddenTricksTab } from "@/components/ad-optimizer/HiddenTricksTab";
import { LandingPageTab } from "@/components/ad-optimizer/LandingPageTab";
import { ClarityTab } from "@/components/ad-optimizer/ClarityTab";
import { toast } from "sonner";

type Tab = "metrics" | "signal" | "budget" | "tricks" | "landing" | "clarity";

const TABS: { id: Tab; label: string; icon: any; dotColor?: string }[] = [
  { id: "metrics", label: "Key Metrics", icon: BarChart3, dotColor: "bg-[hsl(38,80%,48%)]" },
  { id: "signal", label: "Signal Audit", icon: Shield, dotColor: "bg-[hsl(0,60%,45%)]" },
  { id: "budget", label: "Budget Rules", icon: Wallet },
  { id: "tricks", label: "Recommendations", icon: Lightbulb },
  { id: "landing", label: "Landing Page", icon: Gauge },
  { id: "clarity", label: "Clarity", icon: Eye },
];

export default function AdOptimizer() {
  const [activeTab, setActiveTab] = useState<Tab>("metrics");
  const croData = useCROData();
  const store = useAdOptimizerStore();
  const { sync, syncing, connected, checkConnection } = useMetaSync(croData.refetch);

  useEffect(() => { checkConnection(); }, [checkConnection]);

  const handleExportPDF = () => {
    window.print();
    toast.success("Print dialog opened — save as PDF");
  };

  // Use real spend as current budget if available
  const currentBudget = croData.hasData ? Math.round(croData.metrics.totalSpend) : store.currentBudget;

  return (
    <div className="flex gap-6 min-h-[calc(100vh-120px)]">
      {/* Internal Sidebar */}
      <div className="hidden md:flex flex-col w-48 flex-shrink-0">
        <div className="flex items-center gap-2 mb-6">
          <div className="h-6 w-6 rounded-md bg-primary" />
          <span className="font-semibold text-sm">CRO</span>
        </div>
        <nav className="space-y-1 flex-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors",
                activeTab === tab.id
                  ? "bg-card text-foreground font-medium shadow-sm"
                  : "text-muted-foreground hover:bg-card/50 hover:text-foreground"
              )}
            >
              <tab.icon className="h-4 w-4 flex-shrink-0" />
              <span className="flex-1 text-left">{tab.label}</span>
              {tab.dotColor && <span className={`h-1.5 w-1.5 rounded-full ${tab.dotColor}`} />}
            </button>
          ))}
        </nav>

        {/* Signal Health Footer */}
        <div className="border-t pt-3 mt-auto">
          <p className="text-[11px] text-muted-foreground">Signal health</p>
          <p className="text-lg font-semibold mt-0.5">
            {store.signalHealthScore}<span className="text-sm font-normal text-muted-foreground">/100</span>
          </p>
          <div className="h-1 bg-muted rounded-full mt-1.5 overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${store.signalHealthScore}%`,
                backgroundColor: store.signalHealthScore >= 80 ? "hsl(152 60% 40%)" : store.signalHealthScore >= 50 ? "hsl(38 92% 50%)" : "hsl(0 72% 51%)",
              }}
            />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 min-w-0">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <h1 className="text-xl font-semibold">
            {TABS.find(t => t.id === activeTab)?.label}
          </h1>
          <div className="flex items-center gap-2">
            {connected && (
              <Button onClick={sync} disabled={syncing} variant="outline" size="sm">
                {syncing ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="mr-1.5 h-3.5 w-3.5" />}
                Sync Now
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={handleExportPDF}>
              <FileDown className="mr-1.5 h-3.5 w-3.5" />
              Export PDF
            </Button>
          </div>
        </div>

        {/* Mobile Tabs */}
        <div className="flex md:hidden gap-1 mb-4 overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition-colors",
                activeTab === tab.id
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-muted-foreground border-border"
              )}
            >
              <tab.icon className="h-3 w-3" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === "metrics" && (
          <KeyMetricsTab
            metrics={croData.metrics}
            campaignData={croData.campaignData}
            dayData={croData.dayData}
            loading={croData.loading}
            hasData={croData.hasData}
          />
        )}
        {activeTab === "signal" && (
          <SignalAuditTab
            signals={store.signals}
            updateSignal={store.updateSignal}
            healthScore={store.signalHealthScore}
            autoSignals={croData.autoSignals}
            hasData={croData.hasData}
          />
        )}
        {activeTab === "budget" && (
          <BudgetRulesTab
            currentBudget={currentBudget}
            setCurrentBudget={store.setCurrentBudget}
            heatmap={store.heatmap}
            toggleHeatmapCell={store.toggleHeatmapCell}
          />
        )}
        {activeTab === "tricks" && (
          <HiddenTricksTab
            recommendations={croData.recommendations}
            loading={croData.loading}
            hasData={croData.hasData}
          />
        )}
        {activeTab === "landing" && <LandingPageTab />}
        {activeTab === "clarity" && <ClarityTab />}
      </div>
    </div>
  );
}
