import { Bot, TrendingUp, TrendingDown, Users, Target } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/contexts/LanguageContext";
import type { TabMetrics, CampaignInsight } from "@/hooks/useGoalBasedDashboard";
import type { Goal } from "@/hooks/useDashboardGoals";

interface Props {
  metrics: TabMetrics;
  campaigns: CampaignInsight[];
  goals: Goal[];
  loading: boolean;
}

export function AiSummaryCard({ metrics, campaigns, goals, loading }: Props) {
  const { t } = useLanguage();

  if (loading) return <Skeleton className="h-[160px] w-full rounded-xl" />;

  const best = campaigns.length > 0 ? campaigns.reduce((a, b) => a.roas > b.roas ? a : b) : null;
  const worst = campaigns.length > 0 ? campaigns.reduce((a, b) => a.roas < b.roas ? a : b) : null;

  const roasText = metrics.avgRoas >= 3 ? "excellent" : metrics.avgRoas >= 1.5 ? "decent" : "needs attention";

  const salesGoal = goals.find(g => g.tab === "sales" && g.metric_key === "revenue");
  const goalProgress = salesGoal ? Math.min(100, (metrics.totalRevenue / salesGoal.target_value) * 100) : null;

  const topAction = worst && worst.roas < 1
    ? `Pause "${worst.name.slice(0, 30)}" — ROAS is only ${worst.roas}x`
    : best && best.roas >= 3
    ? `Scale "${best.name.slice(0, 30)}" — ROAS is ${best.roas}x`
    : "Monitor all campaigns and check metrics";

  return (
    <div className="rounded-xl border border-border bg-gradient-to-r from-primary/5 to-primary/10 p-5">
      <div className="flex items-center gap-2 mb-3">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary/10">
          <Bot className="w-4 h-4 text-primary" />
        </div>
        <h3 className="text-sm font-semibold">{t("aiSummary")}</h3>
      </div>
      <div className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-start gap-2">
          <TrendingUp className="w-4 h-4 mt-0.5 text-primary shrink-0" />
          <span>
            {t("roas")} <strong className="text-foreground">{metrics.avgRoas.toFixed(1)}x</strong> — {roasText}!
            {best && <> Best: <strong className="text-foreground">{best.name.slice(0, 20)}</strong> ({best.roas}x)</>}
          </span>
        </div>
        <div className="flex items-start gap-2">
          {worst && worst.roas < 1.5 ? (
            <TrendingDown className="w-4 h-4 mt-0.5 text-destructive shrink-0" />
          ) : (
            <TrendingUp className="w-4 h-4 mt-0.5 text-green-600 shrink-0" />
          )}
          <span>
            {worst && worst.roas < 1.5
              ? <><strong className="text-foreground">{worst.name.slice(0, 20)}</strong> has high CPA (৳{worst.cpa.toLocaleString()})</>
              : "All campaigns performing well"}
          </span>
        </div>
        <div className="flex items-start gap-2">
          <Users className="w-4 h-4 mt-0.5 text-cyan-600 shrink-0" />
          <span>
            <strong className="text-foreground">{metrics.totalLeads}</strong> {t("totalLeads").toLowerCase()}.
            {metrics.whatsappLeads > 0 && <> {metrics.whatsappLeads} WhatsApp.</>}
          </span>
        </div>
        <div className="flex items-start gap-2">
          <Target className="w-4 h-4 mt-0.5 text-primary shrink-0" />
          <span>
            {goalProgress !== null ? (
              <><strong className="text-foreground">{goalProgress.toFixed(0)}%</strong> toward target.</>
            ) : (
              "Set goals to track progress."
            )}
          </span>
        </div>
      </div>
      <div className="mt-3 pt-3 border-t border-border/50 text-sm">
        <span className="text-muted-foreground">{t("topAction")}: </span>
        <span className="font-medium text-foreground">{topAction}</span>
      </div>
    </div>
  );
}
