export type PortalLevel = "none" | "view" | "manage";

export interface PortalSectionDef {
  key: string;
  label: string;
  description: string;
  path: string;
  /** Whether a "manage" level makes sense for this section */
  manageable: boolean;
}

export const PORTAL_SECTIONS: PortalSectionDef[] = [
  {
    key: "ads",
    label: "Ads Performance",
    description: "Campaign table, metrics and creative scores",
    path: "/portal/ads",
    manageable: true,
  },
  {
    key: "auditor",
    label: "Ads Auditor",
    description: "Health score, AI diagnosis, breakdowns & targeting signals",
    path: "/portal/auditor",
    manageable: true,
  },
  {
    key: "invoices",
    label: "Invoices",
    description: "Billing history and payment status",
    path: "/portal/invoices",
    manageable: false,
  },
];

export type PortalPermissions = Record<string, PortalLevel>;

export function levelOf(permissions: PortalPermissions | null | undefined, section: string): PortalLevel {
  const v = permissions?.[section];
  return v === "view" || v === "manage" ? v : "none";
}

export function canView(permissions: PortalPermissions | null | undefined, section: string) {
  return levelOf(permissions, section) !== "none";
}

export function canManage(permissions: PortalPermissions | null | undefined, section: string) {
  return levelOf(permissions, section) === "manage";
}
