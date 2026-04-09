import { useState } from "react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AlertTriangle, TrendingUp, AlertCircle } from "lucide-react";

type BadgeType = "critical" | "scale" | "warning";

interface Insight {
  id: string;
  badge: BadgeType;
  title: string;
  description: string;
  source: string;
  time: string;
  detail: string;
}

const BADGE_CONFIG: Record<BadgeType, { label: string; className: string; icon: typeof AlertTriangle }> = {
  critical: { label: "CRITICAL", className: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20", icon: AlertCircle },
  scale: { label: "SCALE", className: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20", icon: TrendingUp },
  warning: { label: "WARNING", className: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20", icon: AlertTriangle },
};

const MOCK_INSIGHTS: Insight[] = [
  {
    id: "1",
    badge: "critical",
    title: "CPA spiked 42% on Campaign \"Summer Sale\"",
    description: "Cost per acquisition increased from $18.50 to $26.27 in the last 24 hours.",
    source: "Facebook Ads",
    time: "2h ago",
    detail: "Your CPA on the \"Summer Sale\" campaign has spiked significantly due to audience fatigue. The frequency has reached 4.2, indicating ad creative burnout. Recommended actions: 1) Refresh ad creatives with new visuals, 2) Expand lookalike audience to 3-5%, 3) Consider pausing underperforming ad sets with CPA > $30.",
  },
  {
    id: "2",
    badge: "scale",
    title: "Campaign \"Retarget VIP\" hitting 5.2x ROAS — scale opportunity",
    description: "This campaign consistently delivers above-target returns with low CPA.",
    source: "Google Ads",
    time: "4h ago",
    detail: "The \"Retarget VIP\" campaign has maintained a ROAS above 4.5x for 7 consecutive days with a stable CPA of $12.30. Current daily budget is $150. Scaling to $300/day is recommended with gradual 20% daily increases. The audience pool still has 85% headroom before saturation.",
  },
  {
    id: "3",
    badge: "warning",
    title: "Landing page bounce rate increased to 68%",
    description: "Mobile bounce rate on /promo-summer is above acceptable thresholds.",
    source: "CRO Analytics",
    time: "6h ago",
    detail: "The /promo-summer landing page bounce rate has increased from 52% to 68% on mobile devices. Key issues identified: 1) Page load time increased to 4.2s (target: < 2.5s), 2) CTA button is below the fold on most mobile viewports, 3) Hero image is not optimized for mobile. Consider running an A/B test with a simplified mobile layout.",
  },
];

export function AiInsightsPanel() {
  const [selectedInsight, setSelectedInsight] = useState<Insight | null>(null);

  return (
    <>
      <div className="rounded-xl border border-border bg-card p-5">
        <h3 className="mb-4 text-sm font-semibold">AI Insights</h3>
        <div className="space-y-2">
          {MOCK_INSIGHTS.map((insight) => {
            const config = BADGE_CONFIG[insight.badge];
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
                  <p className="text-sm font-medium leading-snug">{insight.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">{insight.description}</p>
                  <p className="mt-1.5 text-[10px] text-muted-foreground">
                    {insight.source} · {insight.time}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <Dialog open={!!selectedInsight} onOpenChange={() => setSelectedInsight(null)}>
        <DialogContent className="max-w-lg">
          {selectedInsight && (
            <>
              <DialogHeader>
                <div className="mb-2">
                  <span className={cn("inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] font-bold uppercase tracking-wider", BADGE_CONFIG[selectedInsight.badge].className)}>
                    {BADGE_CONFIG[selectedInsight.badge].label}
                  </span>
                </div>
                <DialogTitle className="text-base">{selectedInsight.title}</DialogTitle>
                <DialogDescription className="text-xs">
                  {selectedInsight.source} · {selectedInsight.time}
                </DialogDescription>
              </DialogHeader>
              <div className="mt-2 text-sm leading-relaxed text-foreground/80">
                {selectedInsight.detail}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
