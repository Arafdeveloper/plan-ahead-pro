import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bot, Loader2 } from "lucide-react";
import type { Opportunity } from "@/hooks/useProductResearch";

export function OpportunityPanel({
  opportunities, loading, onRun, disabled,
}: {
  opportunities: Opportunity[];
  loading: boolean;
  onRun: () => void;
  disabled: boolean;
}) {
  const compColor = (c: string) =>
    c === "Low" ? "bg-green-500/10 text-green-600 border-green-500/30"
    : c === "High" ? "bg-red-500/10 text-red-600 border-red-500/30"
    : "bg-yellow-500/10 text-yellow-600 border-yellow-500/30";

  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 className="font-semibold text-base flex items-center gap-2">
            <Bot className="h-5 w-5 text-primary" /> AI Product Opportunity Analyzer
          </h3>
          <p className="text-xs text-muted-foreground">Analyzes current results to surface the best products to sell.</p>
        </div>
        <Button onClick={onRun} disabled={disabled || loading} className="gap-2">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bot className="h-4 w-4" />}
          {loading ? "Analyzing…" : "Find Opportunities"}
        </Button>
      </div>

      {opportunities.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {opportunities.map((o, i) => (
            <Card key={i} className="p-4 space-y-2 bg-muted/30">
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-medium text-sm flex-1">{o.product}</h4>
                <div className="text-right shrink-0">
                  <div className="text-2xl font-bold text-primary leading-none">{o.demand_score}</div>
                  <div className="text-[10px] text-muted-foreground">demand</div>
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                <Badge variant="outline" className={compColor(o.competition)}>{o.competition} competition</Badge>
                <Badge variant="outline">{o.best_marketplace}</Badge>
                <Badge variant="outline">{o.profit_margin} margin</Badge>
              </div>
              <p className="text-xs text-muted-foreground">{o.reasoning}</p>
              <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-border/50">
                <div><span className="text-muted-foreground">Audience:</span> {o.audience}</div>
                <div><span className="text-muted-foreground">Price:</span> {o.price_range}</div>
                <div className="col-span-2"><span className="text-muted-foreground">Seasonality:</span> {o.seasonality}</div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </Card>
  );
}
