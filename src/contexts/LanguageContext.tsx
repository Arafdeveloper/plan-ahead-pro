import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

type Lang = "en" | "bn";

const translations = {
  en: {
    dashboard: "Dashboard",
    sales: "Sales",
    leads: "Leads",
    engagement: "Engagement",
    awareness: "Awareness",
    traffic: "Traffic",
    totalSaleAmount: "Total Sale Amount",
    netProfit: "Net Profit",
    profitMargin: "Profit Margin",
    adSpend: "Ad Spend",
    costPerOrder: "Cost Per Order",
    whatsappLeads: "WhatsApp Leads",
    costPerLead: "Cost Per Lead",
    roas: "ROAS",
    cancelRate: "Cancel Rate",
    deliveryCharge: "Delivery Charge",
    returnRate: "Return Rate",
    damageRate: "Damage Rate",
    adCostPerOrder: "Ad Cost (per order)",
    salePrice: "Sale Price (per order)",
    today: "Today",
    last7Days: "Last 7 days",
    last14Days: "Last 14 days",
    last30Days: "Last 30 days",
    last90Days: "Last 90 days",
    thisMonth: "This Month",
    onTrack: "On Track",
    atRisk: "At Risk",
    behind: "Behind",
    campaign: "Campaign",
    amountSpent: "Amount Spent",
    results: "Results",
    reach: "Reach",
    impressions: "Impressions",
    frequency: "Frequency",
    linkClicks: "Link Clicks",
    save: "Save",
    cancel: "Cancel",
    settings: "Settings",
    syncNow: "Sync Now",
    lastSynced: "Last Synced",
    goals: "Goals",
    addGoal: "Add Goal",
    monthly: "Monthly",
    weekly: "Weekly",
    daily: "Daily",
    profitCalculator: "Profit Calculator",
    profitBreakdown: "Profit Breakdown",
    totalLeads: "Total Leads",
    messageLeads: "Message Leads",
    formLeads: "Form Leads",
    bestCplCampaign: "Best CPL Campaign",
    totalEngagements: "Total Engagements",
    pageLikes: "Page Likes",
    comments: "Comments",
    shares: "Shares",
    costPerEngagement: "Cost/Engagement",
    cpm: "CPM",
    uniqueReach: "Unique Reach",
    adRecallRate: "Ad Recall Rate",
    landingPageViews: "Landing Page Views",
    lpvRate: "LPV Rate",
    cpc: "CPC",
    costPerLpv: "Cost per LPV",
    outboundClicks: "Outbound Clicks",
    aiSummary: "Today's AI Summary",
    recentActivity: "Recent Activity",
    topCampaigns: "Top Campaigns",
    aiSignals: "AI Signals",
    quickStats: "Quick Stats",
    activeCampaigns: "Active campaigns",
    scaling: "Scaling",
    needAttention: "Need attention",
    profitPerOrder: "Profit Per Order",
    cancelLoss: "Cancel Loss",
    deliveryCost: "Delivery Cost",
    returnLoss: "Return Loss",
    adCost: "Ad Cost",
    damageLoss: "Damage Loss",
    noGoals: "No goals set. Click \"Add Goal\" to create one.",
    current: "Current",
    remaining: "Remaining",
    goalMetric: "Goal Metric",
    targetValue: "Target Value",
    revenueVsAdSpend: "Revenue vs Ad Spend",
    ordersBreakdown: "Orders Breakdown",
    profitMarginTrend: "Profit Margin Trend",
    leadSources: "Lead Sources",
    cplTrend: "CPL Trend",
    myTargetCpl: "My Target CPL",
    dailyEngagementTrend: "Daily Engagement Trend",
    engagementBreakdown: "Engagement Breakdown",
    cpeOverTime: "CPE Over Time",
    reachTrend: "Reach Trend",
    impressionsVsReach: "Impressions vs Reach",
    frequencyOverTime: "Frequency Over Time",
    cpmOverTime: "CPM Over Time",
    adFatigueRisk: "Ad Fatigue Risk",
    dailyTraffic: "Daily Traffic",
    lpvRateTrend: "LPV Rate Trend",
    cpcOverTime: "CPC Over Time",
    trafficFunnel: "Traffic Funnel",
    lpvRateHealth: "LPV Rate Health",
    confirmedOrders: "Confirmed Orders",
    cancelled: "Cancelled",
    pending: "Pending",
    excellent: "Excellent",
    good: "Good",
    needsOptimization: "Needs optimization",
    landingPageIssue: "Landing page issue",
    menu: "Menu",
    orders: "Orders",
    cro: "CRO",
    aiInsights: "AI Insights",
    team: "Team",
    signalRules: "Signal Rules",
    ads: "Ads",
    socialLeads: "Social Leads",
    below: "Below",
    above: "Above",
    near: "Near",
    target: "target",
    auto: "auto",
    topAction: "Top action",
    confirmed: "Confirmed",
    revenue: "Revenue",
  },
  bn: {
    dashboard: "ড্যাশবোর্ড",
    sales: "বিক্রয়",
    leads: "লিড",
    engagement: "এনগেজমেন্ট",
    awareness: "সচেতনতা",
    traffic: "ট্রাফিক",
    totalSaleAmount: "মোট বিক্রয়",
    netProfit: "নিট মুনাফা",
    profitMargin: "মুনাফার হার",
    adSpend: "বিজ্ঞাপন খরচ",
    costPerOrder: "অর্ডার প্রতি খরচ",
    whatsappLeads: "হোয়াটসঅ্যাপ লিড",
    costPerLead: "লিড প্রতি খরচ",
    roas: "রোয়াস",
    cancelRate: "বাতিলের হার",
    deliveryCharge: "ডেলিভারি চার্জ",
    returnRate: "রিটার্নের হার",
    damageRate: "ক্ষতির হার",
    adCostPerOrder: "বিজ্ঞাপন খরচ (প্রতি অর্ডার)",
    salePrice: "বিক্রয় মূল্য (প্রতি অর্ডার)",
    today: "আজ",
    last7Days: "গত ৭ দিন",
    last14Days: "গত ১৪ দিন",
    last30Days: "গত ৩০ দিন",
    last90Days: "গত ৯০ দিন",
    thisMonth: "এই মাস",
    onTrack: "সঠিক পথে",
    atRisk: "ঝুঁকিতে",
    behind: "পিছিয়ে",
    campaign: "ক্যাম্পেইন",
    amountSpent: "খরচ হয়েছে",
    results: "ফলাফল",
    reach: "রিচ",
    impressions: "ইম্প্রেশন",
    frequency: "ফ্রিকোয়েন্সি",
    linkClicks: "লিংক ক্লিক",
    save: "সংরক্ষণ",
    cancel: "বাতিল",
    settings: "সেটিংস",
    syncNow: "এখনই সিঙ্ক",
    lastSynced: "সর্বশেষ সিঙ্ক",
    goals: "লক্ষ্য",
    addGoal: "লক্ষ্য যোগ করুন",
    monthly: "মাসিক",
    weekly: "সাপ্তাহিক",
    daily: "দৈনিক",
    profitCalculator: "মুনাফা ক্যালকুলেটর",
    profitBreakdown: "মুনাফার বিশ্লেষণ",
    totalLeads: "মোট লিড",
    messageLeads: "মেসেজ লিড",
    formLeads: "ফর্ম লিড",
    bestCplCampaign: "সেরা CPL ক্যাম্পেইন",
    totalEngagements: "মোট এনগেজমেন্ট",
    pageLikes: "পেজ লাইক",
    comments: "মন্তব্য",
    shares: "শেয়ার",
    costPerEngagement: "এনগেজমেন্ট প্রতি খরচ",
    cpm: "সিপিএম",
    uniqueReach: "ইউনিক রিচ",
    adRecallRate: "বিজ্ঞাপন স্মরণ হার",
    landingPageViews: "ল্যান্ডিং পেজ ভিউ",
    lpvRate: "এলপিভি রেট",
    cpc: "সিপিসি",
    costPerLpv: "এলপিভি প্রতি খরচ",
    outboundClicks: "আউটবাউন্ড ক্লিক",
    aiSummary: "আজকের AI সারসংক্ষেপ",
    recentActivity: "সাম্প্রতিক কার্যকলাপ",
    topCampaigns: "শীর্ষ ক্যাম্পেইন",
    aiSignals: "AI সংকেত",
    quickStats: "দ্রুত পরিসংখ্যান",
    activeCampaigns: "সক্রিয় ক্যাম্পেইন",
    scaling: "স্কেলিং",
    needAttention: "মনোযোগ দরকার",
    profitPerOrder: "অর্ডার প্রতি মুনাফা",
    cancelLoss: "বাতিল ক্ষতি",
    deliveryCost: "ডেলিভারি খরচ",
    returnLoss: "রিটার্ন ক্ষতি",
    adCost: "বিজ্ঞাপন খরচ",
    damageLoss: "ক্ষতিপূরণ",
    noGoals: "কোনো লক্ষ্য নেই। \"লক্ষ্য যোগ করুন\" ক্লিক করুন।",
    current: "বর্তমান",
    remaining: "বাকি",
    goalMetric: "লক্ষ্য মেট্রিক",
    targetValue: "লক্ষ্য মান",
    revenueVsAdSpend: "রেভিনিউ বনাম বিজ্ঞাপন খরচ",
    ordersBreakdown: "অর্ডার বিশ্লেষণ",
    profitMarginTrend: "মুনাফার হার প্রবণতা",
    leadSources: "লিড উৎস",
    cplTrend: "CPL প্রবণতা",
    myTargetCpl: "আমার টার্গেট CPL",
    dailyEngagementTrend: "দৈনিক এনগেজমেন্ট প্রবণতা",
    engagementBreakdown: "এনগেজমেন্ট বিশ্লেষণ",
    cpeOverTime: "CPE সময়ের সাথে",
    reachTrend: "রিচ প্রবণতা",
    impressionsVsReach: "ইম্প্রেশন বনাম রিচ",
    frequencyOverTime: "ফ্রিকোয়েন্সি সময়ের সাথে",
    cpmOverTime: "CPM সময়ের সাথে",
    adFatigueRisk: "বিজ্ঞাপন ক্লান্তি ঝুঁকি",
    dailyTraffic: "দৈনিক ট্রাফিক",
    lpvRateTrend: "LPV রেট প্রবণতা",
    cpcOverTime: "CPC সময়ের সাথে",
    trafficFunnel: "ট্রাফিক ফানেল",
    lpvRateHealth: "LPV রেট স্বাস্থ্য",
    confirmedOrders: "নিশ্চিত অর্ডার",
    cancelled: "বাতিল",
    pending: "মুলতুবি",
    excellent: "চমৎকার",
    good: "ভালো",
    needsOptimization: "অপ্টিমাইজেশন দরকার",
    landingPageIssue: "ল্যান্ডিং পেজ সমস্যা",
    menu: "মেনু",
    orders: "অর্ডার",
    cro: "সিআরও",
    aiInsights: "AI ইনসাইট",
    team: "টিম",
    signalRules: "সিগন্যাল রুলস",
    ads: "বিজ্ঞাপন",
    socialLeads: "সোশ্যাল লিড",
    below: "নিচে",
    above: "উপরে",
    near: "কাছে",
    target: "টার্গেট",
    auto: "স্বয়ংক্রিয়",
    topAction: "শীর্ষ কার্যক্রম",
    confirmed: "নিশ্চিত",
    revenue: "রেভিনিউ",
  },
} as const;

export type TranslationKey = keyof typeof translations.en;

const EXCHANGE_RATE = 125;

interface LanguageContextType {
  lang: Lang;
  toggleLang: () => void;
  t: (key: TranslationKey) => string;
  formatCurrency: (amountInBDT: number) => string;
  currencySymbol: string;
}

const LanguageContext = createContext<LanguageContextType | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => {
    const saved = localStorage.getItem("adliq_lang");
    return (saved === "bn" ? "bn" : "en") as Lang;
  });

  const toggleLang = useCallback(() => {
    setLang(prev => {
      const next = prev === "en" ? "bn" : "en";
      localStorage.setItem("adliq_lang", next);
      return next;
    });
  }, []);

  const t = useCallback((key: TranslationKey) => {
    return translations[lang][key] || translations.en[key] || key;
  }, [lang]);

  const formatCurrency = useCallback((amountInBDT: number) => {
    if (lang === "en") {
      const usd = amountInBDT / EXCHANGE_RATE;
      return "$" + usd.toLocaleString("en-US", { maximumFractionDigits: 2, minimumFractionDigits: 0 });
    }
    return "৳" + amountInBDT.toLocaleString("en-IN", { maximumFractionDigits: 0 });
  }, [lang]);

  const currencySymbol = lang === "en" ? "$" : "৳";

  return (
    <LanguageContext.Provider value={{ lang, toggleLang, t, formatCurrency, currencySymbol }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
