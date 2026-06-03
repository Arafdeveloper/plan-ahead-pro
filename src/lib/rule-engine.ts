import { getAction, getCostPerAction, getMetaRawValue } from "./ad-columns";
import type { SignalLevel } from "./ad-signals";

export interface RuleCondition {
  metric: string;
  operator: string;
  value: number;
  unit?: string;
}

export interface RuleLogic {
  logic: "AND" | "OR";
}

export type ConditionEntry = RuleCondition | RuleLogic;

export interface SignalRule {
  id: string;
  workspace_id: string;
  name: string;
  campaign_type: string;
  conditions: ConditionEntry[];
  signal_type: SignalLevel;
  badge_label: string;
  tooltip_message: string | null;
  is_active: boolean;
  priority: number;
}

export interface RuleMatch {
  signal: SignalLevel;
  badge: string;
  tooltip: string;
  ruleName: string;
}

// Map campaign objective to type
function getCampaignType(objective?: string): string {
  if (!objective) return "all";
  const map: Record<string, string> = {
    OUTCOME_SALES: "sales",
    CONVERSIONS: "sales",
    OUTCOME_LEADS: "leads",
    LEAD_GENERATION: "leads",
    OUTCOME_TRAFFIC: "traffic",
    LINK_CLICKS: "traffic",
    OUTCOME_ENGAGEMENT: "engagement",
    POST_ENGAGEMENT: "engagement",
    OUTCOME_AWARENESS: "awareness",
    REACH: "awareness",
    BRAND_AWARENESS: "awareness",
    VIDEO_VIEWS: "engagement",
    MESSAGES: "leads",
  };
  return map[objective] || "all";
}

function getMetricValue(row: any, metric: string): number {
  const mr = row.meta_raw || {};
  const spend = Number(row.spend) || 0;
  const impressions = Number(row.impressions) || 0;
  const clicks = Number(row.clicks) || 0;

  const metricMap: Record<string, () => number> = {
    spend: () => spend,
    impressions: () => impressions,
    clicks: () => clicks,
    reach: () => Number(getMetaRawValue(mr, "reach")) || 0,
    frequency: () => Number(mr.frequency || getMetaRawValue(mr, "frequency")) || 0,
    cpm: () => (impressions > 0 ? (spend / impressions) * 1000 : 0),
    cpc: () => (clicks > 0 ? spend / clicks : 0),
    ctr: () => (impressions > 0 ? (clicks / impressions) * 100 : 0),
    roas: () => {
      const roasFromMeta = mr.website_purchase_roas?.[0]?.value;
      if (roasFromMeta) return parseFloat(roasFromMeta);
      const revenue = Number(row.revenue) || 0;
      return spend > 0 ? revenue / spend : 0;
    },
    cpp: () => getCostPerAction(mr, "purchase"),
    purchases: () => getAction(mr, "purchase"),
    atc: () => getAction(mr, "add_to_cart"),
    cost_per_atc: () => getCostPerAction(mr, "add_to_cart"),
    cpl: () => getCostPerAction(mr, "leadgen_grouped"),
    leads: () => getAction(mr, "leadgen_grouped"),
    whatsapp_leads: () => getAction(mr, "onsite_conversion.messaging_conversation_started_7d"),
    cpl_whatsapp: () => getCostPerAction(mr, "onsite_conversion.messaging_conversation_started_7d"),
    message_leads: () => getAction(mr, "onsite_conversion.messaging_first_reply"),
    cpl_message: () => getCostPerAction(mr, "onsite_conversion.messaging_first_reply"),
    lpv: () => getAction(mr, "landing_page_view"),
    cplpv: () => getCostPerAction(mr, "landing_page_view"),
    lpv_rate: () => {
      const lpv = getAction(mr, "landing_page_view");
      const linkClicks = getAction(mr, "link_click") || clicks;
      return linkClicks > 0 ? (lpv / linkClicks) * 100 : 0;
    },
    link_clicks: () => getAction(mr, "link_click"),
    engagements: () => getAction(mr, "post_engagement"),
    cpe: () => getCostPerAction(mr, "post_engagement"),
    page_likes: () => getAction(mr, "like"),
  };

  const fn = metricMap[metric];
  return fn ? fn() : 0;
}

function evaluateCondition(value: number, operator: string, target: number): boolean {
  switch (operator) {
    case ">": return value > target;
    case "<": return value < target;
    case ">=": return value >= target;
    case "<=": return value <= target;
    case "=": return value === target;
    default: return false;
  }
}

function evaluateConditions(row: any, conditions: ConditionEntry[]): boolean {
  let result = true;
  let currentLogic: "AND" | "OR" = "AND";

  for (const entry of conditions) {
    if ("logic" in entry) {
      currentLogic = entry.logic;
      continue;
    }
    const metricValue = getMetricValue(row, entry.metric);
    const condResult = evaluateCondition(metricValue, entry.operator, entry.value);
    if (currentLogic === "AND") {
      result = result && condResult;
    } else {
      result = result || condResult;
    }
  }
  return result;
}

// Map ads-table column keys to rule-engine metric names
export const COLUMN_TO_METRIC: Record<string, string> = {
  spend: "spend",
  impressions: "impressions",
  clicks: "clicks",
  reach: "reach",
  frequency: "frequency",
  cpm: "cpm",
  cpc: "cpc",
  ctr: "ctr",
  roas: "roas",
  cost_per_purchase: "cpp",
  purchases: "purchases",
  add_to_cart: "atc",
  cost_per_atc: "cost_per_atc",
  meta_form_leads: "leads",
  cost_per_form_lead: "cpl",
  whatsapp_leads: "whatsapp_leads",
  cost_per_wa_lead: "cpl_whatsapp",
  message_leads: "message_leads",
  cost_per_msg_lead: "cpl_message",
  landing_page_views: "lpv",
  cost_per_lpv: "cplpv",
  lpv_rate: "lpv_rate",
  link_clicks: "link_clicks",
  post_engagement: "engagements",
  cost_per_engagement: "cpe",
  page_likes: "page_likes",
};

export function evaluateRuleForMetric(row: any, rules: SignalRule[], metric: string): RuleMatch | null {
  const campType = getCampaignType(row.objective);
  const applicable = rules
    .filter(r => r.is_active)
    .filter(r => r.campaign_type === "all" || r.campaign_type === campType)
    .filter(r => {
      // Only single-condition rules targeting this exact metric
      const conds = (r.conditions as ConditionEntry[]).filter(c => !("logic" in c)) as RuleCondition[];
      return conds.length > 0 && conds.every(c => c.metric === metric);
    })
    .sort((a, b) => {
      const typePriority: Record<string, number> = { critical: 4, excellent: 3, warning: 2, positive: 1 };
      const typeA = typePriority[a.signal_type] || 0;
      const typeB = typePriority[b.signal_type] || 0;
      if (typeA !== typeB) return typeB - typeA;
      return b.priority - a.priority;
    });

  for (const rule of applicable) {
    if (evaluateConditions(row, rule.conditions as ConditionEntry[])) {
      return {
        signal: rule.signal_type as SignalLevel,
        badge: rule.badge_label,
        tooltip: rule.tooltip_message || "",
        ruleName: rule.name,
      };
    }
  }
  return null;
}

export function evaluateRules(row: any, rules: SignalRule[]): RuleMatch | null {
  const campType = getCampaignType(row.objective);

  const applicable = rules
    .filter(r => r.is_active)
    .filter(r => r.campaign_type === "all" || r.campaign_type === campType)
    .sort((a, b) => {
      // Critical > Warning > Positive priority
      const typePriority: Record<string, number> = { critical: 3, warning: 2, positive: 1 };
      const typeA = typePriority[a.signal_type] || 0;
      const typeB = typePriority[b.signal_type] || 0;
      if (typeA !== typeB) return typeB - typeA;
      return b.priority - a.priority;
    });

  for (const rule of applicable) {
    if (evaluateConditions(row, rule.conditions as ConditionEntry[])) {
      return {
        signal: rule.signal_type as SignalLevel,
        badge: rule.badge_label,
        tooltip: rule.tooltip_message || "",
        ruleName: rule.name,
      };
    }
  }
  return null;
}

// All available metrics for the rule builder
export const RULE_METRICS = [
  { group: "Performance", items: [
    { value: "spend", label: "Amount Spent", unit: "$" },
    { value: "impressions", label: "Impressions" },
    { value: "reach", label: "Reach" },
    { value: "frequency", label: "Frequency" },
    { value: "cpm", label: "CPM", unit: "$" },
    { value: "cpc", label: "CPC", unit: "$" },
    { value: "ctr", label: "CTR", unit: "%" },
  ]},
  { group: "Conversions", items: [
    { value: "roas", label: "ROAS", unit: "x" },
    { value: "cpp", label: "Cost Per Purchase", unit: "$" },
    { value: "purchases", label: "Website Purchases" },
    { value: "atc", label: "Add to Cart" },
    { value: "cost_per_atc", label: "Cost Per ATC", unit: "$" },
  ]},
  { group: "Leads", items: [
    { value: "cpl", label: "Cost Per Lead", unit: "$" },
    { value: "leads", label: "Total Leads" },
    { value: "cpl_whatsapp", label: "Cost Per WhatsApp Lead", unit: "$" },
    { value: "whatsapp_leads", label: "WhatsApp Leads" },
    { value: "cpl_message", label: "Cost Per Message Lead", unit: "$" },
    { value: "message_leads", label: "Message Leads" },
  ]},
  { group: "Traffic", items: [
    { value: "cplpv", label: "Cost Per Landing Page View", unit: "$" },
    { value: "lpv", label: "Landing Page Views" },
    { value: "lpv_rate", label: "LPV Rate", unit: "%" },
    { value: "link_clicks", label: "Link Clicks" },
  ]},
  { group: "Engagement", items: [
    { value: "cpe", label: "Cost Per Engagement", unit: "$" },
    { value: "engagements", label: "Post Engagements" },
    { value: "page_likes", label: "Page Likes" },
  ]},
];

export const RULE_OPERATORS = [
  { value: ">", label: "> (greater than)" },
  { value: "<", label: "< (less than)" },
  { value: ">=", label: ">= (greater or equal)" },
  { value: "<=", label: "<= (less or equal)" },
  { value: "=", label: "= (equal to)" },
];

export const CAMPAIGN_TYPES = [
  { value: "all", label: "All Campaigns" },
  { value: "sales", label: "Sales Campaigns" },
  { value: "leads", label: "Leads Campaigns" },
  { value: "engagement", label: "Engagement Campaigns" },
  { value: "awareness", label: "Awareness Campaigns" },
  { value: "traffic", label: "Traffic Campaigns" },
];
