import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { CheckCircle2, AlertTriangle, Sparkles, Users, TrendingUp, Target } from "lucide-react";

export function AnalysisResults({ analysis }: { analysis: any }) {
  if (!analysis) return null;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="p-6 md:col-span-2 bg-card border-border">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Business Health Score</p>
            <p className="text-5xl font-bold text-primary mt-1">{analysis.businessScore}<span className="text-2xl text-muted-foreground">/100</span></p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge className="bg-primary/20 text-primary border-primary/30">{analysis.marketingMaturity}</Badge>
            <Badge variant="outline">Market: {analysis.marketOpportunity}</Badge>
          </div>
        </div>
        <Progress value={analysis.businessScore} className="mt-4" />
        <p className="text-sm text-muted-foreground mt-4"><Target className="inline h-4 w-4 mr-1 text-primary" /> {analysis.recommendedFocus}</p>
      </Card>

      <Card className="p-5 bg-card border-border">
        <h3 className="font-semibold flex items-center gap-2 mb-3"><Sparkles className="h-4 w-4 text-green-500" /> Top Strengths</h3>
        <ul className="space-y-2">
          {analysis.topStrengths?.map((s: string, i: number) => (
            <li key={i} className="flex gap-2 text-sm"><CheckCircle2 className="h-4 w-4 text-green-500 shrink-0 mt-0.5" /> {s}</li>
          ))}
        </ul>
      </Card>

      <Card className="p-5 bg-card border-border">
        <h3 className="font-semibold flex items-center gap-2 mb-3"><AlertTriangle className="h-4 w-4 text-destructive" /> Weaknesses</h3>
        <ul className="space-y-2">
          {analysis.topWeaknesses?.map((w: string, i: number) => (
            <li key={i} className="flex gap-2 text-sm"><AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" /> {w}</li>
          ))}
        </ul>
      </Card>

      <Card className="p-5 md:col-span-2 bg-yellow-500/5 border-yellow-500/30">
        <h3 className="font-semibold flex items-center gap-2 mb-3 text-yellow-600 dark:text-yellow-400">⚡ Quick Wins</h3>
        <ul className="space-y-2">
          {analysis.quickWins?.map((w: string, i: number) => (
            <li key={i} className="flex gap-2 text-sm items-start">
              <input type="checkbox" className="mt-1 accent-primary" /> {w}
            </li>
          ))}
        </ul>
      </Card>

      <Card className="p-5 bg-blue-500/5 border-blue-500/30">
        <h3 className="font-semibold flex items-center gap-2 mb-3 text-blue-600 dark:text-blue-400"><Users className="h-4 w-4" /> Audience Insight</h3>
        <p className="text-sm text-muted-foreground">{analysis.audienceInsight}</p>
      </Card>

      <Card className="p-5 bg-card border-border">
        <h3 className="font-semibold mb-3">Competitive Landscape</h3>
        <p className="text-sm text-muted-foreground">{analysis.competitiveLandscape}</p>
      </Card>

      <Card className="p-5 md:col-span-2 bg-gradient-to-br from-primary/20 to-primary/5 border-primary/30">
        <h3 className="font-semibold flex items-center gap-2 mb-3 text-primary"><TrendingUp className="h-4 w-4" /> 6-Month Outlook</h3>
        <p className="text-sm">{analysis.sixMonthOutlook}</p>
      </Card>
    </div>
  );
}
