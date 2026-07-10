import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid } from "recharts";
import type { TrendSeries } from "@/hooks/useProductResearch";

const COLORS = ["hsl(var(--primary))", "#22c55e", "#f59e0b", "#ec4899", "#06b6d4"];

export function GoogleTrendsChart({ trends }: { trends: TrendSeries[] }) {
  if (!trends?.length) return null;

  // merge series into one dataset by date
  const map = new Map<string, any>();
  trends.forEach((s) => {
    s.points.forEach((p) => {
      if (!map.has(p.date)) map.set(p.date, { date: p.date });
      map.get(p.date)[s.keyword] = p.value;
    });
  });
  const data = Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div>
          <h3 className="font-semibold text-base">Google Trends — Interest over time</h3>
          <p className="text-xs text-muted-foreground">Search interest 0–100 (relative)</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {trends.map((s) => {
            const Icon = s.direction === "up" ? TrendingUp : s.direction === "down" ? TrendingDown : Minus;
            const color = s.direction === "up" ? "text-green-500" : s.direction === "down" ? "text-red-500" : "text-muted-foreground";
            return (
              <Badge key={s.keyword} variant="outline" className={`gap-1 ${color}`}>
                <Icon className="h-3 w-3" />
                {s.keyword} (peak {s.peak})
              </Badge>
            );
          })}
        </div>
      </div>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
            <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            {trends.map((s, i) => (
              <Line key={s.keyword} type="monotone" dataKey={s.keyword}
                stroke={COLORS[i % COLORS.length]} strokeWidth={2} dot={false} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
