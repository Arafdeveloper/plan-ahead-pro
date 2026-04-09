import { useState } from "react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AlertTriangle, TrendingUp, AlertCircle, Eye } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

type Signal = "scale" | "pause" | "watch";

interface InsightData {
  id: string;
  signal: string;
  campaignName: string;
  roas: number;
  cpa: number;
  spend: number;
  date: string;
}

const SIGNAL_CONFIG: Record<Signal, { label: string; className: string; icon: typeof AlertTriangle }> = {
  pause: { label: "PAUSE", className: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20", icon: AlertCircle },
  scale: { label: "SCALE", className: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20", icon: TrendingUp },
  watch: { label: "WATCH", className: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20", icon: Eye },
};

function getInsightDescription(insight: InsightData): string {
  if (insight.signal === "scale") {
    return `"${insight.campaignName}" is performing well with ${insight.roas}x ROAS. Consider increasing budget to maximize returns. Current spend: $${insight.spend.toLocaleString()}.`;
  }
  if (insight.signal === "pause") {
    return `"${insight.campaignName}" has a ROAS of ${insight.roas}x which is below breakeven. CPA is $${insight.cpa}. Consider pausing or restructuring this campaign.`;
  }
  return `"${insight.campaignName}" has moderate performance at ${insight.roas}x ROAS with $${insight.cpa} CPA. Monitor closely for improvement or decline.`;
}

function getInsightTitle(insight: InsightData): string {
  if (insight.signal === "scale") return `Scale opportunity: "${insight.campaignName}" at ${insight.roas}x ROAS`;
  if (insight.signal === "pause") return `Alert: "${insight.campaignName}" underperforming at ${insight.roas}x ROAS`;
  return `Watch: "${insight.campaignName}" at ${insight.roas}x ROAS`;
}

interface Props {
  insights?: InsightData[];
  loading?: boolean;
}

export function AiInsightsPanel({ insights = [], loading }: Props) {
  const [selectedInsight, setSelectedInsight] = useState<InsightData | null>(null);

  return (
    <>
      <div className="rounded-xl border border-border bg-card p-5">
        <h3 className="mb-4 text-sm font-semibold">AI Insights</h3>
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-[72px] rounded-lg" />
            ))}
          </div>
        ) : insights.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">No ad data yet. Connect your ad accounts or upload a CSV to see insights.</p>
        ) : (
          <div className="space-y-2">
            {insights.map((insight) => {
              const signal = (insight.signal as Signal) || "watch";
              const config = SIGNAL_CONFIG[signal];
              const IconComp = config.icon;
              return (
                <button
                  key={insight.id}
                  onClick={() => setSelectedInsight(insight)}
                  className="group flex w-full items-start gap-3 rounded-lg border border-transparent p-3 text-left transition-all duration-200 hover:border-border hover:bg-muted/50"
                >
                  <div className={cn("mt-0.5 flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] font-bold uppercase tracking-wider shrink-0", config.className)}>
                    <IconComp className="h-3 w-3" />
                    {config.label}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium leading-snug">{getInsightTitle(insight)}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">
                      Spend: ${insight.spend.toLocaleString()} · CPA: ${insight.cpa}
                    </p>
                    <p className="mt-1.5 text-[10px] text-muted-foreground">
                      Last active: {insight.date}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={!!selectedInsight} onOpenChange={() => setSelectedInsight(null)}>
        <DialogContent className="max-w-lg">
          {selectedInsight && (() => {
            const signal = (selectedInsight.signal as Signal) || "watch";
            const config = SIGNAL_CONFIG[signal];
            return (
              <>
                <DialogHeader>
                  <div className="mb-2">
                    <span className={cn("inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] font-bold uppercase tracking-wider", config.className)}>
                      {config.label}
                    </span>
                  </div>
                  <DialogTitle className="text-base">{getInsightTitle(selectedInsight)}</DialogTitle>
                  <DialogDescription className="text-xs">
                    Last active: {selectedInsight.date}
                  </DialogDescription>
                </DialogHeader>
                <div className="mt-2 text-sm leading-relaxed text-foreground/80">
                  {getInsightDescription(selectedInsight)}
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="rounded-lg bg-muted p-3 text-center">
                    <p className="text-xs text-muted-foreground">ROAS</p>
                    <p className="text-lg font-medium">{selectedInsight.roas}x</p>
                  </div>
                  <div className="rounded-lg bg-muted p-3 text-center">
                    <p className="text-xs text-muted-foreground">CPA</p>
                    <p className="text-lg font-medium">${selectedInsight.cpa}</p>
                  </div>
                  <div className="rounded-lg bg-muted p-3 text-center">
                    <p className="text-xs text-muted-foreground">Spend</p>
                    <p className="text-lg font-medium">${selectedInsight.spend.toLocaleString()}</p>
                  </div>
                </div>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>
    </>
  );
}
