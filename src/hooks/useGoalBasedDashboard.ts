import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

export interface TabMetrics {
  // Sales
  totalOrders: number;
  confirmedOrders: number;
  cancelledOrders: number;
  pendingOrders: number;
  orderRevenue: number;
  totalSpend: number;
  netProfit: number;
  profitMargin: number;
  avgRoas: number;
  // Leads
  totalLeads: number;
  whatsappLeads: number;
  messageLeads: number;
  formLeads: number;
  costPerLead: number;
  bestCplCampaign: string;
  bestCplValue: number;
  // Engagement
  totalEngagements: number;
  pageLikes: number;
  comments: number;
  shares: number;
  costPerEngagement: number;
  reach: number;
  // Awareness
  impressions: number;
  frequency: number;
  cpm: number;
  uniqueReach: number;
  adRecallRate: number;
  // Traffic
  linkClicks: number;
  landingPageViews: number;
  lpvRate: number;
  cpc: number;
  costPerLpv: number;
  outboundClicks: number;
  // General
  totalConversions: number;
  totalClicks: number;
  totalImpressions: number;
  totalRevenue: number;
  campaignCount: number;
  ordersCreated: number;
  websitePurchases: number;
}

export interface ChartDay {
  day: string;
  date: string;
  revenue: number;
  spend: number;
  profit: number;
  orders: number;
  confirmedOrders: number;
  cancelledOrders: number;
  leads: number;
  engagements: number;
  reach: number;
  impressions: number;
  frequency: number;
  cpm: number;
  linkClicks: number;
  lpv: number;
  lpvRate: number;
  cpc: number;
  cpl: number;
  cpe: number;
  profitMargin: number;
}

export interface CampaignInsight {
  name: string;
  signal: string;
  roas: number;
  cpa: number;
  spend: number;
  revenue: number;
  conversions: number;
  cpl: number;
  objective: string;
}

const EMPTY: TabMetrics = {
  totalOrders: 0, confirmedOrders: 0, cancelledOrders: 0, pendingOrders: 0,
  orderRevenue: 0, totalSpend: 0, netProfit: 0, profitMargin: 0, avgRoas: 0,
  totalLeads: 0, whatsappLeads: 0, messageLeads: 0, formLeads: 0,
  costPerLead: 0, bestCplCampaign: "-", bestCplValue: 0,
  totalEngagements: 0, pageLikes: 0, comments: 0, shares: 0,
  costPerEngagement: 0, reach: 0,
  impressions: 0, frequency: 0, cpm: 0, uniqueReach: 0, adRecallRate: 0,
  linkClicks: 0, landingPageViews: 0, lpvRate: 0, cpc: 0, costPerLpv: 0, outboundClicks: 0,
  totalConversions: 0, totalClicks: 0, totalImpressions: 0, totalRevenue: 0,
  campaignCount: 0, ordersCreated: 0, websitePurchases: 0,
};

function extractMetaAction(raw: any, actionType: string): number {
  if (!raw?.actions) return 0;
  const actions = Array.isArray(raw.actions) ? raw.actions : [];
  const found = actions.find((a: any) => a.action_type === actionType);
  return found ? Number(found.value) || 0 : 0;
}

function extractMetaField(raw: any, field: string): number {
  if (!raw) return 0;
  return Number(raw[field]) || 0;
}

export function useGoalBasedDashboard(from: Date, to: Date) {
  const [metrics, setMetrics] = useState<TabMetrics>(EMPTY);
  const [chartData, setChartData] = useState<ChartDay[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignInsight[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const refetch = () => setRefreshKey(k => k + 1);

  const fromStr = format(from, "yyyy-MM-dd");
  const toStr = format(to, "yyyy-MM-dd");

  useEffect(() => {
    let cancelled = false;
    async function fetch() {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }
      const { data: members } = await supabase
        .from("workspace_members").select("workspace_id").eq("user_id", user.id).limit(1);
      const wsId = members?.[0]?.workspace_id;
      if (!wsId) { setLoading(false); return; }

      // Fetch ad_metrics and orders in parallel
      const [adRes, orderRes] = await Promise.all([
        supabase.from("ad_metrics").select("*").eq("workspace_id", wsId).eq("level", "campaign")
          .gte("date", fromStr).lte("date", toStr).order("date").limit(1000),
        supabase.from("orders").select("*").eq("workspace_id", wsId)
          .gte("date", fromStr).lte("date", toStr).limit(1000),
      ]);

      if (cancelled) return;
      const ads = adRes.data || [];
      const orders = orderRes.data || [];

      // Ad aggregates
      let totalSpend = 0, totalRevenue = 0, totalConversions = 0, totalClicks = 0, totalImpressions = 0;
      let totalReach = 0, totalEngagements = 0, totalPageLikes = 0, totalComments = 0, totalShares = 0;
      let totalLinkClicks = 0, totalLpv = 0, totalOutbound = 0;
      let totalOrdersCreated = 0;
      let totalWebsitePurchases = 0;
      const campaignIds = new Set<string>();
      // Leads from meta_raw actions
      let totalWhatsappLeads = 0, totalMessageLeads = 0, totalFormLeads = 0;

      for (const r of ads) {
        totalSpend += Number(r.spend) || 0;
        totalRevenue += Number(r.revenue) || 0;
        totalConversions += Number(r.conversions) || 0;
        totalClicks += Number(r.clicks) || 0;
        totalImpressions += Number(r.impressions) || 0;

        const raw = r.meta_raw as any;
        totalReach += extractMetaField(raw, "reach");
        totalEngagements += extractMetaAction(raw, "post_engagement");
        totalPageLikes += extractMetaAction(raw, "page_engagement");
        totalComments += extractMetaAction(raw, "comment");
        totalShares += extractMetaAction(raw, "post");
        totalLinkClicks += extractMetaAction(raw, "link_click");
        totalLpv += extractMetaAction(raw, "landing_page_view");
        totalOutbound += extractMetaAction(raw, "outbound_click");

        // Orders Created — match Ads section (Meta's messaging order created action)
        totalOrdersCreated += extractMetaAction(raw, "onsite_conversion.messaging_order_created_v2");
        totalWebsitePurchases += extractMetaAction(raw, "offsite_conversion.fb_pixel_purchase");
        if (r.campaign_id) campaignIds.add(String(r.campaign_id));

        // Extract leads from meta_raw actions
        totalWhatsappLeads += extractMetaAction(raw, "onsite_conversion.messaging_conversation_started_7d");
        totalMessageLeads += extractMetaAction(raw, "onsite_conversion.messaging_first_reply");
        totalFormLeads += extractMetaAction(raw, "leadgen_grouped") + extractMetaAction(raw, "onsite_conversion.lead_grouped") + extractMetaAction(raw, "onsite_web_lead");
      }

      const totalLeads = totalWhatsappLeads + totalMessageLeads + totalFormLeads;
      const whatsappLeads = totalWhatsappLeads;
      const messageLeads = totalMessageLeads;
      const formLeads = totalFormLeads;

      // Orders aggregates
      const confirmedOrders = orders.filter(o => o.status === "paid" || o.status === "confirmed").length;
      const cancelledOrders = orders.filter(o => o.status === "cancelled").length;
      const pendingOrders = orders.filter(o => o.status === "pending").length;
      const orderRevenue = orders.reduce((s, o) => s + (Number(o.revenue) || 0), 0);

      const avgRoas = totalSpend > 0 ? totalRevenue / totalSpend : 0;
      const netProfit = totalRevenue - totalSpend;
      const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;
      const costPerLead = totalLeads > 0 ? totalSpend / totalLeads : 0;
      const frequency = totalReach > 0 ? totalImpressions / totalReach : 0;
      const cpm = totalImpressions > 0 ? (totalSpend / totalImpressions) * 1000 : 0;
      const lpvRate = totalLinkClicks > 0 ? (totalLpv / totalLinkClicks) * 100 : 0;
      const cpc = totalClicks > 0 ? totalSpend / totalClicks : 0;
      const costPerLpv = totalLpv > 0 ? totalSpend / totalLpv : 0;
      const costPerEngagement = totalEngagements > 0 ? totalSpend / totalEngagements : 0;

      // Best CPL campaign
      const campMap = new Map<string, { spend: number; leads: number }>();
      for (const r of ads) {
        const name = r.campaign_name || r.campaign_id || "Unknown";
        const e = campMap.get(name) || { spend: 0, leads: 0 };
        e.spend += Number(r.spend) || 0;
        const raw = r.meta_raw as any;
        e.leads += extractMetaAction(raw, "onsite_conversion.messaging_conversation_started_7d")
          + extractMetaAction(raw, "onsite_conversion.messaging_first_reply")
          + extractMetaAction(raw, "leadgen_grouped")
          + extractMetaAction(raw, "onsite_conversion.lead_grouped")
          + extractMetaAction(raw, "onsite_web_lead");
        // fallback: use conversions if objective is leads
        if (e.leads === 0 && r.objective?.toLowerCase().includes("lead")) {
          e.leads += Number(r.conversions) || 0;
        }
        campMap.set(name, e);
      }
      let bestCplCampaign = "-", bestCplValue = Infinity;
      campMap.forEach((v, k) => {
        if (v.leads > 0) {
          const cpl = v.spend / v.leads;
          if (cpl < bestCplValue) { bestCplValue = cpl; bestCplCampaign = k; }
        }
      });
      if (bestCplValue === Infinity) bestCplValue = 0;

      setMetrics({
        totalOrders: orders.length, confirmedOrders, cancelledOrders, pendingOrders,
        orderRevenue, totalSpend, netProfit, profitMargin, avgRoas,
        totalLeads, whatsappLeads, messageLeads, formLeads,
        costPerLead, bestCplCampaign, bestCplValue,
        totalEngagements, pageLikes: totalPageLikes, comments: totalComments,
        shares: totalShares, costPerEngagement, reach: totalReach,
        impressions: totalImpressions, frequency, cpm, uniqueReach: totalReach,
        adRecallRate: 0,
        linkClicks: totalLinkClicks, landingPageViews: totalLpv, lpvRate,
        cpc, costPerLpv, outboundClicks: totalOutbound,
        totalConversions, totalClicks, totalImpressions, totalRevenue,
        campaignCount: campaignIds.size,
        ordersCreated: totalOrdersCreated,
        websitePurchases: totalWebsitePurchases,
      });

      // Chart data by day
      const dayMap = new Map<string, any>();
      for (const r of ads) {
        const d = dayMap.get(r.date) || {
          revenue: 0, spend: 0, profit: 0, orders: 0, confirmedOrders: 0, cancelledOrders: 0,
          leads: 0, engagements: 0, reach: 0, impressions: 0, linkClicks: 0, lpv: 0, clicks: 0,
        };
        d.revenue += Number(r.revenue) || 0;
        d.spend += Number(r.spend) || 0;
        d.impressions += Number(r.impressions) || 0;
        d.clicks += Number(r.clicks) || 0;
        const raw = r.meta_raw as any;
        d.reach += extractMetaField(raw, "reach");
        d.engagements += extractMetaAction(raw, "post_engagement");
        d.linkClicks += extractMetaAction(raw, "link_click");
        d.lpv += extractMetaAction(raw, "landing_page_view");
        // Leads per day from meta_raw
        d.leads += extractMetaAction(raw, "onsite_conversion.messaging_conversation_started_7d")
          + extractMetaAction(raw, "onsite_conversion.messaging_first_reply")
          + extractMetaAction(raw, "leadgen_grouped")
          + extractMetaAction(raw, "onsite_conversion.lead_grouped")
          + extractMetaAction(raw, "onsite_web_lead");
        dayMap.set(r.date, d);
      }

      // Add orders to day map
      for (const o of orders) {
        const d = dayMap.get(o.date) || {
          revenue: 0, spend: 0, profit: 0, orders: 0, confirmedOrders: 0, cancelledOrders: 0,
          leads: 0, engagements: 0, reach: 0, impressions: 0, linkClicks: 0, lpv: 0, clicks: 0,
        };
        d.orders += 1;
        if (o.status === "paid" || o.status === "confirmed") d.confirmedOrders += 1;
        if (o.status === "cancelled") d.cancelledOrders += 1;
        dayMap.set(o.date, d);
      }

      const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const chart = Array.from(dayMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, d]) => {
          const dow = dayNames[new Date(date + "T00:00:00").getDay()];
          const profit = d.revenue - d.spend;
          const freq = d.reach > 0 ? d.impressions / d.reach : 0;
          const cpmD = d.impressions > 0 ? (d.spend / d.impressions) * 1000 : 0;
          const lpvRateD = d.linkClicks > 0 ? (d.lpv / d.linkClicks) * 100 : 0;
          const cpcD = d.clicks > 0 ? d.spend / d.clicks : 0;
          const cplD = d.leads > 0 ? d.spend / d.leads : 0;
          const cpeD = d.engagements > 0 ? d.spend / d.engagements : 0;
          const marginD = d.revenue > 0 ? (profit / d.revenue) * 100 : 0;
          return {
            day: `${dow} ${date.slice(5)}`, date,
            revenue: +d.revenue.toFixed(2), spend: +d.spend.toFixed(2), profit: +profit.toFixed(2),
            orders: d.orders, confirmedOrders: d.confirmedOrders, cancelledOrders: d.cancelledOrders,
            leads: d.leads, engagements: d.engagements, reach: d.reach,
            impressions: d.impressions, frequency: +freq.toFixed(2), cpm: +cpmD.toFixed(2),
            linkClicks: d.linkClicks, lpv: d.lpv, lpvRate: +lpvRateD.toFixed(1),
            cpc: +cpcD.toFixed(2), cpl: +cplD.toFixed(2), cpe: +cpeD.toFixed(2),
            profitMargin: +marginD.toFixed(1),
          };
        });
      setChartData(chart);

      // Campaign insights
      const cInsights: CampaignInsight[] = [];
      const campAgg = new Map<string, any>();
      for (const r of ads) {
        const name = r.campaign_name || "Unknown";
        const e = campAgg.get(name) || { spend: 0, revenue: 0, conversions: 0, leads: 0, objective: r.objective || "" };
        e.spend += Number(r.spend) || 0;
        e.revenue += Number(r.revenue) || 0;
        e.conversions += Number(r.conversions) || 0;
        const raw = r.meta_raw as any;
        e.leads += extractMetaAction(raw, "onsite_conversion.messaging_conversation_started_7d")
          + extractMetaAction(raw, "onsite_conversion.messaging_first_reply")
          + extractMetaAction(raw, "leadgen_grouped")
          + extractMetaAction(raw, "onsite_conversion.lead_grouped")
          + extractMetaAction(raw, "onsite_web_lead");
        if (r.objective) e.objective = r.objective;
        campAgg.set(name, e);
      }
      campAgg.forEach((v, name) => {
        const roas = v.spend > 0 ? v.revenue / v.spend : 0;
        const cpa = v.conversions > 0 ? v.spend / v.conversions : 0;
        const sig = roas >= 3 ? "scale" : roas < 1 ? "pause" : "watch";
        cInsights.push({
          name, signal: sig, roas: +roas.toFixed(2), cpa: +cpa.toFixed(2),
          spend: v.spend, revenue: v.revenue, conversions: v.conversions,
          cpl: v.leads > 0 ? +(v.spend / v.leads).toFixed(2) : (v.conversions > 0 ? +(v.spend / v.conversions).toFixed(2) : 0),
          objective: v.objective,
        });
      });
      cInsights.sort((a, b) => b.spend - a.spend);
      setCampaigns(cInsights);
      setLoading(false);
    }
    fetch();
    return () => { cancelled = true; };
  }, [fromStr, toStr, refreshKey]);

  return { metrics, chartData, campaigns, loading, refetch };
}
