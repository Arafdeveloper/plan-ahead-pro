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

export interface CROData {
  metrics: CROMetrics;
  campaignData: CROCampaignData[];
  dayData: CRODayData[];
  recommendations: CRORecommendation[];
  loading: boolean;
  hasData: boolean;
}

const EMPTY: CROMetrics = {
  cpm: 0, hookRate: 0, holdRate: 0, ctrLink: 0,
  frequency: 0, roas: 0, totalSpend: 0, totalRevenue: 0,
  totalImpressions: 0, totalClicks: 0, totalConversions: 0,
  campaignCount: 0, adSetCount: 0,
};

function extractMetaNumber(raw: any, key: string): number {
  if (!raw) return 0;
  const val = raw[key];
  if (typeof val === "number") return val;
  if (typeof val === "string") return parseFloat(val) || 0;
  return 0;
}

function extractVideoMetrics(raw: any): { thruPlay: number; views3s: number; impressions: number } {
  if (!raw) return { thruPlay: 0, views3s: 0, impressions: 0 };
  
  let thruPlay = 0;
  let views3s = 0;
  
  // video_thruplay_watched_actions or video_30_sec_watched_actions
  const thruPlayActions = raw.video_thruplay_watched_actions;
  if (Array.isArray(thruPlayActions)) {
    for (const a of thruPlayActions) {
      if (a.action_type === "video_view") thruPlay += Number(a.value) || 0;
    }
  }
  
  // video_p25_watched_actions as proxy for 3s views
  const p25Actions = raw.video_p25_watched_actions;
  if (Array.isArray(p25Actions)) {
    for (const a of p25Actions) {
      if (a.action_type === "video_view") views3s += Number(a.value) || 0;
    }
  }
  
  // Also check direct fields
  if (!views3s) views3s = extractMetaNumber(raw, "video_play_actions_count");
  if (!thruPlay) thruPlay = extractMetaNumber(raw, "video_thruplay_watched");
  
  return { thruPlay, views3s, impressions: extractMetaNumber(raw, "impressions") };
}

function generateRecommendations(m: CROMetrics, campaigns: CROCampaignData[]): CRORecommendation[] {
  const recs: CRORecommendation[] = [];
  
  if (m.totalSpend === 0) return recs;
  
  // Critical: Low ROAS
  if (m.roas > 0 && m.roas < 1.5) {
    recs.push({
      id: "low-roas",
      title: "ROAS সংকটে — ক্যাম্পেইন রিভিউ দরকার",
      body: `আপনার ROAS মাত্র ${m.roas.toFixed(2)}× — প্রতি ১ টাকা spend এ ${m.roas.toFixed(2)} টাকা return পাচ্ছেন। Low performer ad set গুলো pause করুন এবং budget reallocate করুন।`,
      severity: "critical",
      metric: "ROAS",
      value: m.roas,
      color: "hsl(0 72% 51%)",
    });
  }
  
  // Critical: Very high CPM
  if (m.cpm > 300) {
    recs.push({
      id: "high-cpm",
      title: "Audience Saturated — CPM অনেক বেশি",
      body: `CPM ৳${Math.round(m.cpm)} — ৳300+ মানে audience exhausted। Broad targeting ট্রাই করুন, interest targeting বাদ দিন। Bangla copy + Broad = best combo।`,
      severity: "critical",
      metric: "CPM",
      value: m.cpm,
      color: "hsl(0 72% 51%)",
    });
  }
  
  // Warning: High frequency
  if (m.frequency > 3) {
    recs.push({
      id: "high-freq",
      title: "Creative Fatigue — Frequency অনেক বেশি",
      body: `Frequency ${m.frequency.toFixed(1)} — প্রতি user গড়ে ${m.frequency.toFixed(1)} বার ad দেখছে। নতুন creative রোটেট করুন বা audience expand করুন।`,
      severity: "warning",
      metric: "Frequency",
      value: m.frequency,
      color: "hsl(38 92% 50%)",
    });
  } else if (m.frequency > 2.5) {
    recs.push({
      id: "freq-warning",
      title: "Frequency সতর্কতা",
      body: `Frequency ${m.frequency.toFixed(1)} — 2.5 ছাড়িয়ে গেছে। শীঘ্রই creative refresh দরকার হবে।`,
      severity: "warning",
      metric: "Frequency",
      value: m.frequency,
      color: "hsl(38 92% 50%)",
    });
  }
  
  // Warning: Low CTR
  if (m.ctrLink < 1 && m.ctrLink > 0) {
    recs.push({
      id: "low-ctr",
      title: "CTR কম — Hook বা Creative সমস্যা",
      body: `CTR মাত্র ${m.ctrLink.toFixed(2)}% — ${m.cpm > 200 ? "CPM বেশি + CTR কম মানে creative issue, audience না।" : ""} নতুন hook টেস্ট করুন, 3-2-2 method ব্যবহার করুন।`,
      severity: "warning",
      metric: "CTR",
      value: m.ctrLink,
      color: "hsl(38 92% 50%)",
    });
  }
  
  // Warning: Low Hook Rate
  if (m.hookRate > 0 && m.hookRate < 25) {
    recs.push({
      id: "low-hook",
      title: "Hook Rate কম — প্রথম ৩ সেকেন্ড ধরতে পারছে না",
      body: `Hook Rate ${m.hookRate.toFixed(1)}% — ৩০%+ টার্গেট করুন। প্রথম ৩ সেকেন্ডে strong visual hook দিন। Text overlay + motion = better hooks।`,
      severity: "warning",
      metric: "Hook Rate",
      value: m.hookRate,
      color: "hsl(38 92% 50%)",
    });
  }
  
  // Warning: Low Hold Rate
  if (m.holdRate > 0 && m.holdRate < 20) {
    recs.push({
      id: "low-hold",
      title: "Hold Rate কম — ভিডিও body তে viewer হারাচ্ছেন",
      body: `Hold Rate ${m.holdRate.toFixed(1)}% — viewer hook এর পরেই চলে যাচ্ছে। ৫ সেকেন্ডের মধ্যে offer/value দেখান।`,
      severity: "warning",
      metric: "Hold Rate",
      value: m.holdRate,
      color: "hsl(38 92% 50%)",
    });
  }
  
  // Positive: Scale opportunity
  if (m.roas >= 3) {
    recs.push({
      id: "scale-opp",
      title: "🚀 Scale করার সুযোগ!",
      body: `ROAS ${m.roas.toFixed(2)}× — খুবই ভালো! Budget ২০% বাড়ান, ৩ দিন wait করুন, তারপর আবার check করুন। মোট spend ৳${Math.round(m.totalSpend).toLocaleString()} থেকে ৳${Math.round(m.totalSpend * 1.2).toLocaleString()} করুন।`,
      severity: "positive",
      metric: "ROAS",
      value: m.roas,
      color: "hsl(152 60% 40%)",
    });
  }
  
  // Positive: Good CTR
  if (m.ctrLink >= 2) {
    recs.push({
      id: "good-ctr",
      title: "✅ CTR Excellent",
      body: `CTR ${m.ctrLink.toFixed(2)}% — creative ভালো কাজ করছে। Post ID ব্যবহার করে social proof stack করুন — নতুন campaign এ এই ad এর like/comment আনুন।`,
      severity: "positive",
      metric: "CTR",
      value: m.ctrLink,
      color: "hsl(152 60% 40%)",
    });
  }
  
  // Multiple ad sets warning
  if (m.adSetCount > 5) {
    recs.push({
      id: "many-adsets",
      title: "Auction Overlap হতে পারে",
      body: `${m.adSetCount}টা active ad set আছে — নিজেই নিজের সাথে compete হচ্ছে। Ads Manager → Delivery → Auction Overlap চেক করুন এবং overlapping গুলো merge করুন।`,
      severity: "warning",
      metric: "Ad Sets",
      value: m.adSetCount,
      color: "hsl(38 92% 50%)",
    });
  }
  
  // No conversions but spending
  if (m.totalConversions === 0 && m.totalSpend > 500) {
    recs.push({
      id: "no-conv",
      title: "কোনো Conversion নেই!",
      body: `৳${Math.round(m.totalSpend).toLocaleString()} spend হয়েছে কিন্তু কোনো conversion আসেনি। Pixel events চেক করুন — Events Manager এ গিয়ে Test Events চালান।`,
      severity: "critical",
      metric: "Conversions",
      value: 0,
      color: "hsl(0 72% 51%)",
    });
  }
  
  // High CPM but good CTR = audience is fine, need scale
  if (m.cpm > 200 && m.ctrLink >= 1.5) {
    recs.push({
      id: "cpm-ctr-mismatch",
      title: "CPM বেশি কিন্তু CTR ভালো — Audience expansion দরকার",
      body: `CPM ৳${Math.round(m.cpm)} বেশি কিন্তু CTR ${m.ctrLink.toFixed(2)}% ভালো — creative strong, audience ছোট। Lookalike বা Broad targeting ট্রাই করুন।`,
      severity: "warning",
      metric: "CPM",
      value: m.cpm,
      color: "hsl(280 60% 55%)",
    });
  }
  
  // Sort: critical first, then warning, then positive
  const order = { critical: 0, warning: 1, positive: 2 };
  recs.sort((a, b) => order[a.severity] - order[b.severity]);
  
  // If no recommendations, add a positive one
  if (recs.length === 0) {
    recs.push({
      id: "all-good",
      title: "✅ সব মেট্রিক্স ভালো আছে!",
      body: "আপনার ad performance healthy। Best performing ad set গুলোতে budget বাড়ানোর কথা ভাবুন।",
      severity: "positive",
      color: "hsl(152 60% 40%)",
    });
  }
  
  return recs;
}

export function useCROData(): CROData {
  const { from, to } = useDateRange();
  const [metrics, setMetrics] = useState<CROMetrics>(EMPTY);
  const [campaignData, setCampaignData] = useState<CROCampaignData[]>([]);
  const [dayData, setDayData] = useState<CRODayData[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasData, setHasData] = useState(false);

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
        .gte("date", fromStr)
        .lte("date", toStr)
        .order("date", { ascending: false })
        .limit(1000);

      if (cancelled) return;
      if (!rows || rows.length === 0) {
        setMetrics(EMPTY);
        setCampaignData([]);
        setDayData([]);
        setHasData(false);
        setLoading(false);
        return;
      }

      setHasData(true);

      let totalSpend = 0, totalRevenue = 0, totalImpressions = 0,
          totalClicks = 0, totalConversions = 0;
      let totalFrequency = 0, freqCount = 0;
      let totalThruPlay = 0, total3sViews = 0, totalVideoImpressions = 0;

      const campaignMap = new Map<string, {
        spend: number; revenue: number; impressions: number;
        clicks: number; frequency: number; freqCount: number;
        thruPlay: number; views3s: number; videoImps: number;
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

        // Frequency from meta_raw
        const raw = r.meta_raw as any;
        const freq = extractMetaNumber(raw, "frequency");
        if (freq > 0) { totalFrequency += freq; freqCount++; }

        // Video metrics
        const video = extractVideoMetrics(raw);
        totalThruPlay += video.thruPlay;
        total3sViews += video.views3s;
        if (video.views3s > 0) totalVideoImpressions += impressions;

        // Ad set tracking
        if (r.ad_set_id) adSetIds.add(r.ad_set_id);

        // Campaign aggregation
        const campName = r.campaign_name || r.campaign_id || "Unknown";
        const existing = campaignMap.get(campName) || {
          spend: 0, revenue: 0, impressions: 0, clicks: 0,
          frequency: 0, freqCount: 0, thruPlay: 0, views3s: 0, videoImps: 0,
        };
        existing.spend += spend;
        existing.revenue += revenue;
        existing.impressions += impressions;
        existing.clicks += clicks;
        if (freq > 0) { existing.frequency += freq; existing.freqCount++; }
        existing.thruPlay += video.thruPlay;
        existing.views3s += video.views3s;
        if (video.views3s > 0) existing.videoImps += impressions;
        campaignMap.set(campName, existing);

        // Day aggregation
        const dayKey = r.date;
        const dayExisting = dayMap.get(dayKey) || { spend: 0, revenue: 0 };
        dayExisting.spend += spend;
        dayExisting.revenue += revenue;
        dayMap.set(dayKey, dayExisting);
      }

      const cpm = totalImpressions > 0 ? (totalSpend / totalImpressions) * 1000 : 0;
      const ctrLink = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;
      const roas = totalSpend > 0 ? totalRevenue / totalSpend : 0;
      const frequency = freqCount > 0 ? totalFrequency / freqCount : 0;
      const hookRate = totalVideoImpressions > 0 ? (total3sViews / totalVideoImpressions) * 100 : 0;
      const holdRate = total3sViews > 0 ? (totalThruPlay / total3sViews) * 100 : 0;

      const newMetrics: CROMetrics = {
        cpm, hookRate, holdRate, ctrLink, frequency, roas,
        totalSpend, totalRevenue, totalImpressions, totalClicks, totalConversions,
        campaignCount: campaignMap.size,
        adSetCount: adSetIds.size,
      };
      setMetrics(newMetrics);

      // Campaign data for charts
      const campData: CROCampaignData[] = Array.from(campaignMap.entries())
        .map(([name, d]) => ({
          name: name.length > 20 ? name.slice(0, 18) + "…" : name,
          cpm: d.impressions > 0 ? Number(((d.spend / d.impressions) * 1000).toFixed(0)) : 0,
          hookRate: d.videoImps > 0 ? Number(((d.views3s / d.videoImps) * 100).toFixed(1)) : 0,
          ctr: d.impressions > 0 ? Number(((d.clicks / d.impressions) * 100).toFixed(2)) : 0,
          roas: d.spend > 0 ? Number((d.revenue / d.spend).toFixed(2)) : 0,
          spend: d.spend,
          frequency: d.freqCount > 0 ? Number((d.frequency / d.freqCount).toFixed(1)) : 0,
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
  }, [fromStr, toStr]);

  const recommendations = generateRecommendations(metrics, campaignData);

  return { metrics, campaignData, dayData, recommendations, loading, hasData };
}
