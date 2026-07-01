import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useDateRange } from "@/contexts/DateRangeContext";
import { format } from "date-fns";

export interface CROMetrics {
  cpm: number;
  hookRate: number;
  holdRate: number;
  ctrLink: number;
  frequency: number;
  roas: number;
  lpvr: number;
  totalSpend: number;
  totalRevenue: number;
  totalImpressions: number;
  totalClicks: number;
  totalConversions: number;
  campaignCount: number;
  adSetCount: number;
}

export interface CROCampaignData {
  name: string;
  cpm: number;
  hookRate: number;
  ctr: number;
  roas: number;
  spend: number;
  frequency: number;
}

export interface CRODayData {
  day: string;
  roas: number;
  spend: number;
}

export interface CRORecommendation {
  id: string;
  title: string;
  body: string;
  severity: "critical" | "warning" | "positive";
  metric?: string;
  value?: number;
  color: string;
}

export interface AutoSignals {
  pixelStatus: "green" | "amber" | "red";
  pixelDisplay: string;
  learningPhase: "green" | "amber" | "red";
  learningDisplay: string;
  capiConnected: boolean;
  audienceOverlapEstimate: number;
  lpvr: number;
  lpvrStatus: "green" | "amber" | "red";
  lpvrDisplay: string;
  hasConversions: boolean;
  activeAdSets: number;
  frequency: number;
}

export interface CROData {
  metrics: CROMetrics;
  campaignData: CROCampaignData[];
  dayData: CRODayData[];
  recommendations: CRORecommendation[];
  autoSignals: AutoSignals;
  loading: boolean;
  hasData: boolean;
}

const EMPTY: CROMetrics = {
  cpm: 0, hookRate: 0, holdRate: 0, ctrLink: 0,
  frequency: 0, roas: 0, lpvr: 0, totalSpend: 0, totalRevenue: 0,
  totalImpressions: 0, totalClicks: 0, totalConversions: 0,
  campaignCount: 0, adSetCount: 0,
};

const EMPTY_SIGNALS: AutoSignals = {
  pixelStatus: "red", pixelDisplay: "No data",
  learningPhase: "red", learningDisplay: "No data",
  capiConnected: false, audienceOverlapEstimate: 0,
  lpvr: 0, lpvrStatus: "red", lpvrDisplay: "No data",
  hasConversions: false, activeAdSets: 0, frequency: 0,
};

function extractMetaNumber(raw: any, key: string): number {
  if (!raw) return 0;
  const val = raw[key];
  if (typeof val === "number") return val;
  if (typeof val === "string") return parseFloat(val) || 0;
  return 0;
}

function extractActionValue(raw: any, actionType: string): number {
  if (!raw?.actions || !Array.isArray(raw.actions)) return 0;
  for (const a of raw.actions) {
    if (a.action_type === actionType) return Number(a.value) || 0;
  }
  return 0;
}

function sumActionArray(arr: any): number {
  if (!Array.isArray(arr)) return 0;
  let total = 0;
  for (const a of arr) total += Number(a?.value) || 0;
  return total;
}

function extractVideoMetrics(raw: any): { thruPlay: number; views3s: number; impressions: number } {
  if (!raw) return { thruPlay: 0, views3s: 0, impressions: 0 };

  // Meta definitions:
  //  - 3-second video plays: video_3_sec_watched_actions
  //  - ThruPlays (15s or full): video_thruplay_watched_actions
  let views3s = sumActionArray(raw.video_3_sec_watched_actions);
  let thruPlay = sumActionArray(raw.video_thruplay_watched_actions);

  if (!views3s) views3s = extractMetaNumber(raw, "video_3_sec_watched");
  if (!thruPlay) thruPlay = extractMetaNumber(raw, "video_thruplay_watched");

  return { thruPlay, views3s, impressions: extractMetaNumber(raw, "impressions") };
}

function generateRecommendations(m: CROMetrics, campaigns: CROCampaignData[]): CRORecommendation[] {
  const recs: CRORecommendation[] = [];
  
  if (m.totalSpend === 0) return recs;
  
  if (m.roas > 0 && m.roas < 1.5) {
    recs.push({ id: "low-roas", title: "ROAS সংকটে — ক্যাম্পেইন রিভিউ দরকার", body: `আপনার ROAS মাত্র ${m.roas.toFixed(2)}× — প্রতি $1 spend এ $${m.roas.toFixed(2)} return পাচ্ছেন। Low performer ad set গুলো pause করুন এবং budget reallocate করুন।`, severity: "critical", metric: "ROAS", value: m.roas, color: "hsl(0 72% 51%)" });
  }
  
  if (m.cpm > 300) {
    recs.push({ id: "high-cpm", title: "Audience Saturated — CPM অনেক বেশি", body: `CPM $${Math.round(m.cpm)} — $300+ means audience exhausted. Try broad targeting, drop interest targeting.`, severity: "critical", metric: "CPM", value: m.cpm, color: "hsl(0 72% 51%)" });
  }
  
  if (m.frequency > 3) {
    recs.push({ id: "high-freq", title: "Creative Fatigue — Frequency অনেক বেশি", body: `Frequency ${m.frequency.toFixed(1)} — প্রতি user গড়ে ${m.frequency.toFixed(1)} বার ad দেখছে। নতুন creative রোটেট করুন বা audience expand করুন।`, severity: "warning", metric: "Frequency", value: m.frequency, color: "hsl(38 92% 50%)" });
  } else if (m.frequency > 2.5) {
    recs.push({ id: "freq-warning", title: "Frequency সতর্কতা", body: `Frequency ${m.frequency.toFixed(1)} — 2.5 ছাড়িয়ে গেছে। শীঘ্রই creative refresh দরকার হবে।`, severity: "warning", metric: "Frequency", value: m.frequency, color: "hsl(38 92% 50%)" });
  }
  
  if (m.ctrLink < 1 && m.ctrLink > 0) {
    recs.push({ id: "low-ctr", title: "CTR কম — Hook বা Creative সমস্যা", body: `CTR মাত্র ${m.ctrLink.toFixed(2)}% — ${m.cpm > 200 ? "CPM বেশি + CTR কম মানে creative issue, audience না।" : ""} নতুন hook টেস্ট করুন।`, severity: "warning", metric: "CTR", value: m.ctrLink, color: "hsl(38 92% 50%)" });
  }
  
  if (m.hookRate > 0 && m.hookRate < 25) {
    recs.push({ id: "low-hook", title: "Hook Rate কম — প্রথম ৩ সেকেন্ড ধরতে পারছে না", body: `Hook Rate ${m.hookRate.toFixed(1)}% — ৩০%+ টার্গেট করুন। প্রথম ৩ সেকেন্ডে strong visual hook দিন।`, severity: "warning", metric: "Hook Rate", value: m.hookRate, color: "hsl(38 92% 50%)" });
  }
  
  if (m.holdRate > 0 && m.holdRate < 20) {
    recs.push({ id: "low-hold", title: "Hold Rate কম — ভিডিও body তে viewer হারাচ্ছেন", body: `Hold Rate ${m.holdRate.toFixed(1)}% — viewer hook এর পরেই চলে যাচ্ছে। ৫ সেকেন্ডের মধ্যে offer/value দেখান।`, severity: "warning", metric: "Hold Rate", value: m.holdRate, color: "hsl(38 92% 50%)" });
  }

  // LPVR warning
  if (m.lpvr > 0 && m.lpvr < 50) {
    recs.push({ id: "low-lpvr", title: "Landing Page View Rate কম — Page Speed চেক করুন", body: `LPVR ${m.lpvr.toFixed(1)}% — ৫০% এর নিচে মানে click হচ্ছে কিন্তু page load হচ্ছে না। Page speed optimize করুন, AMP বা lightweight page ব্যবহার করুন।`, severity: "warning", metric: "LPVR", value: m.lpvr, color: "hsl(38 92% 50%)" });
  }
  
  if (m.roas >= 3) {
    recs.push({ id: "scale-opp", title: "🚀 Scale করার সুযোগ!", body: `ROAS ${m.roas.toFixed(2)}× — excellent! Increase budget 20%, wait 3 days, then check again. Total spend $${Math.round(m.totalSpend).toLocaleString()} → $${Math.round(m.totalSpend * 1.2).toLocaleString()}.`, severity: "positive", metric: "ROAS", value: m.roas, color: "hsl(152 60% 40%)" });
  }
  
  if (m.ctrLink >= 2) {
    recs.push({ id: "good-ctr", title: "✅ CTR Excellent", body: `CTR ${m.ctrLink.toFixed(2)}% — creative ভালো কাজ করছে। Post ID ব্যবহার করে social proof stack করুন।`, severity: "positive", metric: "CTR", value: m.ctrLink, color: "hsl(152 60% 40%)" });
  }

  if (m.lpvr >= 70) {
    recs.push({ id: "good-lpvr", title: "✅ Landing Page View Rate ভালো", body: `LPVR ${m.lpvr.toFixed(1)}% — page speed ভালো, user experience smooth।`, severity: "positive", metric: "LPVR", value: m.lpvr, color: "hsl(152 60% 40%)" });
  }
  
  if (m.adSetCount > 5) {
    recs.push({ id: "many-adsets", title: "Auction Overlap হতে পারে", body: `${m.adSetCount}টা active ad set আছে — নিজেই নিজের সাথে compete হচ্ছে। Overlapping গুলো merge করুন।`, severity: "warning", metric: "Ad Sets", value: m.adSetCount, color: "hsl(38 92% 50%)" });
  }
  
  if (m.totalConversions === 0 && m.totalSpend > 500) {
    recs.push({ id: "no-conv", title: "কোনো Conversion নেই!", body: `$${Math.round(m.totalSpend).toLocaleString()} spent but no conversions. Check Pixel events — go to Events Manager and run Test Events.`, severity: "critical", metric: "Conversions", value: 0, color: "hsl(0 72% 51%)" });
  }
  
  if (m.cpm > 200 && m.ctrLink >= 1.5) {
    recs.push({ id: "cpm-ctr-mismatch", title: "CPM বেশি কিন্তু CTR ভালো — Audience expansion দরকার", body: `CPM $${Math.round(m.cpm)} বেশি কিন্তু CTR ${m.ctrLink.toFixed(2)}% ভালো — creative strong, audience ছোট। Lookalike বা Broad targeting ট্রাই করুন।`, severity: "warning", metric: "CPM", value: m.cpm, color: "hsl(280 60% 55%)" });
  }
  
  const order = { critical: 0, warning: 1, positive: 2 };
  recs.sort((a, b) => order[a.severity] - order[b.severity]);
  
  if (recs.length === 0) {
    recs.push({ id: "all-good", title: "✅ সব মেট্রিক্স ভালো আছে!", body: "আপনার ad performance healthy। Best performing ad set গুলোতে budget বাড়ানোর কথা ভাবুন।", severity: "positive", color: "hsl(152 60% 40%)" });
  }
  
  return recs;
}

function deriveAutoSignals(rows: any[], metrics: CROMetrics): AutoSignals {
  const signals = { ...EMPTY_SIGNALS };
  if (!rows.length) return signals;

  // Pixel status: based on conversion count
  const totalConv = metrics.totalConversions;
  if (totalConv >= 50) {
    signals.pixelStatus = "green";
    signals.pixelDisplay = `Firing — ${totalConv} conversions tracked`;
  } else if (totalConv > 0) {
    signals.pixelStatus = "amber";
    signals.pixelDisplay = `Partial — only ${totalConv} conversions (need 50+)`;
  } else {
    signals.pixelStatus = "red";
    signals.pixelDisplay = "No conversions detected";
  }
  signals.hasConversions = totalConv > 0;

  // Learning phase: from effective_status
  const statuses = new Set<string>();
  for (const r of rows) {
    if (r.effective_status) statuses.add(r.effective_status.toUpperCase());
  }
  if (statuses.has("CAMPAIGN_PAUSED") || statuses.has("ADSET_PAUSED") || statuses.has("PAUSED")) {
    // check if any are active
  }
  if (statuses.has("IN_LEARNING") || statuses.has("LEARNING")) {
    signals.learningPhase = "amber";
    signals.learningDisplay = "Active — some ad sets still learning";
  } else if (statuses.has("LEARNING_LIMITED")) {
    signals.learningPhase = "red";
    signals.learningDisplay = "Limited — not enough conversions to optimize";
  } else if (statuses.has("ACTIVE")) {
    signals.learningPhase = "green";
    signals.learningDisplay = "Completed — delivery optimized";
  } else {
    signals.learningPhase = "amber";
    signals.learningDisplay = `Status: ${Array.from(statuses).slice(0, 2).join(", ")}`;
  }

  // CAPI: check ad_connections table (done separately)
  // Audience overlap estimate: if avg frequency > 3 across multiple ad sets
  signals.frequency = metrics.frequency;
  signals.activeAdSets = metrics.adSetCount;
  if (metrics.adSetCount > 3 && metrics.frequency > 2.5) {
    signals.audienceOverlapEstimate = Math.min(80, Math.round((metrics.frequency - 1) * 20));
  } else if (metrics.adSetCount > 1) {
    signals.audienceOverlapEstimate = Math.min(50, Math.round(metrics.frequency * 8));
  }

  // LPVR
  signals.lpvr = metrics.lpvr;
  if (metrics.lpvr === 0) {
    signals.lpvrStatus = "red";
    signals.lpvrDisplay = "No data";
  } else if (metrics.lpvr >= 70) {
    signals.lpvrStatus = "green";
    signals.lpvrDisplay = `${metrics.lpvr.toFixed(1)}% — Excellent`;
  } else if (metrics.lpvr >= 50) {
    signals.lpvrStatus = "amber";
    signals.lpvrDisplay = `${metrics.lpvr.toFixed(1)}% — Needs improvement`;
  } else {
    signals.lpvrStatus = "red";
    signals.lpvrDisplay = `${metrics.lpvr.toFixed(1)}% — Page speed issue`;
  }

  return signals;
}

export function useCROData(): CROData & { refetch: () => void } {
  const { from, to } = useDateRange();
  const [metrics, setMetrics] = useState<CROMetrics>(EMPTY);
  const [campaignData, setCampaignData] = useState<CROCampaignData[]>([]);
  const [dayData, setDayData] = useState<CRODayData[]>([]);
  const [autoSignals, setAutoSignals] = useState<AutoSignals>(EMPTY_SIGNALS);
  const [loading, setLoading] = useState(true);
  const [hasData, setHasData] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const refetch = () => setRefreshKey(k => k + 1);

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

      // Fetch ad_metrics and ad_connections in parallel
      const [metricsRes, connRes] = await Promise.all([
        supabase
          .from("ad_metrics")
          .select("*")
          .eq("workspace_id", wsId)
          .eq("level", "campaign")
          .gte("date", fromStr)
          .lte("date", toStr)
          .order("date", { ascending: false })
          .limit(1000),
        supabase
          .from("ad_connections")
          .select("platform")
          .eq("workspace_id", wsId)
          .limit(1),
      ]);

      const rows = metricsRes.data;

      if (cancelled) return;
      if (!rows || rows.length === 0) {
        setMetrics(EMPTY);
        setCampaignData([]);
        setDayData([]);
        setAutoSignals(EMPTY_SIGNALS);
        setHasData(false);
        setLoading(false);
        return;
      }

      setHasData(true);

      let totalSpend = 0, totalRevenue = 0, totalImpressions = 0,
          totalClicks = 0, totalConversions = 0;
      let totalReach = 0;
      let totalThruPlay = 0, total3sViews = 0;
      let totalLpv = 0, totalLinkClicks = 0, totalLpvLinkClicks = 0;

      const campaignMap = new Map<string, {
        spend: number; revenue: number; impressions: number;
        clicks: number; reach: number;
        thruPlay: number; views3s: number;
      }>();
      const adSetIds = new Set<string>();
      const dayMap = new Map<string, { spend: number; revenue: number }>();

      for (const r of rows) {
        const spend = Number(r.spend) || 0;
        const revenue = Number(r.revenue) || 0;
        const impressions = Number(r.impressions) || 0;
        const clicks = Number(r.clicks) || 0;
        const conversions = Number(r.conversions) || 0;

        totalSpend += spend;
        totalRevenue += revenue;
        totalImpressions += impressions;
        totalClicks += clicks;
        totalConversions += conversions;

        const raw = r.meta_raw as any;
        const reach = extractMetaNumber(raw, "reach");
        totalReach += reach;

        // Video metrics (Meta-aligned)
        const video = extractVideoMetrics(raw);
        totalThruPlay += video.thruPlay;
        total3sViews += video.views3s;

        // Inline link clicks (Meta CTR-Link uses inline_link_clicks / impressions)
        const inlineLinkClicks = extractMetaNumber(raw, "inline_link_clicks");
        const linkClicks = extractActionValue(raw, "link_click");
        const lpv = extractActionValue(raw, "landing_page_view");
        totalLpv += lpv;
        totalLinkClicks += inlineLinkClicks || linkClicks;
        // Meta UI's LPVR uses link_click action as denominator (not inline_link_clicks)
        totalLpvLinkClicks += linkClicks;

        if (r.ad_set_id) adSetIds.add(r.ad_set_id);

        const campName = r.campaign_name || r.campaign_id || "Unknown";
        const existing = campaignMap.get(campName) || {
          spend: 0, revenue: 0, impressions: 0, clicks: 0,
          reach: 0, thruPlay: 0, views3s: 0,
        };
        existing.spend += spend;
        existing.revenue += revenue;
        existing.impressions += impressions;
        existing.clicks += clicks;
        existing.reach += reach;
        existing.thruPlay += video.thruPlay;
        existing.views3s += video.views3s;
        campaignMap.set(campName, existing);

        const dayKey = r.date;
        const dayExisting = dayMap.get(dayKey) || { spend: 0, revenue: 0 };
        dayExisting.spend += spend;
        dayExisting.revenue += revenue;
        dayMap.set(dayKey, dayExisting);
      }

      const cpm = totalImpressions > 0 ? (totalSpend / totalImpressions) * 1000 : 0;
      // Meta CTR (Link) = inline link clicks / impressions × 100
      const ctrLink = totalImpressions > 0 ? (totalLinkClicks / totalImpressions) * 100 : 0;
      const roas = totalSpend > 0 ? totalRevenue / totalSpend : 0;
      // Meta Frequency = impressions / reach (overall, not avg)
      const frequency = totalReach > 0 ? totalImpressions / totalReach : 0;
      // Hook Rate = 3s video plays / impressions × 100
      const hookRate = totalImpressions > 0 ? (total3sViews / totalImpressions) * 100 : 0;
      // Hold Rate = ThruPlays / impressions × 100
      const holdRate = totalImpressions > 0 ? (totalThruPlay / totalImpressions) * 100 : 0;
      const lpvr = totalLpvLinkClicks > 0 ? (totalLpv / totalLpvLinkClicks) * 100 : 0;

      const newMetrics: CROMetrics = {
        cpm, hookRate, holdRate, ctrLink, frequency, roas, lpvr,
        totalSpend, totalRevenue, totalImpressions, totalClicks, totalConversions,
        campaignCount: campaignMap.size,
        adSetCount: adSetIds.size,
      };
      setMetrics(newMetrics);

      // Auto signals
      const derived = deriveAutoSignals(rows, newMetrics);
      derived.capiConnected = !!(connRes.data && connRes.data.length > 0);
      setAutoSignals(derived);

      // Campaign data for charts
      const campData: CROCampaignData[] = Array.from(campaignMap.entries())
        .map(([name, d]) => ({
          name: name.length > 20 ? name.slice(0, 18) + "…" : name,
          cpm: d.impressions > 0 ? Number(((d.spend / d.impressions) * 1000).toFixed(0)) : 0,
          hookRate: d.impressions > 0 ? Number(((d.views3s / d.impressions) * 100).toFixed(1)) : 0,
          ctr: d.impressions > 0 ? Number(((d.clicks / d.impressions) * 100).toFixed(2)) : 0,
          roas: d.spend > 0 ? Number((d.revenue / d.spend).toFixed(2)) : 0,
          spend: d.spend,
          frequency: d.reach > 0 ? Number((d.impressions / d.reach).toFixed(1)) : 0,
        }))
        .sort((a, b) => b.spend - a.spend)
        .slice(0, 8);
      setCampaignData(campData);

      // Day data for trend chart
      const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const sortedDays = Array.from(dayMap.entries()).sort(([a], [b]) => a.localeCompare(b));
      const days: CRODayData[] = sortedDays.map(([date, d]) => ({
        day: `${dayNames[new Date(date + "T00:00:00").getDay()]} ${date.slice(5)}`,
        roas: d.spend > 0 ? Number((d.revenue / d.spend).toFixed(2)) : 0,
        spend: Number(d.spend.toFixed(0)),
      }));
      setDayData(days);

      setLoading(false);
    }

    fetchData();
    return () => { cancelled = true; };
  }, [fromStr, toStr, refreshKey]);

  const recommendations = generateRecommendations(metrics, campaignData);

  return { metrics, campaignData, dayData, recommendations, autoSignals, loading, hasData, refetch };
}
