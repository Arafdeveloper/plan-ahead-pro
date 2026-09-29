export const INDUSTRIES = [
  "eCommerce",
  "SaaS",
  "Education",
  "Healthcare",
  "Real Estate",
  "Restaurant / Food",
  "Fashion & Apparel",
  "Beauty & Cosmetics",
  "Travel",
  "Finance",
  "Agency",
  "Other",
] as const;

export const SERVICES = [
  "Facebook Ads",
  "Google Ads",
  "SEO",
  "Social Media",
  "Content",
  "Email Marketing",
  "Web Design",
  "Other",
] as const;

export const CLIENT_STATUSES = ["onboarding", "active", "paused", "churned"] as const;
export type ClientStatus = (typeof CLIENT_STATUSES)[number];

export const CURRENCIES = [
  { code: "USD", symbol: "$" },
  { code: "BDT", symbol: "৳" },
] as const;

export function currencySymbol(code?: string | null) {
  return CURRENCIES.find((c) => c.code === code)?.symbol ?? "$";
}

export function formatMoney(value: number | null | undefined, currency?: string | null) {
  const n = Number(value ?? 0);
  return `${currencySymbol(currency)}${n.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export type HealthTier = "healthy" | "at_risk" | "critical";

export function healthTier(score: number): HealthTier {
  if (score >= 80) return "healthy";
  if (score >= 50) return "at_risk";
  return "critical";
}

export const HEALTH_META: Record<HealthTier, { label: string; dot: string; className: string }> = {
  healthy: {
    label: "Healthy",
    dot: "🟢",
    className: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  },
  at_risk: {
    label: "At Risk",
    dot: "🟡",
    className: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
  },
  critical: {
    label: "Critical",
    dot: "🔴",
    className: "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30",
  },
};

export const STATUS_META: Record<string, string> = {
  onboarding: "bg-primary/15 text-primary border-primary/30",
  active: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  paused: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
  churned: "bg-muted text-muted-foreground border-border",
};

export const ONBOARDING_STAGES = [
  "New",
  "Documents Collected",
  "Kickoff Scheduled",
  "Accounts Setup",
  "Live",
] as const;
export type OnboardingStage = (typeof ONBOARDING_STAGES)[number];

export interface ChecklistItem {
  key: string;
  label: string;
  done: boolean;
}

export const ONBOARDING_TEMPLATE: { key: string; label: string }[] = [
  { key: "welcome_email", label: "Welcome email sent" },
  { key: "contract_signed", label: "Contract signed" },
  { key: "payment_method", label: "Payment method collected" },
  { key: "brand_guidelines", label: "Brand guidelines received" },
  { key: "ad_account_access", label: "Ad account access granted" },
  { key: "cms_access", label: "Website/CMS access granted" },
  { key: "kickoff_scheduled", label: "Kickoff call scheduled" },
  { key: "kickoff_completed", label: "Kickoff call completed" },
  { key: "audience_defined", label: "Target audience defined" },
  { key: "competitor_analysis", label: "Competitor analysis done" },
  { key: "strategy_approved", label: "First campaign strategy approved" },
  { key: "pixel_installed", label: "Tracking/Pixel installed" },
  { key: "campaign_launched", label: "First campaign launched" },
  { key: "client_trained", label: "Client trained on reporting" },
];

export function freshChecklist(): ChecklistItem[] {
  return ONBOARDING_TEMPLATE.map((i) => ({ ...i, done: false }));
}

export function checklistProgress(items: ChecklistItem[]) {
  if (!items.length) return 0;
  return Math.round((items.filter((i) => i.done).length / items.length) * 100);
}

export const COMM_TYPES = ["call", "email", "meeting", "whatsapp"] as const;
export type CommType = (typeof COMM_TYPES)[number];

export const COMM_META: Record<CommType, { label: string; className: string }> = {
  call: { label: "Call", className: "bg-blue-500/15 text-blue-600 dark:text-blue-400" },
  email: { label: "Email", className: "bg-violet-500/15 text-violet-600 dark:text-violet-400" },
  meeting: { label: "Meeting", className: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" },
  whatsapp: { label: "WhatsApp", className: "bg-teal-500/15 text-teal-600 dark:text-teal-400" },
};

export const PORTAL_SECTIONS = [
  { key: "campaigns", label: "Campaign performance" },
  { key: "reports", label: "Reports" },
  { key: "invoices", label: "Invoices" },
  { key: "creatives", label: "Creative approvals" },
  { key: "support", label: "Support tickets" },
];

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

export function daysUntil(date: string | null | undefined) {
  if (!date) return null;
  const diff = new Date(date).getTime() - Date.now();
  return Math.ceil(diff / 86_400_000);
}

export function daysSince(date: string | null | undefined) {
  if (!date) return null;
  return Math.floor((Date.now() - new Date(date).getTime()) / 86_400_000);
}
