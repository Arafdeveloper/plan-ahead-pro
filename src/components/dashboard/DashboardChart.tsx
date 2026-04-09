import { useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

const TABS = [
  { key: "roas", label: "ROAS", color: "#7c3aed" },
  { key: "spend", label: "Spend", color: "#0891b2" },
  { key: "profit", label: "Profit", color: "#16a34a" },
] as const;

interface Props {
  data?: { day: string; roas: number; spend: number; profit: number }[];
  loading?: boolean;
}

export function DashboardChart({ data, loading }: Props) {
  const [activeTab, setActiveTab] = useState<"roas" | "spend" | "profit">("roas");
  const activeConfig = TABS.find((t) => t.key === activeTab)!;

  const chartData = data && data.length > 0 ? data : [
    { day: "Mon", roas: 0, spend: 0, profit: 0 },
  ];

  const formatYAxis = (v: number) => {
    if (activeTab === "roas") return `${v}x`;
    return v >= 1000 ? `$${(v / 1000).toFixed(0)}K` : `$${v}`;
  };

  const formatTooltip = (v: number) => {
    if (activeTab === "roas") return `${v.toFixed(2)}x`;
    return `$${v.toLocaleString()}`;
  };

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold">7-Day Performance</h3>
        <div className="flex gap-1 rounded-lg bg-muted p-1">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "rounded-md px-3 py-1 text-xs font-medium transition-colors",
                activeTab === tab.key
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>
      {loading ? (
        <Skeleton className="h-[280px] w-full rounded-lg" />
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="day" tick={{ fontSize: 12 }} />
            <YAxis tickFormatter={formatYAxis} tick={{ fontSize: 11 }} />
            <Tooltip
              formatter={(v: number) => [formatTooltip(v), activeConfig.label]}
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
                fontSize: "12px",
              }}
            />
            <Bar
              dataKey={activeTab}
              fill={activeConfig.color}
              radius={[6, 6, 0, 0]}
              animationDuration={600}
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
