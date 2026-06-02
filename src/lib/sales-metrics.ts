import {
  Wallet, Eye, Repeat, MousePointerClick, DollarSign, Activity, Gauge,
  Target as TargetIcon, Package, ShoppingCart, TrendingUp, Percent, type LucideIcon,
} from "lucide-react";
import type { TabMetrics } from "@/hooks/useGoalBasedDashboard";

type Theme = "cyan" | "blue" | "green" | "purple" | "pink" | "amber" | "teal";

export interface MetricHelpers {
  t: (k: any) => string;
  fmt: (n: number) => string;
  fmtCompact: (n: number) => string;
  currencySymbol: string;
}

export interface MetricDef {
  key: string;
  labelKey: string; // i18n key
  labelOverride?: string;
  icon: LucideIcon;
  theme: Theme;
  iconLabel: (h: MetricHelpers) => string;
  compute: (m: TabMetrics, h: MetricHelpers) => {
    value: string;
    subtitle: string;
    progressPercent: number;
  };
}

const totalResultsOf = (m: TabMetrics) => m.ordersCreated + m.websitePurchases;

export const SALES_METRICS: MetricDef[] = [
  {
    key: "total_spend",
    labelKey: "totalSpend",
    icon: Wallet,
    theme: "cyan",
    iconLabel: (h) => h.currencySymbol,
    compute: (m, h) => ({
      value: h.fmt(m.totalSpend),
      subtitle: `${m.campaignCount} ${h.t("campaignsLabel")}`,
      progressPercent: 70,
    }),
  },
  {
    key: "total_reach",
    labelKey: "totalReach",
    icon: Eye,
    theme: "blue",
    iconLabel: () => "R",
    compute: (m, h) => ({
      value: h.fmtCompact(m.reach),
      subtitle: `${h.fmtCompact(m.totalImpressions)} ${h.t("impressionsLabel")}`,
      progressPercent: 65,
    }),
  },
  {
    key: "roas",
    labelKey: "avgRoas",
    icon: Repeat,
    theme: "green",
    iconLabel: () => "R",
    compute: (m, h) => ({
      value: `${m.avgRoas.toFixed(2)}x`,
      subtitle: h.t("targetRoas"),
      progressPercent: Math.min(m.avgRoas * 20, 100),
    }),
  },
  {
    key: "ctr",
    labelKey: "avgCtr",
    icon: MousePointerClick,
    theme: "green",
    iconLabel: () => "%",
    compute: (m, h) => {
      const ctr = m.totalImpressions > 0 ? (m.totalClicks / m.totalImpressions) * 100 : 0;
      return {
        value: `${ctr.toFixed(2)}%`,
        subtitle: h.t("benchmarkCtr"),
        progressPercent: Math.min(ctr * 15, 100),
      };
    },
  },
  {
    key: "cpc",
    labelKey: "avgCpc",
    icon: DollarSign,
    theme: "purple",
    iconLabel: (h) => h.currencySymbol,
    compute: (m, h) => {
      const cpc = m.totalClicks > 0 ? m.totalSpend / m.totalClicks : 0;
      return {
        value: h.fmt(cpc),
        subtitle: h.t("benchmarkCpc"),
        progressPercent: 60,
      };
    },
  },
  {
    key: "frequency",
    labelKey: "avgFrequency",
    icon: Activity,
    theme: "teal",
    iconLabel: () => "F",
    compute: (m, h) => ({
      value: m.frequency.toFixed(2),
      subtitle: h.t("dangerZoneFreq"),
      progressPercent: Math.min(m.frequency * 25, 100),
    }),
  },
  {
    key: "cpm",
    labelKey: "avgCpm",
    icon: Gauge,
    theme: "green",
    iconLabel: (h) => h.currencySymbol,
    compute: (m, h) => {
      const lbl = m.cpm > 0 && m.cpm < 200 ? h.t("veryEfficient") : m.cpm < 500 ? h.t("averageLabel") : h.t("highLabel");
      return { value: h.fmt(m.cpm), subtitle: lbl, progressPercent: 50 };
    },
  },
  {
    key: "cost_per_result",
    labelKey: "costPerResult",
    icon: TargetIcon,
    theme: "pink",
    iconLabel: () => "C",
    compute: (m, h) => {
      const tr = totalResultsOf(m);
      const cpr = tr > 0 ? m.totalSpend / tr : 0;
      return {
        value: h.fmt(cpr),
        subtitle: `${h.fmtCompact(tr)} ${h.t("resultsLabel")}`,
        progressPercent: 55,
      };
    },
  },
  {
    key: "results",
    labelKey: "resultsLabel",
    icon: TargetIcon,
    theme: "amber",
    iconLabel: () => "R",
    compute: (m, h) => {
      const tr = totalResultsOf(m);
      return {
        value: h.fmtCompact(tr),
        subtitle: `${m.ordersCreated} + ${m.websitePurchases}`,
        progressPercent: 60,
      };
    },
  },
  {
    key: "total_sale",
    labelKey: "totalSaleAmount",
    icon: DollarSign,
    theme: "purple",
    iconLabel: (h) => h.currencySymbol,
    compute: (m, h) => ({
      value: h.fmt(m.totalRevenue),
      subtitle: `${m.totalConversions} ${h.t("totalSales").toLowerCase()}`,
      progressPercent: 72,
    }),
  },
  {
    key: "orders_created",
    labelKey: "ordersCreated",
    labelOverride: "Messenger Sales",
    icon: Package,
    theme: "blue",
    iconLabel: () => "O",
    compute: (m, h) => ({
      value: h.fmtCompact(m.ordersCreated),
      subtitle: `${m.ordersCreated} ${h.t("purchasesLabel")}`,
      progressPercent: 68,
    }),
  },
  {
    key: "website_purchases",
    labelKey: "websitePurchases",
    icon: ShoppingCart,
    theme: "teal",
    iconLabel: () => "W",
    compute: (m, h) => ({
      value: h.fmtCompact(m.websitePurchases),
      subtitle: h.t("purchasesLabel"),
      progressPercent: 60,
    }),
  },
  {
    key: "impressions",
    labelKey: "impressionsLabel",
    icon: Eye,
    theme: "blue",
    iconLabel: () => "I",
    compute: (m, h) => ({
      value: h.fmtCompact(m.totalImpressions),
      subtitle: `${h.fmtCompact(m.reach)} ${h.t("totalReach").toLowerCase()}`,
      progressPercent: 65,
    }),
  },
  {
    key: "net_profit",
    labelKey: "netProfit",
    icon: TrendingUp,
    theme: "green",
    iconLabel: (h) => h.currencySymbol,
    compute: (m, h) => ({
      value: h.fmt(m.netProfit),
      subtitle: `${m.profitMargin.toFixed(1)}%`,
      progressPercent: Math.max(0, Math.min(m.profitMargin, 100)),
    }),
  },
  {
    key: "profit_margin",
    labelKey: "profitMargin",
    icon: Percent,
    theme: "green",
    iconLabel: () => "%",
    compute: (m) => ({
      value: `${m.profitMargin.toFixed(1)}%`,
      subtitle: "",
      progressPercent: Math.max(0, Math.min(m.profitMargin, 100)),
    }),
  },
  {
    key: "confirmed_orders",
    labelKey: "confirmed",
    icon: ShoppingCart,
    theme: "green",
    iconLabel: () => "C",
    compute: (m, h) => ({
      value: h.fmtCompact(m.confirmedOrders),
      subtitle: `${m.totalOrders} ${h.t("totalSales").toLowerCase()}`,
      progressPercent: m.totalOrders > 0 ? (m.confirmedOrders / m.totalOrders) * 100 : 0,
    }),
  },
];

export const DEFAULT_SALES_METRIC_KEYS = [
  "total_spend", "total_reach", "roas", "ctr", "cpc",
  "frequency", "cpm", "cost_per_result", "total_sale", "orders_created",
];
