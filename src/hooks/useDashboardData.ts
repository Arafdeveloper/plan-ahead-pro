import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

interface DashboardMetrics {
  totalSpend: number;
  totalRevenue: number;
  totalConversions: number;
  totalClicks: number;
  totalImpressions: number;
  avgRoas: number;
  avgCpa: number;
  avgCtr: number;
  netProfit: number;
}

interface DayData {
  day: string;
  roas: number;
  spend: number;
  profit: number;
}

interface InsightData {
  id: string;
  signal: string;
  campaignName: string;
  roas: number;
  cpa: number;
  spend: number;
  date: string;
}

export interface DashboardData {
  metrics: DashboardMetrics;
  chartData: DayData[];
  insights: InsightData[];
  loading: boolean;
}

const EMPTY_METRICS: DashboardMetrics = {
  totalSpend: 0, totalRevenue: 0, totalConversions: 0,
  totalClicks: 0, totalImpressions: 0, avgRoas: 0,
  avgCpa: 0, avgCtr: 0, netProfit: 0,
};

export function useDashboardData(from: Date, to: Date): DashboardData {
  const [metrics, setMetrics] = useState<DashboardMetrics>(EMPTY_METRICS);
  const [chartData, setChartData] = useState<DayData[]>([]);
  const [insights, setInsights] = useState<InsightData[]>([]);
  const [loading, setLoading] = useState(true);

  const fromStr = format(from, "yyyy-MM-dd");
  const toStr = format(to, "yyyy-MM-dd");

  useEffect(() => {
    let cancelled = false;
    async function fetchData() {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }

      const { data: members } = await supabase
        .from("workspace_members")
        .select("workspace_id")
        .eq("user_id", user.id)
        .limit(1);

      const wsId = members?.[0]?.workspace_id;
      if (!wsId) { setLoading(false); return; }

      const { data: rows } = await supabase
        .from("ad_metrics")
        .select("*")
        .eq("workspace_id", wsId)
        .eq("level", "campaign")
        .gte("date", fromStr)
        .lte("date", toStr)
        .order("date", { ascending: false })
        .limit(1000);

      if (cancelled) return;
      if (!rows || rows.length === 0) {
        setMetrics(EMPTY_METRICS);
        setChartData([]);
        setInsights([]);
        setLoading(false);
        return;
      }

      let totalSpend = 0, totalRevenue = 0, totalConversions = 0,
          totalClicks = 0, totalImpressions = 0;

      for (const r of rows) {
        totalSpend += Number(r.spend) || 0;
        totalRevenue += Number(r.revenue) || 0;
        totalConversions += Number(r.conversions) || 0;
        totalClicks += Number(r.clicks) || 0;
        totalImpressions += Number(r.impressions) || 0;
      }

      const avgRoas = totalSpend > 0 ? totalRevenue / totalSpend : 0;
      const avgCpa = totalConversions > 0 ? totalSpend / totalConversions : 0;
      const avgCtr = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;
      const netProfit = totalRevenue - totalSpend;

      setMetrics({ totalSpend, totalRevenue, totalConversions, totalClicks, totalImpressions, avgRoas, avgCpa, avgCtr, netProfit });

      // Chart: group by date
      const dayMap = new Map<string, { spend: number; revenue: number }>();
      for (const r of rows) {
        const existing = dayMap.get(r.date) || { spend: 0, revenue: 0 };
        existing.spend += Number(r.spend) || 0;
        existing.revenue += Number(r.revenue) || 0;
        dayMap.set(r.date, existing);
      }

      const sortedDays = Array.from(dayMap.entries())
        .sort(([a], [b]) => a.localeCompare(b));

      const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const chart = sortedDays.map(([date, d]) => {
        const dayOfWeek = dayNames[new Date(date + "T00:00:00").getDay()];
        const roas = d.spend > 0 ? Number((d.revenue / d.spend).toFixed(2)) : 0;
        const profit = Number((d.revenue - d.spend).toFixed(2));
        return { day: `${dayOfWeek} ${date.slice(5)}`, roas, spend: Number(d.spend.toFixed(2)), profit };
      });
      setChartData(chart);

      // Insights
      const campaignMap = new Map<string, { spend: number; revenue: number; conversions: number; signal: string; date: string }>();
      for (const r of rows) {
        const name = r.campaign_name || r.campaign_id || "Unknown";
        const existing = campaignMap.get(name) || { spend: 0, revenue: 0, conversions: 0, signal: r.signal || "watch", date: r.date };
        existing.spend += Number(r.spend) || 0;
        existing.revenue += Number(r.revenue) || 0;
        existing.conversions += Number(r.conversions) || 0;
        existing.signal = r.signal || existing.signal;
        if (r.date > existing.date) existing.date = r.date;
        campaignMap.set(name, existing);
      }

      const insightsList: InsightData[] = Array.from(campaignMap.entries())
        .map(([name, d]) => ({
          id: name,
          signal: d.spend > 0 && d.revenue / d.spend >= 3 ? "scale" : d.spend > 0 && d.revenue / d.spend < 1 ? "pause" : "watch",
          campaignName: name,
          roas: d.spend > 0 ? Number((d.revenue / d.spend).toFixed(2)) : 0,
          cpa: d.conversions > 0 ? Number((d.spend / d.conversions).toFixed(2)) : 0,
          spend: d.spend,
          date: d.date,
        }))
        .sort((a, b) => {
          const order = { pause: 0, watch: 1, scale: 2 };
          return (order[a.signal as keyof typeof order] ?? 1) - (order[b.signal as keyof typeof order] ?? 1);
        })
        .slice(0, 5);

      setInsights(insightsList);
      setLoading(false);
    }

    fetchData();
    return () => { cancelled = true; };
  }, [fromStr, toStr]);

  return { metrics, chartData, insights, loading };
}
