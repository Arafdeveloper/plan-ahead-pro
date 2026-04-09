import { cn } from "@/lib/utils";
import type { ParsedCampaign } from "@/lib/csv-parser";

interface RoasBarVizProps {
  data: ParsedCampaign[];
}

function barColor(roas: number) {
  if (roas >= 3) return "bg-success";
  if (roas >= 1.5) return "bg-warning";
  return "bg-destructive";
}

export function RoasBarViz({ data }: RoasBarVizProps) {
  const sorted = [...data].sort((a, b) => b.roas - a.roas).slice(0, 10);
  const maxRoas = Math.max(...sorted.map((d) => d.roas), 1);

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <h3 className="mb-4 text-sm font-semibold">ROAS by Campaign</h3>
      <div className="space-y-3">
        {sorted.map((d, i) => {
          const pct = (d.roas / maxRoas) * 100;
          return (
            <div key={d.campaign} className="flex items-center gap-3">
              <span className="w-32 shrink-0 truncate text-xs text-muted-foreground" title={d.campaign}>
                {d.campaign}
              </span>
              <div className="relative h-5 flex-1 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn("h-full rounded-full origin-left animate-bar-grow", barColor(d.roas))}
                  style={{ width: `${pct}%`, animationDelay: `${i * 80}ms` }}
                />
              </div>
              <span className="w-14 shrink-0 text-right text-xs font-semibold">{d.roas.toFixed(2)}x</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
