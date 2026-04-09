import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import type { ParsedCampaign } from "@/lib/csv-parser";

interface SpendRevenueChartProps {
  data: ParsedCampaign[];
}

export function SpendRevenueChart({ data }: SpendRevenueChartProps) {
  const chartData = data.slice(0, 12).map((d) => ({
    name: d.campaign.length > 14 ? d.campaign.slice(0, 14) + "…" : d.campaign,
    Spend: d.spend,
    Revenue: d.revenue,
  }));

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <h3 className="mb-4 text-sm font-semibold">Spend vs Revenue</h3>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-20} textAnchor="end" height={60} />
          <YAxis tickFormatter={(v: number) => v >= 1000 ? `$${(v / 1000).toFixed(0)}K` : `$${v}`} tick={{ fontSize: 11 }} />
          <Tooltip formatter={(v: number) => [`$${v.toLocaleString()}`, undefined]} />
          <Legend />
          <Bar dataKey="Spend" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
          <Bar dataKey="Revenue" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
