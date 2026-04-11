import { MessageCircle, ShoppingCart, TrendingUp, Zap, Target } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/contexts/LanguageContext";
import type { CampaignInsight } from "@/hooks/useGoalBasedDashboard";

interface Props {
  campaigns: CampaignInsight[];
  loading: boolean;
}

export function RecentActivityFeed({ campaigns, loading }: Props) {
  const { t } = useLanguage();

  if (loading) return <Skeleton className="h-[200px] rounded-xl" />;

  const topCampaigns = campaigns.slice(0, 5);
  const signals = campaigns.filter(c => c.signal === "pause" || c.signal === "scale").slice(0, 5);

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <h3 className="text-sm font-semibold mb-4">{t("recentActivity")}</h3>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-primary" />
            <span className="text-xs font-semibold text-muted-foreground">{t("topCampaigns")}</span>
          </div>
          <div className="space-y-2">
            {topCampaigns.length === 0 ? (
              <p className="text-xs text-muted-foreground">No campaigns yet</p>
            ) : topCampaigns.map((c, i) => (
              <div key={i} className="flex items-center justify-between text-xs">
                <span className="truncate max-w-[140px]">{c.name}</span>
                <span className="font-medium">{c.roas}x {t("roas")}</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center gap-2 mb-3">
            <Zap className="w-4 h-4 text-amber-500" />
            <span className="text-xs font-semibold text-muted-foreground">{t("aiSignals")}</span>
          </div>
          <div className="space-y-2">
            {signals.length === 0 ? (
              <p className="text-xs text-muted-foreground">No signals</p>
            ) : signals.map((c, i) => (
              <div key={i} className="flex items-center gap-2 text-xs">
                <span className={`w-2 h-2 rounded-full ${c.signal === "pause" ? "bg-red-500" : "bg-green-500"}`} />
                <span className="truncate max-w-[100px]">{c.name}</span>
                <span className="text-muted-foreground capitalize">{c.signal}</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center gap-2 mb-3">
            <Target className="w-4 h-4 text-cyan-600" />
            <span className="text-xs font-semibold text-muted-foreground">{t("quickStats")}</span>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t("activeCampaigns")}</span>
              <span className="font-medium">{campaigns.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t("scaling")}</span>
              <span className="font-medium text-green-600">{campaigns.filter(c => c.signal === "scale").length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t("needAttention")}</span>
              <span className="font-medium text-red-500">{campaigns.filter(c => c.signal === "pause").length}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
