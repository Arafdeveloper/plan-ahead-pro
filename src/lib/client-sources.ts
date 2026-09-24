export const CLIENT_SOURCES = [
  { value: "upwork", label: "Upwork", group: "marketplace" },
  { value: "fiverr", label: "Fiverr", group: "marketplace" },
  { value: "referral", label: "Referral", group: "off" },
  { value: "whatsapp", label: "WhatsApp", group: "off" },
  { value: "youtube", label: "YouTube", group: "off" },
  { value: "email", label: "Email", group: "off" },
  { value: "social", label: "Social (FB/IG/LinkedIn)", group: "off" },
  { value: "website", label: "Website", group: "off" },
  { value: "other", label: "Other", group: "off" },
] as const;

export const sourceLabel = (v?: string | null) =>
  CLIENT_SOURCES.find((s) => s.value === v)?.label ?? "Other";
export const isMarketplace = (v?: string | null) =>
  CLIENT_SOURCES.find((s) => s.value === v)?.group === "marketplace";
