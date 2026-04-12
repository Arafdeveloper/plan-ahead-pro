import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface Props {
  currentBudget: number;
  setCurrentBudget: (v: number) => void;
  heatmap: boolean[];
  toggleHeatmapCell: (i: number) => void;
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function BudgetRulesTab({ currentBudget, setCurrentBudget, heatmap, toggleHeatmapCell }: Props) {
  const scaledBudget = Math.round(currentBudget * 1.2);
  const hotCount = heatmap.filter(Boolean).length;
  const savingsEst = hotCount > 0 ? Math.round((hotCount / 35) * 15) : 0;

  return (
    <div className="space-y-4">
      {/* Budget Scaling Rules — full width */}
      <Card className="border shadow-sm">
        <CardContent className="p-5">
          <h3 className="text-sm font-medium mb-4">Budget Scaling Rules</h3>
          <div className="flex items-center gap-2 flex-wrap text-sm">
            {[
              { n: 1, text: "Current budget" },
              { n: 2, text: "+20% max" },
              { n: 3, text: "Wait 3 days" },
              { n: 4, text: "Check ROAS" },
              { n: 5, text: "Scale again" },
            ].map((step, i) => (
              <div key={step.n} className="flex items-center gap-2">
                {i > 0 && <span className="text-muted-foreground">→</span>}
                <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-[hsl(264,60%,95%)] text-[hsl(264,40%,35%)] text-xs font-medium">
                  {step.n}
                </span>
                <span className="text-sm">{step.text}</span>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-3 mt-4">
            <span className="text-sm text-muted-foreground">Current budget ($)</span>
            <Input
              type="number"
              value={currentBudget}
              onChange={(e) => setCurrentBudget(parseInt(e.target.value) || 0)}
              className="h-9 w-28 text-sm"
            />
            <span className="text-sm text-muted-foreground">→ 20% scale:</span>
            <span className="text-base font-semibold text-primary">${scaledBudget.toLocaleString()}</span>
          </div>
          <p className="text-xs text-destructive mt-2">⚠ Do not scale if ROAS {"<"} 2.5×</p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Heatmap */}
        <Card className="border shadow-sm">
          <CardContent className="p-5">
            <h3 className="text-sm font-medium mb-1">Ad Schedule Heatmap</h3>
            <p className="text-xs text-muted-foreground mb-3">Click to mark high-conversion hours</p>
            <div className="flex gap-1 mb-1.5">
              {DAYS.map(d => (
                <span key={d} className="text-[10px] text-muted-foreground w-8 text-center">{d}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {heatmap.map((active, i) => (
                <button
                  key={i}
                  onClick={() => toggleHeatmapCell(i)}
                  className={cn(
                    "h-5 rounded-sm transition-colors",
                    active ? "bg-[hsl(264,67%,70%)]" : "bg-muted hover:bg-muted-foreground/10"
                  )}
                />
              ))}
            </div>
            {hotCount > 0 && (
              <p className="text-xs text-muted-foreground mt-3">Est. CPR savings: ~{savingsEst}%</p>
            )}
          </CardContent>
        </Card>

        {/* Campaign Structure */}
        <Card className="border shadow-sm">
          <CardContent className="p-5">
            <h3 className="text-sm font-medium mb-4">Campaign Structure</h3>
            <div className="text-center space-y-2">
              <div>
                <span className="inline-flex items-center px-3 py-1 rounded-md bg-[hsl(264,60%,95%)] text-[hsl(264,40%,35%)] text-xs font-medium">
                  1 Campaign (CBO)
                </span>
              </div>
              <div className="text-muted-foreground text-lg">↓</div>
              <div className="flex gap-2 justify-center flex-wrap">
                {["Ad Set 1", "Ad Set 2", "Ad Set 3"].map(s => (
                  <span key={s} className="inline-flex items-center px-2.5 py-1 rounded-md bg-[hsl(210,60%,95%)] text-[hsl(210,50%,35%)] text-xs font-medium">
                    {s}
                  </span>
                ))}
              </div>
              <div className="text-muted-foreground text-lg">↓</div>
              <div className="flex gap-2 justify-center flex-wrap">
                {["C1", "C2", "C3", "C4", "C5"].map(c => (
                  <span key={c} className="inline-flex items-center px-2.5 py-1 rounded-md bg-[hsl(162,50%,93%)] text-[hsl(162,40%,30%)] text-xs font-medium">
                    {c}
                  </span>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
