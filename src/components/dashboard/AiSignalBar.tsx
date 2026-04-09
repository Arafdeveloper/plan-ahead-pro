import type { ParsedCampaign } from "@/lib/csv-parser";

interface AiSignalBarProps {
  data: ParsedCampaign[];
}

export function AiSignalBar({ data }: AiSignalBarProps) {
  const scaleCount = data.filter((d) => d.signal === "scale").length;
  const pauseCount = data.filter((d) => d.signal === "pause").length;
  const watchCount = data.filter((d) => d.signal === "watch").length;
  const totalRevenue = data.reduce((sum, d) => sum + d.revenue, 0);
  const totalSpend = data.reduce((sum, d) => sum + d.spend, 0);
  const estProfit = totalRevenue * 0.7 - totalSpend;

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card px-4 py-3">
      <Pill color="bg-success/15 text-success" label={`${scaleCount} to Scale`} />
      <Pill color="bg-destructive/15 text-destructive" label={`${pauseCount} to Pause`} />
      <Pill color="bg-warning/15 text-warning" label={`${watchCount} to Watch`} />
      <div className="h-4 w-px bg-border" />
      <span className="text-sm font-medium">
        Revenue: <span className="text-success">${totalRevenue.toLocaleString()}</span>
      </span>
      <span className="text-sm font-medium">
        Est. Profit: <span className={estProfit >= 0 ? "text-success" : "text-destructive"}>${estProfit.toLocaleString()}</span>
      </span>
    </div>
  );
}

function Pill({ color, label }: { color: string; label: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${color}`}>
      {label}
    </span>
  );
}
