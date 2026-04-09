import { useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "roas", label: "ROAS", color: "#7c3aed" },
  { key: "spend", label: "Spend", color: "#0891b2" },
  { key: "profit", label: "Profit", color: "#16a34a" },
] as const;

const MOCK_DATA = [
  { day: "Mon", roas: 3.2, spend: 1240, profit: 2100 },
  { day: "Tue", roas: 2.8, spend: 1100, profit: 1800 },
  { day: "Wed", roas: 4.1, spend: 1450, profit: 3200 },
  { day: "Thu", roas: 3.5, spend: 1320, profit: 2600 },
  { day: "Fri", roas: 2.9, spend: 980, profit: 1500 },
  { day: "Sat", roas: 3.8, spend: 1560, profit: 2900 },
  { day: "Sun", roas: 4.5, spend: 1680, profit: 3800 },
];

export function DashboardChart() {
  const [activeTab, setActiveTab] = useState<"roas" | "spend" | "profit">("roas");
  const activeConfig = TABS.find((t) => t.key === activeTab)!;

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
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={MOCK_DATA}>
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
    </div>
  );
}
