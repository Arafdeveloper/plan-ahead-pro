import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Info, Loader2 } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, BarChart, Bar, Legend } from "recharts";
import type { CROMetrics, CROCampaignData, CRODayData } from "@/hooks/useCROData";

interface Props {
  metrics: CROMetrics;
  campaignData: CROCampaignData[];
  dayData: CRODayData[];
  loading: boolean;
  hasData: boolean;
}

const METRIC_CONFIG = [
  { key: "cpm" as const, label: "CPM", prefix: "$", suffix: "", tooltip: "Cost Per Mille — cost per 1,000 impressions", good: (v: number) => v > 0 && v <= 200, badLabel: "Saturated", goodLabel: "Good", color: "hsl(264 67% 65%)" },
  { key: "hookRate" as const, label: "Hook Rate", prefix: "", suffix: "%", tooltip: "% viewers who watched more than 3 seconds", good: (v: number) => v >= 30, badLabel: "Low", goodLabel: "Good", color: "hsl(152 60% 40%)" },
  { key: "holdRate" as const, label: "Hold Rate", prefix: "", suffix: "%", tooltip: "% viewers who watched till ThruPlay", good: (v: number) => v >= 25, badLabel: "Low", goodLabel: "Good", color: "hsl(210 80% 56%)" },
  { key: "ctrLink" as const, label: "CTR (Link)", prefix: "", suffix: "%", tooltip: "Link click-through rate", good: (v: number) => v >= 1.5, badLabel: "Low", goodLabel: "Good", color: "hsl(38 92% 50%)" },
  { key: "lpvr" as const, label: "LPV Rate", prefix: "", suffix: "%", tooltip: "Landing Page View Rate — (LPV / Link Clicks) × 100", good: (v: number) => v >= 70, badLabel: v => v < 50 ? "Slow Page" : "Fair", goodLabel: "Good", color: "hsl(190 70% 45%)" },
  { key: "frequency" as const, label: "Frequency", prefix: "", suffix: "", tooltip: "Average times each person saw your ad", good: (v: number) => v > 0 && v <= 2.5, badLabel: "Warning", goodLabel: "OK", color: "hsl(340 65% 55%)" },
  { key: "roas" as const, label: "ROAS", prefix: "", suffix: "×", tooltip: "Return on Ad Spend", good: (v: number) => v >= 2.5, badLabel: "Below min", goodLabel: "Good", color: "hsl(280 60% 55%)" },
];

function formatValue(key: string, val: number): string {
  if (val === 0) return "—";
  if (key === "cpm") return Math.round(val).toString();
  if (key === "frequency") return val.toFixed(1);
  if (key === "roas") return val.toFixed(2);
  return val.toFixed(1);
}

function getBadLabel(cfg: any, val: number): string {
  if (typeof cfg.badLabel === "function") return cfg.badLabel(val);
  return cfg.badLabel;
}

function getInsight(m: CROMetrics): string {
  if (!m.totalSpend) return "ডেটা পাওয়া যায়নি — date range চেক করুন অথবা Meta Sync চালান।";
  if (m.cpm > 200 && m.ctrLink < 1.5) return `Insight: CPM $${Math.round(m.cpm)} is high but CTR ${m.ctrLink.toFixed(2)}% is low — creative issue, not audience. Test new hooks.`;
  if (m.lpvr > 0 && m.lpvr < 50) return `Insight: LPV Rate ${m.lpvr.toFixed(1)}% — ৫০% এর নিচে। Page speed slow, users dropping off before landing page loads.`;
  if (m.holdRate > 0 && m.holdRate < 25) return `Insight: Hold Rate ${m.holdRate.toFixed(1)}% — ২৫% এর নিচে। ভিডিও body তে viewer হারাচ্ছেন। ৫ সেকেন্ডের মধ্যে offer দেখান।`;
  if (m.frequency > 2.5) return `Insight: Frequency ${m.frequency.toFixed(1)} — audience বারবার ad দেখছে। Creative refresh বা audience expand করুন।`;
  if (m.roas > 0 && m.roas < 2.5) return `Insight: ROAS ${m.roas.toFixed(2)}× — ২.৫× এর নিচে। Low performing ad set pause করে budget reallocate করুন।`;
  return "Insight: মেট্রিক্স healthy! Best performing ad set গুলোতে scale করার কথা ভাবুন।";
}

export function KeyMetricsTab({ metrics, campaignData, dayData, loading, hasData }: Props) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="ml-2 text-sm text-muted-foreground">Loading metrics...</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Metric Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {METRIC_CONFIG.map((cfg) => {
          const val = metrics[cfg.key];
          const isGood = val > 0 && cfg.good(val);
          const noData = val === 0;
          return (
            <Card key={cfg.key} className="border-0 shadow-sm" style={{ borderLeft: `3px solid ${cfg.color}` }}>
              <CardContent className="p-4">
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="text-xs text-muted-foreground">{cfg.label}</span>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="h-3 w-3 text-muted-foreground/50 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent side="top" className="max-w-[200px] text-xs">{cfg.tooltip}</TooltipContent>
                  </Tooltip>
                </div>
                <div className="text-2xl font-semibold">
                  {cfg.prefix}{formatValue(cfg.key, val)}{val > 0 ? cfg.suffix : ""}
                </div>
                {!noData && (
                  <Badge
                    variant="outline"
                    className={`mt-1.5 text-[10px] font-medium border-0 ${
                      isGood
                        ? "bg-[hsl(152_60%_92%)] text-[hsl(152_60%_25%)]"
                        : cfg.key === "frequency"
                        ? "bg-[hsl(38_90%_90%)] text-[hsl(38_60%_30%)]"
                        : "bg-[hsl(0_70%_93%)] text-[hsl(0_60%_35%)]"
                    }`}
                  >
                    {isGood ? cfg.goodLabel : getBadLabel(cfg, val)}
                  </Badge>
                )}
                {noData && (
                  <span className="text-[10px] text-muted-foreground mt-1.5 block">No data</span>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts Row */}
      {hasData && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Card className="border shadow-sm">
            <CardContent className="p-4">
              <h3 className="text-sm font-medium mb-3">ROAS Trend</h3>
              <ResponsiveContainer width="100%" height={140}>
                <LineChart data={dayData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 16% 90%)" />
                  <XAxis dataKey="day" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} domain={[0, 'auto']} />
                  <Line type="monotone" dataKey="roas" stroke="hsl(264 67% 65%)" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
          <Card className="border shadow-sm">
            <CardContent className="p-4">
              <h3 className="text-sm font-medium mb-3">CPM vs CTR per Campaign</h3>
              <ResponsiveContainer width="100%" height={140}>
                <BarChart data={campaignData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 16% 90%)" />
                  <XAxis dataKey="name" tick={{ fontSize: 9 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Bar dataKey="cpm" fill="hsl(264 67% 75%)" radius={[3, 3, 0, 0]} name="CPM" />
                  <Bar dataKey="ctr" fill="hsl(162 50% 55%)" radius={[3, 3, 0, 0]} name="CTR %" />
                  <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Insight Banner */}
      <div className="rounded-lg border-l-[3px] border-l-[hsl(264,67%,65%)] bg-[hsl(264,60%,96%)] p-3.5 text-sm text-[hsl(264,40%,30%)]">
        {getInsight(metrics)}
      </div>
    </div>
  );
}
