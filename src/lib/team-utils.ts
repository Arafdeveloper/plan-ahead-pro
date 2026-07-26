export const TEAM_ROLES = [
  "Admin",
  "Manager",
  "Media Buyer",
  "Designer",
  "Content Writer",
  "Developer",
] as const;

export type TeamRole = (typeof TEAM_ROLES)[number];

export const DEPARTMENTS = ["Marketing", "Creative", "Engineering", "Operations", "Sales"];

export const PERMISSION_KEYS = [
  { key: "view_ads", label: "View Ads Performance" },
  { key: "manage_ads", label: "Manage Campaigns" },
  { key: "view_clients", label: "View Clients" },
  { key: "manage_clients", label: "Manage Clients" },
  { key: "manage_team", label: "Manage Team" },
  { key: "approve_leave", label: "Approve Leave" },
  { key: "view_reports", label: "View Reports" },
];

export const TASK_STATUSES = ["Backlog", "To Do", "In Progress", "Review", "Done"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ["Low", "Medium", "High", "Urgent"] as const;
export const TASK_TYPES = ["Campaign", "Creative", "Report", "Meeting", "Bug", "Other"];

export const LEAVE_TYPES = ["Casual", "Sick", "Annual", "Unpaid"];
export const LEAVE_ALLOWANCE = 20;

export const ATTENDANCE_STATUSES = ["present", "late", "absent", "leave", "holiday"];

export function isManagerRole(role?: string | null) {
  return role === "Admin" || role === "Manager";
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

/** Deterministic gradient from a name so avatars look distinct but stable. */
export function avatarGradient(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) % 360;
  return `linear-gradient(135deg, hsl(${hash} 65% 55%), hsl(${(hash + 45) % 360} 70% 45%))`;
}

export function formatMinutes(mins: number) {
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

export function formatDuration(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

export interface ScoreInput {
  tasksCompleted: number;
  tasksOnTime: number;
  avgResponseMinutes: number;
  clientRating: number; // 0-5
  daysWithLoggedTime: number;
  workingDays: number;
}

export interface ScoreBreakdown {
  onTime: number;
  response: number;
  rating: number;
  consistency: number;
  total: number;
}

/**
 * score = onTimeRate*40 + responseScore*20 + (clientRating/5)*25 + hoursConsistency*15
 * responseScore: <=60min => 1, >=480min => 0, linear in between.
 */
export function computePerformanceScore(input: ScoreInput): ScoreBreakdown {
  const onTimeRate = input.tasksCompleted > 0 ? input.tasksOnTime / input.tasksCompleted : 0;
  const r = input.avgResponseMinutes;
  const responseScore = r <= 0 ? 0 : r <= 60 ? 1 : r >= 480 ? 0 : (480 - r) / 420;
  const ratingScore = Math.max(0, Math.min(5, input.clientRating)) / 5;
  const consistency = input.workingDays > 0 ? Math.min(1, input.daysWithLoggedTime / input.workingDays) : 0;

  const onTime = onTimeRate * 40;
  const response = responseScore * 20;
  const rating = ratingScore * 25;
  const cons = consistency * 15;

  return {
    onTime: Math.round(onTime),
    response: Math.round(response),
    rating: Math.round(rating),
    consistency: Math.round(cons),
    total: Math.round(onTime + response + rating + cons),
  };
}

export function scoreTone(score: number) {
  if (score >= 80) return "text-emerald-500";
  if (score >= 60) return "text-amber-500";
  if (score >= 40) return "text-orange-500";
  return "text-destructive";
}

export function priorityTone(priority: string) {
  switch (priority) {
    case "Urgent":
      return "bg-destructive/15 text-destructive border-destructive/30";
    case "High":
      return "bg-orange-500/15 text-orange-500 border-orange-500/30";
    case "Medium":
      return "bg-amber-500/15 text-amber-600 border-amber-500/30";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
}

export function statusTone(status: string) {
  switch (status) {
    case "present":
      return "bg-emerald-500/15 text-emerald-500 border-emerald-500/30";
    case "late":
      return "bg-amber-500/15 text-amber-600 border-amber-500/30";
    case "absent":
      return "bg-destructive/15 text-destructive border-destructive/30";
    case "leave":
      return "bg-primary/15 text-primary border-primary/30";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
}

/** Working days (Mon–Fri) between two dates, inclusive. */
export function workingDaysBetween(from: Date, to: Date) {
  let count = 0;
  const d = new Date(from);
  while (d <= to) {
    const day = d.getDay();
    if (day !== 0 && day !== 6) count++;
    d.setDate(d.getDate() + 1);
  }
  return count;
}

export function toCsv(rows: Record<string, unknown>[]) {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const escape = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [headers.join(","), ...rows.map((r) => headers.map((h) => escape(r[h])).join(","))].join("\n");
}

export function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  const blob = new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
