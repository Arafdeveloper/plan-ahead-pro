import { useMemo, useState } from "react";
import { Plus, Check } from "lucide-react";
import { useTasksData, type Task, type Client } from "@/hooks/useTasksData";
import { AddClientModal } from "@/components/tasks/AddClientModal";
import { AddTaskModal } from "@/components/tasks/AddTaskModal";
import { useDesignVariant } from "@/contexts/DesignVariantContext";

const todayStr = () => new Date().toISOString().slice(0, 10);

function classifyTask(t: Task): "overdue" | "today" | "upcoming" | "done" {
  if (t.status === "done") return "done";
  if (!t.due_date) return "upcoming";
  const today = todayStr();
  if (t.due_date < today) return "overdue";
  if (t.due_date === today) return "today";
  return "upcoming";
}

function formatDue(date: string | null) {
  if (!date) return "No due date";
  const d = new Date(date);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? "").join("") || "?";
}

// ───────── THEMES ─────────
type Theme = {
  page: string;
  panel: string;
  panelBorder: string;
  panelHover: string;
  mutedText: string;
  subtleText: string;
  primaryText: string;
  divider: string;
  chipBg: string;
  chipText: string;
  emptyText: string;
  // section card backgrounds
  overdueBg: string; overdueBorder: string; overdueHoverBg: string; overdueHoverBorder: string; overdueShadow: string; overdueLeft: string; overdueDue: string;
  todayBg: string; todayBorder: string; todayHoverBg: string; todayHoverBorder: string; todayShadow: string; todayLeft: string; todayDue: string;
  upcomingBg: string; upcomingBorder: string; upcomingHoverBg: string; upcomingHoverBorder: string; upcomingShadow: string; upcomingLeft: string; upcomingLeftHover: string; upcomingDue: string;
  doneBg: string; doneBorder: string; doneLeft: string;
  // tags
  prioHighBg: string; prioHighText: string;
  prioMedBg: string; prioMedText: string;
  prioLowBg: string; prioLowText: string;
  doneTagBg: string; doneTagText: string;
  fbBg: string; fbText: string;
  ggBg: string; ggText: string;
  bothBg: string; bothText: string;
  // sidebar client item
  clientText: string;
  clientActiveText: string;
  clientActiveBg: string;
  clientActiveBorder: string;
  clientActiveShadow: string;
  clientHoverBg: string;
  clientHoverBorder: string;
  badgeNeutralBg: string;
  badgeNeutralText: string;
  badgeOverdueBg: string;
  badgeOverdueText: string;
  badgeOverdueBorder: string;
  // add client btn
  addBtnBorder: string;
  addBtnText: string;
  addBtnHoverBorder: string;
  addBtnHoverBg: string;
  // header card
  headerBg: string;
  headerBorder: string;
  headerOrb: string;
  headerAvatarBg: string;
  headerAvatarText: string;
  headerAvatarBorder: string;
  headerName: string;
  headerSub: string;
  // checkbox
  checkboxBorder: string;
  checkboxHoverBorder: string;
  checkDoneBg: string;
  // task title
  taskTitle: string;
  taskTitleDone: string;
  // platform tabs (inactive)
  tabInactiveBg: string;
  tabInactiveBorder: string;
  tabInactiveText: string;
};

const darkTheme: Theme = {
  page: "#0d0f1a",
  panel: "#111327",
  panelBorder: "#1e2240",
  panelHover: "#161829",
  mutedText: "#3d4270",
  subtleText: "#4b5280",
  primaryText: "#c4c9e8",
  divider: "#1e2240",
  chipBg: "#1e2240",
  chipText: "#6b7290",
  emptyText: "#4b5280",
  overdueBg: "#1a0c0c", overdueBorder: "rgba(220,38,38,0.4)", overdueHoverBg: "#200f0f", overdueHoverBorder: "rgba(220,38,38,0.7)", overdueShadow: "rgba(220,38,38,0.15)", overdueLeft: "#dc2626", overdueDue: "#f87171",
  todayBg: "#1a1408", todayBorder: "rgba(217,119,6,0.4)", todayHoverBg: "#201a0a", todayHoverBorder: "rgba(217,119,6,0.7)", todayShadow: "rgba(217,119,6,0.15)", todayLeft: "#d97706", todayDue: "#fbbf24",
  upcomingBg: "#111327", upcomingBorder: "#1e2240", upcomingHoverBg: "#161829", upcomingHoverBorder: "#5b3fd4", upcomingShadow: "rgba(124,58,237,0.12)", upcomingLeft: "#2a2d45", upcomingLeftHover: "#7c3aed", upcomingDue: "#4b5280",
  doneBg: "#0d0f1a", doneBorder: "#161829", doneLeft: "#161829",
  prioHighBg: "rgba(220,38,38,0.15)", prioHighText: "#f87171",
  prioMedBg: "rgba(217,119,6,0.15)", prioMedText: "#fbbf24",
  prioLowBg: "#1e2240", prioLowText: "#6b7290",
  doneTagBg: "rgba(22,163,74,0.15)", doneTagText: "#4ade80",
  fbBg: "#0c1828", fbText: "#60a5fa",
  ggBg: "#180c0c", ggText: "#f87171",
  bothBg: "#1a1040", bothText: "#a78bfa",
  clientText: "#8b92b8",
  clientActiveText: "#d4bbff",
  clientActiveBg: "#1a1040",
  clientActiveBorder: "#5b3fd4",
  clientActiveShadow: "inset 0 0 0 1px rgba(124,58,237,0.15)",
  clientHoverBg: "#161829",
  clientHoverBorder: "#2a2d45",
  badgeNeutralBg: "#1e2240",
  badgeNeutralText: "#4b5280",
  badgeOverdueBg: "rgba(220,38,38,0.2)",
  badgeOverdueText: "#f87171",
  badgeOverdueBorder: "rgba(220,38,38,0.3)",
  addBtnBorder: "#2a1f5a",
  addBtnText: "#6d28d9",
  addBtnHoverBorder: "#7c3aed",
  addBtnHoverBg: "#130d2a",
  headerBg: "linear-gradient(135deg, #1a1040, #0f1535)",
  headerBorder: "#5b3fd4",
  headerOrb: "rgba(124,58,237,0.08)",
  headerAvatarBg: "rgba(124,58,237,0.25)",
  headerAvatarText: "#c4b5fd",
  headerAvatarBorder: "rgba(124,58,237,0.4)",
  headerName: "#e9d5ff",
  headerSub: "#7c6fd0",
  checkboxBorder: "#2a2d45",
  checkboxHoverBorder: "#7c3aed",
  checkDoneBg: "#7c3aed",
  taskTitle: "#c4c9e8",
  taskTitleDone: "#3d4270",
  tabInactiveBg: "#111327",
  tabInactiveBorder: "#1e2240",
  tabInactiveText: "#4b5280",
};

const lightTheme: Theme = {
  page: "#ffffff",
  panel: "#f8f9fc",
  panelBorder: "#e4e7ef",
  panelHover: "#eef0f7",
  mutedText: "#8b92a8",
  subtleText: "#9ca3af",
  primaryText: "#1f2937",
  divider: "#e4e7ef",
  chipBg: "#eef0f7",
  chipText: "#6b7280",
  emptyText: "#9ca3af",
  overdueBg: "#fef2f2", overdueBorder: "rgba(220,38,38,0.25)", overdueHoverBg: "#fee2e2", overdueHoverBorder: "rgba(220,38,38,0.5)", overdueShadow: "rgba(220,38,38,0.1)", overdueLeft: "#dc2626", overdueDue: "#dc2626",
  todayBg: "#fffbeb", todayBorder: "rgba(217,119,6,0.25)", todayHoverBg: "#fef3c7", todayHoverBorder: "rgba(217,119,6,0.5)", todayShadow: "rgba(217,119,6,0.1)", todayLeft: "#d97706", todayDue: "#b45309",
  upcomingBg: "#ffffff", upcomingBorder: "#e4e7ef", upcomingHoverBg: "#faf8ff", upcomingHoverBorder: "#a78bfa", upcomingShadow: "rgba(124,58,237,0.08)", upcomingLeft: "#d1d5db", upcomingLeftHover: "#7c3aed", upcomingDue: "#9ca3af",
  doneBg: "#f8f9fc", doneBorder: "#e4e7ef", doneLeft: "#e4e7ef",
  prioHighBg: "#fee2e2", prioHighText: "#b91c1c",
  prioMedBg: "#fef3c7", prioMedText: "#b45309",
  prioLowBg: "#eef0f7", prioLowText: "#6b7280",
  doneTagBg: "#dcfce7", doneTagText: "#15803d",
  fbBg: "#dbeafe", fbText: "#1d4ed8",
  ggBg: "#fee2e2", ggText: "#b91c1c",
  bothBg: "#ede9fe", bothText: "#6d28d9",
  clientText: "#4b5563",
  clientActiveText: "#6d28d9",
  clientActiveBg: "#f3efff",
  clientActiveBorder: "#a78bfa",
  clientActiveShadow: "inset 0 0 0 1px rgba(124,58,237,0.1)",
  clientHoverBg: "#eef0f7",
  clientHoverBorder: "#d1d5db",
  badgeNeutralBg: "#eef0f7",
  badgeNeutralText: "#6b7280",
  badgeOverdueBg: "#fee2e2",
  badgeOverdueText: "#b91c1c",
  badgeOverdueBorder: "rgba(220,38,38,0.3)",
  addBtnBorder: "#c4b5fd",
  addBtnText: "#7c3aed",
  addBtnHoverBorder: "#7c3aed",
  addBtnHoverBg: "#f3efff",
  headerBg: "linear-gradient(135deg, #f3efff, #faf8ff)",
  headerBorder: "#c4b5fd",
  headerOrb: "rgba(124,58,237,0.1)",
  headerAvatarBg: "#ede9fe",
  headerAvatarText: "#6d28d9",
  headerAvatarBorder: "rgba(124,58,237,0.3)",
  headerName: "#4c1d95",
  headerSub: "#7c6fd0",
  checkboxBorder: "#d1d5db",
  checkboxHoverBorder: "#7c3aed",
  checkDoneBg: "#7c3aed",
  taskTitle: "#1f2937",
  taskTitleDone: "#9ca3af",
  tabInactiveBg: "#ffffff",
  tabInactiveBorder: "#e4e7ef",
  tabInactiveText: "#6b7280",
};

function sectionStyles(theme: Theme) {
  return {
    overdue: {
      base: { background: theme.overdueBg, border: `1.5px solid ${theme.overdueBorder}`, borderLeft: `3px solid ${theme.overdueLeft}` },
      hoverBg: theme.overdueHoverBg, hoverBorder: theme.overdueHoverBorder, hoverShadow: theme.overdueShadow,
    },
    today: {
      base: { background: theme.todayBg, border: `1.5px solid ${theme.todayBorder}`, borderLeft: `3px solid ${theme.todayLeft}` },
      hoverBg: theme.todayHoverBg, hoverBorder: theme.todayHoverBorder, hoverShadow: theme.todayShadow,
    },
    upcoming: {
      base: { background: theme.upcomingBg, border: `1.5px solid ${theme.upcomingBorder}`, borderLeft: `3px solid ${theme.upcomingLeft}` },
      hoverBg: theme.upcomingHoverBg, hoverBorder: theme.upcomingHoverBorder, hoverShadow: theme.upcomingShadow, hoverLeft: theme.upcomingLeftHover,
    },
    done: {
      base: { background: theme.doneBg, border: `1.5px solid ${theme.doneBorder}`, borderLeft: `3px solid ${theme.doneLeft}`, opacity: 0.55 },
    },
  } as const;
}

function priorityTagStyle(priority: string, theme: Theme) {
  switch (priority) {
    case "critical":
    case "high":
      return { background: theme.prioHighBg, color: theme.prioHighText };
    case "medium":
      return { background: theme.prioMedBg, color: theme.prioMedText };
    default:
      return { background: theme.prioLowBg, color: theme.prioLowText };
  }
}

function platformTagStyle(platform: string | null, theme: Theme) {
  if (platform === "facebook") return { background: theme.fbBg, color: theme.fbText, label: "Facebook Ads" };
  if (platform === "google") return { background: theme.ggBg, color: theme.ggText, label: "Google Ads" };
  if (platform === "both") return { background: theme.bothBg, color: theme.bothText, label: "Both" };
  return null;
}

function dueColor(section: string, theme: Theme) {
  if (section === "overdue") return theme.overdueDue;
  if (section === "today") return theme.todayDue;
  return theme.upcomingDue;
}

interface TaskCardProps {
  task: Task;
  section: "overdue" | "today" | "upcoming" | "done";
  onToggle: (t: Task) => void;
  theme: Theme;
}

function TaskCard({ task, section, onToggle, theme }: TaskCardProps) {
  const styles = sectionStyles(theme)[section];
  const ptag = platformTagStyle(task.platform, theme);
  const ptyStyle = priorityTagStyle(task.priority, theme);
  const isDone = task.status === "done";

  return (
    <div
      className="rounded-[12px] px-[14px] py-3 mb-[7px] transition-all duration-200"
      style={styles.base as React.CSSProperties}
      onMouseEnter={(e) => {
        if (section === "done") return;
        const s: any = styles;
        e.currentTarget.style.background = s.hoverBg;
        // keep left border, change main border color
        e.currentTarget.style.border = `1.5px solid ${s.hoverBorder}`;
        e.currentTarget.style.borderLeft = `3px solid ${section === "upcoming" ? s.hoverLeft : (styles.base as any).borderLeft.split(" ")[2]}`;
        e.currentTarget.style.boxShadow = `0 4px 16px ${s.hoverShadow}`;
      }}
      onMouseLeave={(e) => {
        if (section === "done") return;
        Object.assign(e.currentTarget.style, styles.base);
        e.currentTarget.style.boxShadow = "none";
      }}
    >
      <div className="flex items-start gap-3">
        <button
          onClick={() => onToggle(task)}
          aria-label="Toggle complete"
          className="mt-[2px] flex h-[17px] w-[17px] items-center justify-center rounded-[5px] transition-colors"
          style={
            isDone
              ? { background: theme.checkDoneBg, color: "#fff", border: `2px solid ${theme.checkDoneBg}` }
              : { border: `2px solid ${theme.checkboxBorder}`, background: "transparent" }
          }
          onMouseEnter={(e) => {
            if (!isDone) (e.currentTarget.style.borderColor = theme.checkboxHoverBorder);
          }}
          onMouseLeave={(e) => {
            if (!isDone) (e.currentTarget.style.borderColor = theme.checkboxBorder);
          }}
        >
          {isDone && <Check className="h-3 w-3" strokeWidth={3} />}
        </button>

        <div className="flex-1 min-w-0">
          <div
            className="text-[12px] font-medium"
            style={{
              color: isDone ? theme.taskTitleDone : theme.taskTitle,
              textDecoration: isDone ? "line-through" : "none",
            }}
          >
            {task.title}
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {ptag && (
              <span className="rounded px-1.5 py-0.5 text-[10px] font-medium" style={{ background: ptag.background, color: ptag.color }}>
                {ptag.label}
              </span>
            )}
            <span className="rounded px-1.5 py-0.5 text-[10px] font-medium capitalize" style={ptyStyle}>
              {task.priority}
            </span>
            {isDone && (
              <span className="rounded px-1.5 py-0.5 text-[10px] font-medium" style={{ background: theme.doneTagBg, color: theme.doneTagText }}>
                Done
              </span>
            )}
            <span className="ml-auto text-[10px]" style={{ color: dueColor(section, theme) }}>
              {formatDue(task.due_date)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionLabel({ children, theme }: { children: React.ReactNode; theme: Theme }) {
  return (
    <div className="flex items-center gap-3 mb-2 mt-4">
      <span className="text-[10px] uppercase tracking-[1.2px] font-semibold" style={{ color: theme.mutedText }}>
        {children}
      </span>
      <span className="flex-1 h-px" style={{ background: theme.divider }} />
    </div>
  );
}

export default function Tasks() {
  const { clients, tasks, loading, addClient, addTask, toggleTask } = useTasksData();
  const { isDark } = useDesignVariant();
  const theme = isDark ? darkTheme : lightTheme;
  const [activeClientId, setActiveClientId] = useState<string | null>(null);
  const [platformFilter, setPlatformFilter] = useState<"all" | "facebook" | "google">("all");
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  const effectiveClientId = activeClientId ?? clients[0]?.id ?? null;
  const activeClient: Client | undefined = clients.find(c => c.id === effectiveClientId);

  const overdueByClient = useMemo(() => {
    const map = new Map<string, number>();
    tasks.forEach(t => {
      if (classifyTask(t) === "overdue") map.set(t.client_id, (map.get(t.client_id) ?? 0) + 1);
    });
    return map;
  }, [tasks]);

  const totalByClient = useMemo(() => {
    const map = new Map<string, number>();
    tasks.forEach(t => {
      if (t.status !== "done") map.set(t.client_id, (map.get(t.client_id) ?? 0) + 1);
    });
    return map;
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    if (!effectiveClientId) return [];
    return tasks.filter(t => {
      if (t.client_id !== effectiveClientId) return false;
      if (platformFilter === "all") return true;
      return t.platform === platformFilter || t.platform === "both";
    });
  }, [tasks, effectiveClientId, platformFilter]);

  const sevenDaysAgo = useMemo(() => {
    const d = new Date(); d.setDate(d.getDate() - 7); return d.toISOString();
  }, []);

  const sections = useMemo(() => {
    const overdue: Task[] = [];
    const today: Task[] = [];
    const upcoming: Task[] = [];
    const done: Task[] = [];
    filteredTasks.forEach(t => {
      const c = classifyTask(t);
      if (c === "done") {
        if (t.completed_at && t.completed_at >= sevenDaysAgo) done.push(t);
      } else if (c === "overdue") overdue.push(t);
      else if (c === "today") today.push(t);
      else upcoming.push(t);
    });
    return { overdue, today, upcoming, done };
  }, [filteredTasks, sevenDaysAgo]);

  const headerStats = useMemo(() => {
    if (!effectiveClientId) return { overdue: 0, today: 0, done: 0 };
    let overdue = 0, today = 0, done = 0;
    tasks.forEach(t => {
      if (t.client_id !== effectiveClientId) return;
      const c = classifyTask(t);
      if (c === "overdue") overdue++;
      else if (c === "today") today++;
      else if (c === "done" && t.completed_at && t.completed_at >= sevenDaysAgo) done++;
    });
    return { overdue, today, done };
  }, [tasks, effectiveClientId, sevenDaysAgo]);

  const platformTabs = isDark
    ? [
        { key: "all", label: "All", border: "#7c3aed", bg: "#1a1040", color: "#a78bfa", glow: "rgba(124,58,237,0.1)" },
        { key: "facebook", label: "Facebook Ads", border: "#1877f2", bg: "#0c1828", color: "#60a5fa", glow: "rgba(24,119,242,0.1)" },
        { key: "google", label: "Google Ads", border: "#ea4335", bg: "#180c0c", color: "#f87171", glow: "rgba(234,67,53,0.1)" },
      ] as const
    : [
        { key: "all", label: "All", border: "#7c3aed", bg: "#f3efff", color: "#6d28d9", glow: "rgba(124,58,237,0.12)" },
        { key: "facebook", label: "Facebook Ads", border: "#1877f2", bg: "#dbeafe", color: "#1d4ed8", glow: "rgba(24,119,242,0.12)" },
        { key: "google", label: "Google Ads", border: "#ea4335", bg: "#fee2e2", color: "#b91c1c", glow: "rgba(234,67,53,0.12)" },
      ] as const;

  return (
    <div className="-m-6 p-6 min-h-[calc(100vh-3.5rem)] flex gap-4" style={{ background: theme.page }}>
      {/* LEFT SIDEBAR */}
      <aside
        className="w-[195px] shrink-0 rounded-[14px] p-3 flex flex-col"
        style={{ background: theme.panel, border: `1px solid ${theme.panelBorder}` }}
      >
        <div className="text-[10px] uppercase tracking-[1.5px] font-semibold px-1 mb-2" style={{ color: theme.mutedText }}>
          Clients
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto">
          {loading && clients.length === 0 && (
            <div className="text-xs px-1 py-2" style={{ color: theme.subtleText }}>Loading…</div>
          )}
          {!loading && clients.length === 0 && (
            <div className="text-xs px-1 py-2" style={{ color: theme.subtleText }}>No clients yet</div>
          )}
          {clients.map(c => {
            const isActive = c.id === effectiveClientId;
            const overdueCount = overdueByClient.get(c.id) ?? 0;
            const totalCount = totalByClient.get(c.id) ?? 0;
            return (
              <button
                key={c.id}
                onClick={() => setActiveClientId(c.id)}
                className="w-full flex items-center gap-2 rounded-[10px] px-2 py-1.5 transition-all"
                style={
                  isActive
                    ? {
                        background: theme.clientActiveBg,
                        border: `1.5px solid ${theme.clientActiveBorder}`,
                        boxShadow: theme.clientActiveShadow,
                      }
                    : {
                        background: "transparent",
                        border: "1.5px solid transparent",
                      }
                }
                onMouseEnter={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = theme.clientHoverBg;
                    e.currentTarget.style.borderColor = theme.clientHoverBorder;
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = "transparent";
                    e.currentTarget.style.borderColor = "transparent";
                  }
                }}
              >
                <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: c.color }} />
                <span
                  className="flex-1 truncate text-[12px] text-left"
                  style={{ color: isActive ? theme.clientActiveText : theme.clientText }}
                >
                  {c.name}
                </span>
                {totalCount > 0 && (
                  <span
                    className="text-[10px] font-semibold rounded px-1.5 py-0.5"
                    style={
                      overdueCount > 0
                        ? { background: theme.badgeOverdueBg, color: theme.badgeOverdueText, border: `1px solid ${theme.badgeOverdueBorder}` }
                        : { background: theme.badgeNeutralBg, color: theme.badgeNeutralText }
                    }
                  >
                    {totalCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          onClick={() => setClientModalOpen(true)}
          className="mt-2 w-full rounded-[10px] py-2 text-[12px] font-medium transition-all"
          style={{ border: `1.5px dashed ${theme.addBtnBorder}`, color: theme.addBtnText, background: "transparent" }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = theme.addBtnHoverBorder;
            e.currentTarget.style.background = theme.addBtnHoverBg;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = theme.addBtnBorder;
            e.currentTarget.style.background = "transparent";
          }}
        >
          + Add Client
        </button>
      </aside>

      {/* MAIN */}
      <div className="flex-1 min-w-0 space-y-4">
        {activeClient ? (
          <div
            className="relative overflow-hidden rounded-[14px] p-4"
            style={{
              background: theme.headerBg,
              border: `1.5px solid ${theme.headerBorder}`,
            }}
          >
            <div
              className="pointer-events-none absolute"
              style={{
                top: -40, right: -40, width: 120, height: 120,
                borderRadius: "50%", background: theme.headerOrb,
              }}
            />
            <div className="relative flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[12px] text-sm font-semibold"
                  style={{
                    background: theme.headerAvatarBg,
                    color: theme.headerAvatarText,
                    border: `1.5px solid ${theme.headerAvatarBorder}`,
                  }}
                >
                  {initials(activeClient.name)}
                </div>
                <div className="min-w-0">
                  <div className="text-[15px] font-semibold truncate" style={{ color: theme.headerName }}>
                    {activeClient.name}
                  </div>
                  <div className="text-[11px] truncate" style={{ color: theme.headerSub }}>
                    {[activeClient.business_type, ...(activeClient.platforms.includes("facebook") ? ["Facebook Ads"] : []), ...(activeClient.platforms.includes("google") ? ["Google Ads"] : [])]
                      .filter(Boolean).join(" · ") || "—"}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-5">
                <Stat label="Overdue" value={headerStats.overdue} color={isDark ? "#f87171" : "#dc2626"} theme={theme} />
                <Stat label="Today" value={headerStats.today} color={isDark ? "#fbbf24" : "#b45309"} theme={theme} />
                <Stat label="Done" value={headerStats.done} color={isDark ? "#4ade80" : "#15803d"} theme={theme} />
                <button
                  onClick={() => setTaskModalOpen(true)}
                  className="flex items-center gap-1 rounded-[10px] px-3 py-2 text-[12px] font-semibold transition-all"
                  style={{
                    background: "#7c3aed", color: "#fff",
                    boxShadow: "0 2px 8px rgba(124,58,237,0.3)",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "#6d28d9";
                    e.currentTarget.style.boxShadow = "0 4px 14px rgba(124,58,237,0.45)";
                    e.currentTarget.style.transform = "translateY(-1px)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "#7c3aed";
                    e.currentTarget.style.boxShadow = "0 2px 8px rgba(124,58,237,0.3)";
                    e.currentTarget.style.transform = "translateY(0)";
                  }}
                >
                  <Plus className="h-3.5 w-3.5" /> Task
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div
            className="rounded-[14px] p-8 text-center text-sm"
            style={{ background: theme.panel, border: `1px solid ${theme.panelBorder}`, color: theme.subtleText }}
          >
            Add your first client to get started.
          </div>
        )}

        {activeClient && (
          <div className="flex items-center gap-2">
            {platformTabs.map(tab => {
              const isActive = platformFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setPlatformFilter(tab.key as any)}
                  className="rounded-[10px] px-3 py-1.5 text-[12px] font-medium transition-all"
                  style={
                    isActive
                      ? {
                          background: tab.bg,
                          border: `1.5px solid ${tab.border}`,
                          color: tab.color,
                          boxShadow: `0 0 0 3px ${tab.glow}`,
                        }
                      : {
                          background: theme.tabInactiveBg,
                          border: `1.5px solid ${theme.tabInactiveBorder}`,
                          color: theme.tabInactiveText,
                        }
                  }
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}

        {activeClient && (
          <div>
            {sections.overdue.length > 0 && (
              <>
                <SectionLabel theme={theme}>Overdue</SectionLabel>
                {sections.overdue.map(t => <TaskCard key={t.id} task={t} section="overdue" onToggle={toggleTask} theme={theme} />)}
              </>
            )}
            {sections.today.length > 0 && (
              <>
                <SectionLabel theme={theme}>Today</SectionLabel>
                {sections.today.map(t => <TaskCard key={t.id} task={t} section="today" onToggle={toggleTask} theme={theme} />)}
              </>
            )}
            {sections.upcoming.length > 0 && (
              <>
                <SectionLabel theme={theme}>Upcoming</SectionLabel>
                {sections.upcoming.map(t => <TaskCard key={t.id} task={t} section="upcoming" onToggle={toggleTask} theme={theme} />)}
              </>
            )}
            {sections.done.length > 0 && (
              <>
                <SectionLabel theme={theme}>Done</SectionLabel>
                {sections.done.map(t => <TaskCard key={t.id} task={t} section="done" onToggle={toggleTask} theme={theme} />)}
              </>
            )}
            {sections.overdue.length + sections.today.length + sections.upcoming.length + sections.done.length === 0 && (
              <div className="mt-8 text-center text-sm" style={{ color: theme.emptyText }}>
                No tasks yet. Click <span style={{ color: theme.addBtnText }}>+ Task</span> to add one.
              </div>
            )}
          </div>
        )}
      </div>

      <AddClientModal open={clientModalOpen} onOpenChange={setClientModalOpen} onSave={addClient} />
      <AddTaskModal
        open={taskModalOpen}
        onOpenChange={setTaskModalOpen}
        clients={clients}
        defaultClientId={effectiveClientId ?? undefined}
        onSave={addTask}
      />
    </div>
  );
}

function Stat({ label, value, color, theme }: { label: string; value: number; color: string; theme: Theme }) {
  return (
    <div className="text-center">
      <div className="text-[18px] font-bold leading-none" style={{ color }}>{value}</div>
      <div className="text-[10px] mt-1" style={{ color: theme.subtleText }}>{label}</div>
    </div>
  );
}
