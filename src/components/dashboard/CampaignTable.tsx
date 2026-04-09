import { useState } from "react";
import { cn } from "@/lib/utils";
import { SignalBadge } from "./SignalBadge";
import { ArrowUpDown } from "lucide-react";
import type { ParsedCampaign } from "@/lib/csv-parser";

interface CampaignTableProps {
  data: ParsedCampaign[];
}

type SortKey = keyof ParsedCampaign;

const platformBadge: Record<string, string> = {
  Facebook: "bg-info/15 text-info",
  Google: "bg-warning/15 text-warning",
  TikTok: "bg-chart-4/15 text-chart-4",
};

function colorClass(value: number, thresholds: [number, number]) {
  if (value >= thresholds[1]) return "text-success";
  if (value >= thresholds[0]) return "text-warning";
  return "text-destructive";
}

export function CampaignTable({ data }: CampaignTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>("spend");
  const [sortAsc, setSortAsc] = useState(false);

  const sorted = [...data].sort((a, b) => {
    const aVal = a[sortKey] ?? 0;
    const bVal = b[sortKey] ?? 0;
    return sortAsc ? (aVal > bVal ? 1 : -1) : (aVal < bVal ? 1 : -1);
  });

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(false); }
  };

  const headers: { key: SortKey; label: string }[] = [
    { key: "campaign", label: "Campaign" },
    { key: "platform", label: "Platform" },
    { key: "spend", label: "Spend" },
    { key: "impressions", label: "Impr." },
    { key: "clicks", label: "Clicks" },
    { key: "ctr", label: "CTR" },
    { key: "conversions", label: "Conv." },
    { key: "cpa", label: "CPA" },
    { key: "roas", label: "ROAS" },
    { key: "signal", label: "Signal" },
  ];

  return (
    <div className="rounded-xl border border-border bg-card overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border">
            {headers.map((h) => (
              <th
                key={h.key}
                onClick={() => toggleSort(h.key)}
                className="cursor-pointer px-4 py-3 text-left text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                <span className="inline-flex items-center gap-1">
                  {h.label}
                  <ArrowUpDown className="h-3 w-3" />
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row, i) => (
            <tr key={i} className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors">
              <td className="px-4 py-3 font-medium max-w-[180px] truncate" title={row.campaign}>{row.campaign}</td>
              <td className="px-4 py-3">
                <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", platformBadge[row.platform] || "bg-muted text-muted-foreground")}>
                  {row.platform === "Facebook" ? "FB" : row.platform === "Google" ? "GG" : row.platform === "TikTok" ? "TT" : row.platform}
                </span>
              </td>
              <td className="px-4 py-3">${row.spend.toLocaleString()}</td>
              <td className="px-4 py-3">{row.impressions.toLocaleString()}</td>
              <td className="px-4 py-3">{row.clicks.toLocaleString()}</td>
              <td className={cn("px-4 py-3 font-medium", colorClass(row.ctr, [1, 2]))}>{row.ctr.toFixed(2)}%</td>
              <td className="px-4 py-3">{row.conversions.toLocaleString()}</td>
              <td className={cn("px-4 py-3 font-medium", colorClass(row.cpa, [20, 40]).replace("text-success", "text-success").replace("text-destructive", row.cpa > 40 ? "text-destructive" : "text-warning"))}>${row.cpa.toFixed(2)}</td>
              <td className={cn("px-4 py-3 font-medium", colorClass(row.roas, [1.5, 3]))}>{row.roas.toFixed(2)}x</td>
              <td className="px-4 py-3"><SignalBadge signal={row.signal} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
