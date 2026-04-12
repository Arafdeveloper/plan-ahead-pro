import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Info } from "lucide-react";
import type { AdMetricsInput } from "@/hooks/useAdOptimizerStore";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, BarChart, Bar, Legend } from "recharts";

interface Props {
  metrics: AdMetricsInput;
}

const METRIC_CONFIG = [
  { key: "cpm" as const, label: "CPM", prefix: "৳", suffix: "", tooltip: "Cost Per Mille — cost per 1,000 impressions", good: (v: number) => v <= 200, badLabel: "Saturated", goodLabel: "Good", color: "hsl(264 67% 65%)" },
  { key: "hookRate" as const, label: "Hook Rate", prefix: "", suffix: "%", tooltip: "% of viewers who watch past 3 seconds", good: (v: number) => v >= 30, badLabel: "Low", goodLabel: "Good", color: "hsl(152 60% 40%)" },
  { key: "holdRate" as const, label: "Hold Rate", prefix: "", suffix: "%", tooltip: "% of viewers who watch past 15 seconds", good: (v: number) => v >= 25, badLabel: "Low", goodLabel: "Good", color: "hsl(210 80% 56%)" },
  { key: "ctrLink" as const, label: "CTR (Link)", prefix: "", suffix: "%", tooltip: "Click-through rate on your link", good: (v: number) => v >= 1.5, badLabel: "Low", goodLabel: "Good", color: "hsl(38 92% 50%)" },
  { key: "frequency" as const, label: "Frequency", prefix: "", suffix: "", tooltip: "Average times each person sees your ad", good: (v: number) => v <= 2.5, badLabel: "Warning", goodLabel: "OK", color: "hsl(340 65% 55%)" },
  { key: "roas" as const, label: "ROAS", prefix: "", suffix: "×", tooltip: "Return on Ad Spend — revenue per dollar spent", good: (v: number) => v >= 2.5, badLabel: "Below min", goodLabel: "Good", color: "hsl(280 60% 55%)" },
];

// Mock ROAS trend data
const roasTrend = Array.from({ length: 30 }, (_, i) => ({
  day: i + 1,
  roas: 1.5 + Math.random() * 2 + (i / 30) * 0.5,
}));

// Mock CPM vs Hook Rate per campaign
const campaignData = [
  { name: "Camp 1", cpm: 248, hookRate: 34 },
  { name: "Camp 2", cpm: 185, hookRate: 42 },
  { name: "Camp 3", cpm: 310, hookRate: 28 },
  { name: "Camp 4", cpm: 195, hookRate: 38 },
];

function getInsight(m: AdMetricsInput): string {
  if (m.cpm > 200 && m.ctrLink < 1.5) return "Insight: Your CPM is high but CTR is low — creative is the issue, not audience. Test new hooks.";
  if (m.holdRate < 25) return `Insight: Hold rate (${m.holdRate}%) is below 25% — your video body is losing viewers after the hook. Test shorter videos or cut to the offer by second 5.`;
  if (m.frequency > 2.5) return `Insight: Frequency (${m.frequency}) is too high — your audience is seeing the ad too many times. Expand or rotate creatives.`;
  if (m.roas < 2.5) return `Insight: ROAS (${m.roas}×) is below 2.5× — consider pausing low-performing ad sets and reallocating budget.`;
  return "Insight: Your metrics look healthy! Focus on scaling your best-performing ad sets.";
}

export function KeyMetricsTab({ metrics }: Props) {
  return (
    <div className="space-y-5">
      {/* Metric Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {METRIC_CONFIG.map((cfg) => {
          const val = metrics[cfg.key];
          const isGood = cfg.good(val);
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
                <div className="text-2xl font-semibold">{cfg.prefix}{val}{cfg.suffix}</div>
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
                  {isGood ? cfg.goodLabel : cfg.badLabel}
                </Badge>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Card className="border shadow-sm">
          <CardContent className="p-4">
            <h3 className="text-sm font-medium mb-3">ROAS — 30 days</h3>
            <ResponsiveContainer width="100%" height={140}>
              <LineChart data={roasTrend}>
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
            <h3 className="text-sm font-medium mb-3">CPM vs Hook Rate</h3>
            <ResponsiveContainer width="100%" height={140}>
              <BarChart data={campaignData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 16% 90%)" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Bar dataKey="cpm" fill="hsl(264 67% 75%)" radius={[3, 3, 0, 0]} name="CPM" />
                <Bar dataKey="hookRate" fill="hsl(162 50% 55%)" radius={[3, 3, 0, 0]} name="Hook %" />
                <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Insight Banner */}
      <div className="rounded-lg border-l-[3px] border-l-[hsl(264,67%,65%)] bg-[hsl(264,60%,96%)] p-3.5 text-sm text-[hsl(264,40%,30%)]">
        {getInsight(metrics)}
      </div>
    </div>
  );
}
