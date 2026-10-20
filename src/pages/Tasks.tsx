import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { usePersonalTasks, useSubtasks, useTaskTemplates, type PersonalTask } from "@/hooks/useTaskExtras";
import { useTimeTracking } from "@/hooks/useTimeTracking";
import { ExpandableTaskCard } from "@/components/tasks/ExpandableTaskCard";
import { PersonalTaskModal, TemplateDialog, OverdueSummary, QuickAddTask, formatMinutes } from "@/components/tasks/TaskExtras";
import { clientMonthTime, localTaskDate, taskSection } from "@/lib/task-utils";
import { useEffect, useMemo, useState } from "react";
import { Plus, Check, MoreVertical, Pencil, Trash2, Pin, PinOff, GripVertical, ListTodo, RotateCcw, Trash, ChevronLeft } from "lucide-react";
import { useTasksData, type Task, type Client, type RoutineTask } from "@/hooks/useTasksData";
import { AddClientModal } from "@/components/tasks/AddClientModal";
import { AddTaskModal } from "@/components/tasks/AddTaskModal";
import { EditClientModal } from "@/components/tasks/EditClientModal";
import { EditTaskModal } from "@/components/tasks/EditTaskModal";
import { ConfirmDialog } from "@/components/tasks/ConfirmDialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useDesignVariant } from "@/contexts/DesignVariantContext";
import { Input } from "@/components/ui/input";
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

const todayStr = () => {
  const d = new Date();
  const y = d.getFullYear(); const m = String(d.getMonth() + 1).padStart(2, "0"); const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
};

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
function daysAgo(iso: string) {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (diff <= 0) return "today";
  if (diff === 1) return "1 day ago";
  return `${diff} days ago`;
}

// ───────── THEMES ─────────
type Theme = {
  page: string; panel: string; panelBorder: string; panelHover: string;
  mutedText: string; subtleText: string; primaryText: string; divider: string;
  chipBg: string; chipText: string; emptyText: string;
  overdueBg: string; overdueBorder: string; overdueHoverBg: string; overdueHoverBorder: string; overdueShadow: string; overdueLeft: string; overdueDue: string;
  todayBg: string; todayBorder: string; todayHoverBg: string; todayHoverBorder: string; todayShadow: string; todayLeft: string; todayDue: string;
  upcomingBg: string; upcomingBorder: string; upcomingHoverBg: string; upcomingHoverBorder: string; upcomingShadow: string; upcomingLeft: string; upcomingLeftHover: string; upcomingDue: string;
  doneBg: string; doneBorder: string; doneLeft: string;
  prioHighBg: string; prioHighText: string; prioMedBg: string; prioMedText: string; prioLowBg: string; prioLowText: string;
  doneTagBg: string; doneTagText: string;
  fbBg: string; fbText: string; ggBg: string; ggText: string; bothBg: string; bothText: string;
  clientText: string; clientActiveText: string; clientActiveBg: string; clientActiveBorder: string; clientActiveShadow: string;
  clientHoverBg: string; clientHoverBorder: string;
  badgeNeutralBg: string; badgeNeutralText: string; badgeOverdueBg: string; badgeOverdueText: string; badgeOverdueBorder: string;
  addBtnBorder: string; addBtnText: string; addBtnHoverBorder: string; addBtnHoverBg: string;
  headerBg: string; headerBorder: string; headerOrb: string;
  headerAvatarBg: string; headerAvatarText: string; headerAvatarBorder: string; headerName: string; headerSub: string;
  checkboxBorder: string; checkboxHoverBorder: string; checkDoneBg: string;
  taskTitle: string; taskTitleDone: string;
  tabInactiveBg: string; tabInactiveBorder: string; tabInactiveText: string;
  // routine
  routineBg: string; routineBorder: string; routineLeft: string; routineCheckDone: string;
  // dropdown
  menuBg: string; menuBorder: string; menuText: string; menuHoverBg: string;
};

const darkTheme: Theme = {
  page: "#0d0f1a", panel: "#111327", panelBorder: "#1e2240", panelHover: "#161829",
  mutedText: "#3d4270", subtleText: "#4b5280", primaryText: "#c4c9e8", divider: "#1e2240",
  chipBg: "#1e2240", chipText: "#6b7290", emptyText: "#4b5280",
  overdueBg: "#1a0c0c", overdueBorder: "rgba(220,38,38,0.4)", overdueHoverBg: "#200f0f", overdueHoverBorder: "rgba(220,38,38,0.7)", overdueShadow: "rgba(220,38,38,0.15)", overdueLeft: "#dc2626", overdueDue: "#f87171",
  todayBg: "#1a1408", todayBorder: "rgba(217,119,6,0.4)", todayHoverBg: "#201a0a", todayHoverBorder: "rgba(217,119,6,0.7)", todayShadow: "rgba(217,119,6,0.15)", todayLeft: "#d97706", todayDue: "#fbbf24",
  upcomingBg: "#111327", upcomingBorder: "#1e2240", upcomingHoverBg: "#161829", upcomingHoverBorder: "#5b3fd4", upcomingShadow: "rgba(124,58,237,0.12)", upcomingLeft: "#2a2d45", upcomingLeftHover: "#7c3aed", upcomingDue: "#4b5280",
  doneBg: "#0d0f1a", doneBorder: "#161829", doneLeft: "#161829",
  prioHighBg: "rgba(220,38,38,0.15)", prioHighText: "#f87171",
  prioMedBg: "rgba(217,119,6,0.15)", prioMedText: "#fbbf24",
  prioLowBg: "#1e2240", prioLowText: "#6b7290",
  doneTagBg: "rgba(22,163,74,0.15)", doneTagText: "#4ade80",
  fbBg: "#0c1828", fbText: "#60a5fa", ggBg: "#180c0c", ggText: "#f87171", bothBg: "#1a1040", bothText: "#a78bfa",
  clientText: "#8b92b8", clientActiveText: "#d4bbff", clientActiveBg: "#1a1040", clientActiveBorder: "#5b3fd4",
  clientActiveShadow: "inset 0 0 0 1px rgba(124,58,237,0.15)",
  clientHoverBg: "#161829", clientHoverBorder: "#2a2d45",
  badgeNeutralBg: "#1e2240", badgeNeutralText: "#4b5280",
  badgeOverdueBg: "rgba(220,38,38,0.2)", badgeOverdueText: "#f87171", badgeOverdueBorder: "rgba(220,38,38,0.3)",
  addBtnBorder: "#2a1f5a", addBtnText: "#6d28d9", addBtnHoverBorder: "#7c3aed", addBtnHoverBg: "#130d2a",
  headerBg: "linear-gradient(135deg, #1a1040, #0f1535)", headerBorder: "#5b3fd4", headerOrb: "rgba(124,58,237,0.08)",
  headerAvatarBg: "rgba(124,58,237,0.25)", headerAvatarText: "#c4b5fd", headerAvatarBorder: "rgba(124,58,237,0.4)",
  headerName: "#e9d5ff", headerSub: "#7c6fd0",
  checkboxBorder: "#2a2d45", checkboxHoverBorder: "#7c3aed", checkDoneBg: "#7c3aed",
  taskTitle: "#c4c9e8", taskTitleDone: "#3d4270",
  tabInactiveBg: "#111327", tabInactiveBorder: "#1e2240", tabInactiveText: "#4b5280",
  routineBg: "#111820", routineBorder: "#1e3040", routineLeft: "#0891b2", routineCheckDone: "#0891b2",
  menuBg: "#161829", menuBorder: "#2a2d45", menuText: "#c4c9e8", menuHoverBg: "#1e2240",
};

const lightTheme: Theme = {
  page: "#ffffff", panel: "#f8f9fc", panelBorder: "#e4e7ef", panelHover: "#eef0f7",
  mutedText: "#8b92a8", subtleText: "#9ca3af", primaryText: "#1f2937", divider: "#e4e7ef",
  chipBg: "#eef0f7", chipText: "#6b7280", emptyText: "#9ca3af",
  overdueBg: "#fef2f2", overdueBorder: "rgba(220,38,38,0.25)", overdueHoverBg: "#fee2e2", overdueHoverBorder: "rgba(220,38,38,0.5)", overdueShadow: "rgba(220,38,38,0.1)", overdueLeft: "#dc2626", overdueDue: "#dc2626",
  todayBg: "#fffbeb", todayBorder: "rgba(217,119,6,0.25)", todayHoverBg: "#fef3c7", todayHoverBorder: "rgba(217,119,6,0.5)", todayShadow: "rgba(217,119,6,0.1)", todayLeft: "#d97706", todayDue: "#b45309",
  upcomingBg: "#ffffff", upcomingBorder: "#e4e7ef", upcomingHoverBg: "#faf8ff", upcomingHoverBorder: "#a78bfa", upcomingShadow: "rgba(124,58,237,0.08)", upcomingLeft: "#d1d5db", upcomingLeftHover: "#7c3aed", upcomingDue: "#9ca3af",
  doneBg: "#f8f9fc", doneBorder: "#e4e7ef", doneLeft: "#e4e7ef",
  prioHighBg: "#fee2e2", prioHighText: "#b91c1c", prioMedBg: "#fef3c7", prioMedText: "#b45309", prioLowBg: "#eef0f7", prioLowText: "#6b7280",
  doneTagBg: "#dcfce7", doneTagText: "#15803d",
  fbBg: "#dbeafe", fbText: "#1d4ed8", ggBg: "#fee2e2", ggText: "#b91c1c", bothBg: "#ede9fe", bothText: "#6d28d9",
  clientText: "#4b5563", clientActiveText: "#6d28d9", clientActiveBg: "#f3efff", clientActiveBorder: "#a78bfa",
  clientActiveShadow: "inset 0 0 0 1px rgba(124,58,237,0.1)",
  clientHoverBg: "#eef0f7", clientHoverBorder: "#d1d5db",
  badgeNeutralBg: "#eef0f7", badgeNeutralText: "#6b7280",
  badgeOverdueBg: "#fee2e2", badgeOverdueText: "#b91c1c", badgeOverdueBorder: "rgba(220,38,38,0.3)",
  addBtnBorder: "#c4b5fd", addBtnText: "#7c3aed", addBtnHoverBorder: "#7c3aed", addBtnHoverBg: "#f3efff",
  headerBg: "linear-gradient(135deg, #f3efff, #faf8ff)", headerBorder: "#c4b5fd", headerOrb: "rgba(124,58,237,0.1)",
  headerAvatarBg: "#ede9fe", headerAvatarText: "#6d28d9", headerAvatarBorder: "rgba(124,58,237,0.3)",
  headerName: "#4c1d95", headerSub: "#7c6fd0",
  checkboxBorder: "#d1d5db", checkboxHoverBorder: "#7c3aed", checkDoneBg: "#7c3aed",
  taskTitle: "#1f2937", taskTitleDone: "#9ca3af",
  tabInactiveBg: "#ffffff", tabInactiveBorder: "#e4e7ef", tabInactiveText: "#6b7280",
  routineBg: "#ecfeff", routineBorder: "#a5f3fc", routineLeft: "#0891b2", routineCheckDone: "#0891b2",
  menuBg: "#ffffff", menuBorder: "#e4e7ef", menuText: "#1f2937", menuHoverBg: "#f3f4f6",
};

function sectionStyles(theme: Theme) {
  return {
    overdue: { base: { background: theme.overdueBg, border: `1.5px solid ${theme.overdueBorder}`, borderLeft: `3px solid ${theme.overdueLeft}` }, hoverBg: theme.overdueHoverBg, hoverBorder: theme.overdueHoverBorder, hoverShadow: theme.overdueShadow },
    today:   { base: { background: theme.todayBg, border: `1.5px solid ${theme.todayBorder}`, borderLeft: `3px solid ${theme.todayLeft}` }, hoverBg: theme.todayHoverBg, hoverBorder: theme.todayHoverBorder, hoverShadow: theme.todayShadow },
    upcoming:{ base: { background: theme.upcomingBg, border: `1.5px solid ${theme.upcomingBorder}`, borderLeft: `3px solid ${theme.upcomingLeft}` }, hoverBg: theme.upcomingHoverBg, hoverBorder: theme.upcomingHoverBorder, hoverShadow: theme.upcomingShadow, hoverLeft: theme.upcomingLeftHover },
    done:    { base: { background: theme.doneBg, border: `1.5px solid ${theme.doneBorder}`, borderLeft: `3px solid ${theme.doneLeft}`, opacity: 0.55 } },
  } as const;
}

function priorityTagStyle(priority: string, theme: Theme) {
  switch (priority) {
    case "critical":
    case "high": return { background: theme.prioHighBg, color: theme.prioHighText };
    case "medium": return { background: theme.prioMedBg, color: theme.prioMedText };
    default: return { background: theme.prioLowBg, color: theme.prioLowText };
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

// ─────────────── Task card with kebab menu ───────────────
interface TaskCardProps {
  task: Task;
  section: "overdue" | "today" | "upcoming" | "done";
  onToggle: (t: Task) => void;
  onEdit: (t: Task) => void;
  onDelete: (t: Task) => void;
  theme: Theme;
}

function TaskCard({ task, section, onToggle, onEdit, onDelete, theme }: TaskCardProps) {
  const styles = sectionStyles(theme)[section];
  const ptag = platformTagStyle(task.platform, theme);
  const ptyStyle = priorityTagStyle(task.priority, theme);
  const isDone = task.status === "done";
  const [hover, setHover] = useState(false);

  return (
    <div
      className="group relative rounded-[12px] px-[14px] py-3 mb-[7px] transition-all duration-200"
      style={styles.base as React.CSSProperties}
      onMouseEnter={(e) => {
        setHover(true);
        if (section === "done") return;
        const s: any = styles;
        e.currentTarget.style.background = s.hoverBg;
        e.currentTarget.style.border = `1.5px solid ${s.hoverBorder}`;
        e.currentTarget.style.borderLeft = `3px solid ${section === "upcoming" ? s.hoverLeft : (styles.base as any).borderLeft.split(" ")[2]}`;
        e.currentTarget.style.boxShadow = `0 4px 16px ${s.hoverShadow}`;
      }}
      onMouseLeave={(e) => {
        setHover(false);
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
          style={isDone
            ? { background: theme.checkDoneBg, color: "#fff", border: `2px solid ${theme.checkDoneBg}` }
            : { border: `2px solid ${theme.checkboxBorder}`, background: "transparent" }}
        >
          {isDone && <Check className="h-3 w-3" strokeWidth={3} />}
        </button>

        <div className="flex-1 min-w-0">
          <div
            className="text-[12px] font-medium cursor-pointer hover:underline"
            onClick={() => onEdit(task)}
            style={{ color: isDone ? theme.taskTitleDone : theme.taskTitle, textDecoration: isDone ? "line-through" : "none" }}
          >
            {task.title}
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {ptag && <span className="rounded px-1.5 py-0.5 text-[10px] font-medium" style={{ background: ptag.background, color: ptag.color }}>{ptag.label}</span>}
            <span className="rounded px-1.5 py-0.5 text-[10px] font-medium capitalize" style={ptyStyle}>{task.priority}</span>
            {isDone && <span className="rounded px-1.5 py-0.5 text-[10px] font-medium" style={{ background: theme.doneTagBg, color: theme.doneTagText }}>Done</span>}
            <span className="ml-auto text-[10px]" style={{ color: dueColor(section, theme) }}>{formatDue(task.due_date)}</span>
          </div>
        </div>
      </div>

      {/* Kebab */}
      <div className={`absolute top-2 right-2 transition-opacity ${hover ? "opacity-100" : "opacity-0"}`}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="rounded p-1 hover:bg-black/10" style={{ color: theme.subtleText }}>
              <MoreVertical className="h-3.5 w-3.5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" style={{ background: theme.menuBg, border: `1px solid ${theme.menuBorder}`, color: theme.menuText }}>
            <DropdownMenuItem onClick={() => onEdit(task)} className="text-xs cursor-pointer">
              <Pencil className="h-3.5 w-3.5 mr-2" /> Edit
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onDelete(task)} className="text-xs cursor-pointer text-red-500 focus:text-red-500">
              <Trash2 className="h-3.5 w-3.5 mr-2" /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

function SectionLabel({ children, theme }: { children: React.ReactNode; theme: Theme }) {
  return (
    <div className="flex items-center gap-3 mb-2 mt-4">
      <span className="text-[10px] uppercase tracking-[1.2px] font-semibold" style={{ color: theme.mutedText }}>{children}</span>
      <span className="flex-1 h-px" style={{ background: theme.divider }} />
    </div>
  );
}

// ─────────────── Sortable Client item ───────────────
interface SortableClientProps {
  client: Client;
  isActive: boolean;
  totalCount: number;
  overdueCount: number;
  theme: Theme;
  onSelect: () => void;
  onEdit: () => void;
  onTrash: () => void;
  onTogglePin: () => void;
}

function SortableClient({ client, isActive, totalCount, overdueCount, theme, onSelect, onEdit, onTrash, onTogglePin }: SortableClientProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: client.id });
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.8 : 1,
    zIndex: isDragging ? 10 : "auto",
  };

  const baseStyle: React.CSSProperties = isActive
    ? { background: theme.clientActiveBg, border: `1.5px solid ${theme.clientActiveBorder}`, boxShadow: theme.clientActiveShadow }
    : { background: "transparent", border: "1.5px solid transparent" };

  if (client.is_pinned) {
    baseStyle.borderLeft = "2px solid #7c3aed";
  }

  return (
    <div
      ref={setNodeRef}
      style={{ ...style, ...baseStyle, transform: `${style.transform || ""} ${isDragging ? "scale(1.02)" : ""}`.trim() }}
      className="group relative flex items-center gap-1 rounded-[10px] pr-1 pl-1 py-1.5 transition-all"
      onMouseEnter={(e) => {
        if (!isActive && !isDragging) {
          e.currentTarget.style.background = theme.clientHoverBg;
          e.currentTarget.style.borderColor = theme.clientHoverBorder;
          if (client.is_pinned) e.currentTarget.style.borderLeft = "2px solid #7c3aed";
        }
      }}
      onMouseLeave={(e) => {
        if (!isActive && !isDragging) {
          e.currentTarget.style.background = "transparent";
          e.currentTarget.style.borderColor = "transparent";
          if (client.is_pinned) e.currentTarget.style.borderLeft = "2px solid #7c3aed";
        }
      }}
    >
      <button
        {...attributes} {...listeners}
        className="opacity-0 group-hover:opacity-100 cursor-grab active:cursor-grabbing transition-opacity p-0.5"
        style={{ color: theme.mutedText }}
        aria-label="Drag"
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>

      <button onClick={onSelect} className="flex-1 flex items-center gap-2 min-w-0 text-left">
        <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: client.color }} />
        {client.is_pinned && <Pin className="h-3 w-3 shrink-0" style={{ color: "#7c3aed" }} />}
        <span className="flex-1 truncate text-[12px]" style={{ color: isActive ? theme.clientActiveText : theme.clientText }}>
          {client.name}
        </span>
        {totalCount > 0 && (
          <span className="text-[10px] font-semibold rounded px-1.5 py-0.5"
            style={overdueCount > 0
              ? { background: theme.badgeOverdueBg, color: theme.badgeOverdueText, border: `1px solid ${theme.badgeOverdueBorder}` }
              : { background: theme.badgeNeutralBg, color: theme.badgeNeutralText }}>
            {totalCount}
          </span>
        )}
      </button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="opacity-0 group-hover:opacity-100 transition-opacity rounded p-0.5" style={{ color: theme.subtleText }}>
            <MoreVertical className="h-3.5 w-3.5" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" style={{ background: theme.menuBg, border: `1px solid ${theme.menuBorder}`, color: theme.menuText }}>
          <DropdownMenuItem onClick={onEdit} className="text-xs cursor-pointer">
            <Pencil className="h-3.5 w-3.5 mr-2" /> Edit
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onTogglePin} className="text-xs cursor-pointer">
            {client.is_pinned ? <><PinOff className="h-3.5 w-3.5 mr-2" /> Unpin</> : <><Pin className="h-3.5 w-3.5 mr-2" /> Pin</>}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={onTrash} className="text-xs cursor-pointer text-red-500 focus:text-red-500">
            <Trash2 className="h-3.5 w-3.5 mr-2" /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

// ─────────────── MAIN ───────────────
export default function Tasks() {
  const {
    workspaceId, clients, trashedClients, tasks, routineTasks, loading,
    addClient, updateClient, trashClient, restoreClient, purgeClient, togglePinClient, reorderClients,
    addTask, addTasksBulk, updateTask, patchTaskLocal, reorderTasks, deleteTask, toggleTask,
    addRoutineTask, updateRoutineTask, deleteRoutineTask, toggleRoutineCompletion, isRoutineCompletedToday,
  } = useTasksData();
  const { isDark } = useDesignVariant();
  const theme = isDark ? darkTheme : lightTheme;

  const { user } = useAuth();
  const personal = usePersonalTasks(workspaceId);
  const steps = useSubtasks(workspaceId);
  const templates = useTaskTemplates(workspaceId);
  const time = useTimeTracking(null);
  const [view, setView] = useState<"today" | "personal" | "client">("today");
  const [personalOpen, setPersonalOpen] = useState(false);
  const [editingPersonal, setEditingPersonal] = useState<PersonalTask | null>(null);
  const [templateOpen, setTemplateOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [summary, setSummary] = useState(false);
  const [date, setDate] = useState(localTaskDate());
  useEffect(() => { const timer = window.setInterval(() => setDate(localTaskDate()), 30000); return () => window.clearInterval(timer); }, []);
  const visibleTasks = tasks.filter(t => clients.some(c => c.id === t.client_id));
  const combined = [...visibleTasks, ...personal.personalTasks].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  const overdueCount = combined.filter(t => taskSection(t, date) === "overdue").length;
  const todayCount = combined.filter(t => taskSection(t, date) === "today").length;
  useEffect(() => {
    if (loading || personal.personalLoading || !workspaceId || !user) return;
    const key = `adliq_task_summary_${user.id}_${workspaceId}`;
    if (localStorage.getItem(key) !== date && (overdueCount || todayCount)) { setSummary(true); localStorage.setItem(key, date); }
  }, [loading, personal.personalLoading, workspaceId, user, date, overdueCount, todayCount]);
  const report = async (action: Promise<any>) => { const error = await action; if (error) toast.error(error.message || "Unable to save"); return error; };
  const [activeClientId, setActiveClientId] = useState<string | null>(null);
  const [platformFilter, setPlatformFilter] = useState<"all" | "facebook" | "google" | "routine">("all");

  // Modals
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editClientOpen, setEditClientOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [editTaskOpen, setEditTaskOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Confirms
  const [trashConfirmClient, setTrashConfirmClient] = useState<Client | null>(null);
  const [purgeConfirmClient, setPurgeConfirmClient] = useState<Client | null>(null);
  const [deleteTaskConfirm, setDeleteTaskConfirm] = useState<Task | null>(null);
  const [deleteRoutineConfirm, setDeleteRoutineConfirm] = useState<RoutineTask | null>(null);

  // Trash panel
  const [trashOpen, setTrashOpen] = useState(false);

  const effectiveClientId = activeClientId ?? clients[0]?.id ?? null;
  const activeClient: Client | undefined = clients.find(c => c.id === effectiveClientId);

  const overdueByClient = useMemo(() => {
    const map = new Map<string, number>();
    tasks.forEach(t => { if (classifyTask(t) === "overdue") map.set(t.client_id, (map.get(t.client_id) ?? 0) + 1); });
    return map;
  }, [tasks, date]);

  const totalByClient = useMemo(() => {
    const map = new Map<string, number>();
    tasks.forEach(t => { if (t.status !== "done") map.set(t.client_id, (map.get(t.client_id) ?? 0) + 1); });
    return map;
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    if (!effectiveClientId) return [];
    return tasks.filter(t => {
      if (t.client_id !== effectiveClientId) return false;
      if (platformFilter === "all" || platformFilter === "routine") return true;
      return t.platform === platformFilter || t.platform === "both";
    });
  }, [tasks, effectiveClientId, platformFilter]);

  const sevenDaysAgo = useMemo(() => {
    const d = new Date(); d.setDate(d.getDate() - 7); return d.toISOString();
  }, []);

  const sections = useMemo(() => {
    const overdue: Task[] = [], today: Task[] = [], upcoming: Task[] = [], done: Task[] = [];
    filteredTasks.forEach(t => {
      const c = classifyTask(t);
      if (c === "done") { if (t.completed_at && t.completed_at >= sevenDaysAgo) done.push(t); }
      else if (c === "overdue") overdue.push(t);
      else if (c === "today") today.push(t);
      else upcoming.push(t);
    });
    return { overdue, today, upcoming, done };
  }, [filteredTasks, sevenDaysAgo, date]);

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
  }, [tasks, effectiveClientId, sevenDaysAgo, date]);

  const platformTabs = isDark
    ? [
        { key: "all", label: "All", icon: null, border: "#7c3aed", bg: "#1a1040", color: "#a78bfa", glow: "rgba(124,58,237,0.1)" },
        { key: "facebook", label: "Facebook Ads", icon: null, border: "#1877f2", bg: "#0c1828", color: "#60a5fa", glow: "rgba(24,119,242,0.1)" },
        { key: "google", label: "Google Ads", icon: null, border: "#ea4335", bg: "#180c0c", color: "#f87171", glow: "rgba(234,67,53,0.1)" },
        { key: "routine", label: "Daily Routine", icon: <ListTodo className="h-3.5 w-3.5" />, border: "#0891b2", bg: "#082834", color: "#22d3ee", glow: "rgba(8,145,178,0.15)" },
      ] as const
    : [
        { key: "all", label: "All", icon: null, border: "#7c3aed", bg: "#f3efff", color: "#6d28d9", glow: "rgba(124,58,237,0.12)" },
        { key: "facebook", label: "Facebook Ads", icon: null, border: "#1877f2", bg: "#dbeafe", color: "#1d4ed8", glow: "rgba(24,119,242,0.12)" },
        { key: "google", label: "Google Ads", icon: null, border: "#ea4335", bg: "#fee2e2", color: "#b91c1c", glow: "rgba(234,67,53,0.12)" },
        { key: "routine", label: "Daily Routine", icon: <ListTodo className="h-3.5 w-3.5" />, border: "#0891b2", bg: "#ecfeff", color: "#0e7490", glow: "rgba(8,145,178,0.15)" },
      ] as const;

  // ──────── DnD ────────
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  const pinned = clients.filter(c => c.is_pinned && c.name.toLowerCase().includes(search.toLowerCase()));
  const unpinned = clients.filter(c => !c.is_pinned && c.name.toLowerCase().includes(search.toLowerCase()));

  const handleDragEnd = (event: DragEndEvent, group: "pinned" | "unpinned") => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const list = group === "pinned" ? pinned : unpinned;
    const oldIdx = list.findIndex(c => c.id === active.id);
    const newIdx = list.findIndex(c => c.id === over.id);
    if (oldIdx < 0 || newIdx < 0) return;
    const newList = arrayMove(list, oldIdx, newIdx);
    const reordered = new Map(newList.map((client, index) => [client.id, index]));
    const remaining = clients.filter(client => !reordered.has(client.id));
    const merged = [...newList, ...remaining];
    reorderClients(merged);
  };

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "n" || event.ctrlKey || event.metaKey || event.altKey || (event.target instanceof HTMLElement && (event.target.closest("input,textarea,select,[role=dialog]") || event.target.isContentEditable))) return;
      event.preventDefault();
      if (view === "client" && activeClient) setTaskModalOpen(true);
      else { setEditingPersonal(null); setPersonalOpen(true); }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [view, activeClient]);
  const renderTask = (task: Task | PersonalTask, parentType: "client" | "personal") => {
    const isPersonal = parentType === "personal";
    return <ExpandableTaskCard key={task.id} task={task} parentType={parentType}
      label={isPersonal ? "My Tasks" : clients.find(c => c.id === (task as Task).client_id)?.name}
      subtasks={steps.subtasks.filter(s => s.parent_id === task.id && s.parent_type === parentType)}
      onToggle={() => void report(isPersonal ? personal.togglePersonal(task as PersonalTask) : toggleTask(task as Task))}
      onEdit={() => { if (isPersonal) { setEditingPersonal(task as PersonalTask); setPersonalOpen(true); } else { setEditingTask(task as Task); setEditTaskOpen(true); } }}
      onDelete={() => { if (isPersonal) { if (window.confirm("Delete task?")) void report(personal.removePersonal(task.id)); } else setDeleteTaskConfirm(task as Task); }}
      onSaveNotes={notes => isPersonal ? personal.updatePersonal(task.id, { notes }) : patchTaskLocal(task.id, { notes })}
      onAddSubtask={title => steps.addSubtask(task.id, parentType, title)} onToggleSubtask={steps.toggleSubtask} onDeleteSubtask={steps.deleteSubtask}
      onAddMinutes={async minutes => {
        const error = isPersonal ? await personal.updatePersonal(task.id, { time_spent_minutes: (task.time_spent_minutes ?? 0) + minutes }) : await patchTaskLocal(task.id, { time_spent_minutes: (task.time_spent_minutes ?? 0) + minutes });
        if (error || isPersonal) return error;
        const logged = await time.addManualEntry({ client_id: (task as Task).client_id, task_id: task.id, duration_minutes: minutes, notes: task.title });
        if (logged.error) { await patchTaskLocal(task.id, { time_spent_minutes: task.time_spent_minutes ?? 0 }); return logged.error; }
        return null;
      }} />;
  };
  const taskList = (items: (Task | PersonalTask)[], parentType?: "client" | "personal") => <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={event => {
    if (!event.over || event.active.id === event.over.id) return;
    const from = items.findIndex(t => t.id === event.active.id), to = items.findIndex(t => t.id === event.over?.id);
    if (from < 0 || to < 0) return;
    const ordered = arrayMove(items, from, to);
    if (parentType) void (parentType === "personal" ? personal.reorderPersonal(ordered as PersonalTask[]) : reorderTasks(ordered as Task[]));
    else {
      void personal.reorderPersonal(ordered.filter((task): task is PersonalTask => "user_id" in task));
      void reorderTasks(ordered.filter((task): task is Task => !("user_id" in task)));
    }
  }}><SortableContext items={items.map(t => t.id)} strategy={verticalListSortingStrategy}>{items.map(t => renderTask(t, parentType ?? ("user_id" in t ? "personal" : "client")))}</SortableContext></DndContext>;
  const monthlyTime = activeClient ? clientMonthTime(time.entries, activeClient.id, Number(activeClient.monthly_value ?? 0)) : null;
  return (
    <div className="-m-6 p-6 min-h-[calc(100vh-3.5rem)] flex flex-col md:flex-row gap-4" style={{ background: theme.page }}>
      {/* LEFT SIDEBAR */}
      <aside className="w-full md:w-[195px] shrink-0 rounded-[14px] p-3 flex flex-col" style={{ background: theme.panel, border: `1px solid ${theme.panelBorder}` }}>
        <Button variant={view === "today" ? "secondary" : "ghost"} className="mb-1 justify-start" onClick={() => { setView("today"); setTrashOpen(false); }}>Today <span className="ml-auto">{overdueCount + todayCount}</span></Button>
        <Input aria-label="Search clients" placeholder="Search clients" value={search} onChange={e => setSearch(e.target.value)} className="mb-3 h-8" />
        <div className="text-[10px] uppercase tracking-[1.5px] font-semibold px-1 mb-2" style={{ color: theme.mutedText }}>
          Clients
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto">
          {loading && clients.length === 0 && <div className="text-xs px-1 py-2" style={{ color: theme.subtleText }}>Loading…</div>}
          {!loading && clients.length === 0 && <div className="text-xs px-1 py-2" style={{ color: theme.subtleText }}>No clients yet</div>}

          {/* Pinned group */}
          {pinned.length > 0 && (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(e) => handleDragEnd(e, "pinned")}>
              <SortableContext items={pinned.map(c => c.id)} strategy={verticalListSortingStrategy}>
                {pinned.map(c => (
                  <SortableClient
                    key={c.id}
                    client={c}
                    isActive={view === "client" && c.id === effectiveClientId}
                    totalCount={totalByClient.get(c.id) ?? 0}
                    overdueCount={overdueByClient.get(c.id) ?? 0}
                    theme={theme}
                    onSelect={() => { setActiveClientId(c.id); setView("client"); setTrashOpen(false); }}
                    onEdit={() => { setEditingClient(c); setEditClientOpen(true); }}
                    onTrash={() => setTrashConfirmClient(c)}
                    onTogglePin={() => togglePinClient(c)}
                  />
                ))}
              </SortableContext>
            </DndContext>
          )}

          {pinned.length > 0 && unpinned.length > 0 && (
            <div className="my-1 h-px" style={{ background: theme.divider }} />
          )}

          {/* Unpinned group */}
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(e) => handleDragEnd(e, "unpinned")}>
            <SortableContext items={unpinned.map(c => c.id)} strategy={verticalListSortingStrategy}>
              {unpinned.map(c => (
                <SortableClient
                  key={c.id}
                  client={c}
                  isActive={view === "client" && c.id === effectiveClientId}
                  totalCount={totalByClient.get(c.id) ?? 0}
                  overdueCount={overdueByClient.get(c.id) ?? 0}
                  theme={theme}
                  onSelect={() => { setActiveClientId(c.id); setView("client"); setTrashOpen(false); }}
                  onEdit={() => { setEditingClient(c); setEditClientOpen(true); }}
                  onTrash={() => setTrashConfirmClient(c)}
                  onTogglePin={() => togglePinClient(c)}
                />
              ))}
            </SortableContext>
          </DndContext>
        </div>

        <div className="mt-4 border-t pt-3 text-xs text-muted-foreground">PERSONAL</div>
        <Button variant={view === "personal" ? "secondary" : "ghost"} className="justify-start" onClick={() => { setView("personal"); setTrashOpen(false); }}>My Tasks <span className="ml-auto">{personal.personalTasks.filter(t => t.status !== "done").length}</span></Button>
        <button onClick={() => setClientModalOpen(true)}
          className="mt-2 w-full rounded-[10px] py-2 text-[12px] font-medium transition-all"
          style={{ border: `1.5px dashed ${theme.addBtnBorder}`, color: theme.addBtnText, background: "transparent" }}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = theme.addBtnHoverBorder; e.currentTarget.style.background = theme.addBtnHoverBg; }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = theme.addBtnBorder; e.currentTarget.style.background = "transparent"; }}>
          + Add Client
        </button>

        {/* Trash button */}
        <button
          onClick={() => setTrashOpen(true)}
          className="mt-2 w-full flex items-center justify-center gap-1.5 rounded-[10px] py-1.5 text-[11px] font-medium transition-all"
          style={{ color: theme.subtleText, background: "transparent", border: `1px solid ${theme.divider}` }}
        >
          <Trash className="h-3 w-3" /> Trash ({trashedClients.length})
        </button>
      </aside>

      {/* MAIN */}
      <div className="flex-1 min-w-0 space-y-4">
        {summary && <OverdueSummary overdue={overdueCount} today={todayCount} onDismiss={() => setSummary(false)} onOpenToday={() => { setView("today"); setTrashOpen(false); setSummary(false); }} />}
        {trashOpen ? (
          <TrashPanel
            theme={theme}
            trashedClients={trashedClients}
            onClose={() => setTrashOpen(false)}
            onRestore={(id) => restoreClient(id)}
            onPurge={(c) => setPurgeConfirmClient(c)}
          />
        ) : view !== "client" ? (
          <>
            <header className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
              <div><h1 className="text-xl">{view === "today" ? "Today" : "My Tasks"}</h1><p className="mt-1 text-sm text-muted-foreground">{date} · {view === "today" ? `${overdueCount} overdue · ${todayCount} today` : `${personal.personalTasks.filter(t => t.status === "done").length} done`}</p></div>
              <Button onClick={() => { setEditingPersonal(null); setPersonalOpen(true); }}><Plus />Personal task</Button>
            </header>
            {view === "personal" && <QuickAddTask onAdd={title => personal.addPersonal({ title, due_date: date })} />}
            {(["overdue", "today", "upcoming", "done"] as const).filter(section => view === "personal" || section === "overdue" || section === "today").map(section => {
              const items = (view === "personal" ? personal.personalTasks : combined).filter(t => taskSection(t, date) === section);
              return items.length > 0 ? <section key={section}><h2 className="mb-2 text-xs capitalize text-muted-foreground">{section} · {items.length}</h2>{taskList(items, view === "personal" ? "personal" : undefined)}</section> : null;
            })}
            {view === "today" && <section><h2 className="mb-2 text-xs text-muted-foreground">Daily Routine</h2>{routineTasks.filter(r => clients.some(c => c.id === r.client_id)).map(r => <div key={r.id} className="mb-2 flex items-center gap-3 rounded-lg border bg-card p-3"><Checkbox checked={isRoutineCompletedToday(r.id)} onCheckedChange={() => void report(toggleRoutineCompletion(r.id))} aria-label={`Complete ${r.title}`} /><span className="flex-1 text-sm">{r.title}</span><span className="text-xs text-muted-foreground">{clients.find(c => c.id === r.client_id)?.name}</span></div>)}</section>}
            {combined.length === 0 && !loading && <p className="text-sm text-muted-foreground">No tasks yet.</p>}
          </>
        ) : activeClient ? (
          <>
            <ClientHeader theme={theme} client={activeClient} stats={headerStats} isDark={isDark} onAddTask={() => setTaskModalOpen(true)} />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">This month: {formatMinutes(monthlyTime?.minutes ?? 0)} · {monthlyTime?.hourlyRate == null ? "—" : `$${monthlyTime.hourlyRate.toFixed(2)}/hour`}</span>
              <Button variant="outline" size="sm" onClick={() => setTemplateOpen(true)}>Apply template</Button>
            </div>
            <QuickAddTask onAdd={title => addTask({ client_id: activeClient.id, title, platform: null, priority: "normal", due_date: date, assigned_to: null, notes: null })} />
            <div className="flex items-center gap-2 flex-wrap">
              {platformTabs.map(tab => {
                const isActive = platformFilter === tab.key;
                return (
                  <button key={tab.key} onClick={() => setPlatformFilter(tab.key as any)}
                    className="rounded-[10px] px-3 py-1.5 text-[12px] font-medium transition-all flex items-center gap-1.5"
                    style={isActive
                      ? { background: tab.bg, border: `1.5px solid ${tab.border}`, color: tab.color, boxShadow: `0 0 0 3px ${tab.glow}` }
                      : { background: theme.tabInactiveBg, border: `1.5px solid ${theme.tabInactiveBorder}`, color: theme.tabInactiveText }}>
                    {tab.icon}{tab.label}
                  </button>
                );
              })}
            </div>

            {platformFilter === "routine" ? (
              <RoutineList
                theme={theme}
                clientId={activeClient.id}
                routineTasks={routineTasks.filter(r => r.client_id === activeClient.id)}
                isCompleted={isRoutineCompletedToday}
                onToggle={toggleRoutineCompletion}
                onAdd={(title) => addRoutineTask(activeClient.id, title)}
                onUpdate={updateRoutineTask}
                onDelete={(rt) => setDeleteRoutineConfirm(rt)}
              />
            ) : (
              <div>
                {(["overdue", "today", "upcoming", "done"] as const).map(section => sections[section].length > 0 ? <section key={section}><SectionLabel theme={theme}>{section}</SectionLabel>{taskList(sections[section], "client")}</section> : null)}
                {sections.overdue.length + sections.today.length + sections.upcoming.length + sections.done.length === 0 && (
                  <div className="mt-8 text-center text-sm" style={{ color: theme.emptyText }}>
                    No tasks yet. Click <span style={{ color: theme.addBtnText }}>+ Task</span> to add one.
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="rounded-[14px] p-8 text-center text-sm" style={{ background: theme.panel, border: `1px solid ${theme.panelBorder}`, color: theme.subtleText }}>
            Add your first client to get started.
          </div>
        )}
      </div>

      <PersonalTaskModal open={personalOpen} onOpenChange={setPersonalOpen} task={editingPersonal} onSave={input => editingPersonal ? personal.updatePersonal(editingPersonal.id, input) : personal.addPersonal(input)} />
      <TemplateDialog open={templateOpen} onOpenChange={setTemplateOpen} clientName={activeClient?.name ?? ""} templates={templates.templates} onApply={template => activeClient ? addTasksBulk(activeClient.id, template.items) : Promise.resolve(new Error("Select client"))} onSave={templates.saveTemplate} onUpdate={templates.updateTemplate} onDelete={templates.deleteTemplate} />
      {/* Modals */}
      <AddClientModal open={clientModalOpen} onOpenChange={setClientModalOpen} onSave={addClient} />
      <AddTaskModal open={taskModalOpen} onOpenChange={setTaskModalOpen} clients={clients} defaultClientId={effectiveClientId ?? undefined} onSave={addTask} />
      <EditClientModal open={editClientOpen} onOpenChange={setEditClientOpen} client={editingClient} onSave={updateClient} />
      <EditTaskModal open={editTaskOpen} onOpenChange={setEditTaskOpen} task={editingTask} onSave={updateTask} />

      <ConfirmDialog
        open={!!trashConfirmClient}
        onOpenChange={(v) => !v && setTrashConfirmClient(null)}
        title="Move client to Trash?"
        description="All tasks will be archived. You can restore the client within 30 days from Trash."
        confirmLabel="Move to Trash"
        onConfirm={() => { if (trashConfirmClient) trashClient(trashConfirmClient.id); setTrashConfirmClient(null); }}
      />

      <ConfirmDialog
        open={!!purgeConfirmClient}
        onOpenChange={(v) => !v && setPurgeConfirmClient(null)}
        title="Delete forever?"
        description="This permanently deletes the client and ALL their tasks. This cannot be undone."
        confirmLabel="Delete Forever"
        onConfirm={() => { if (purgeConfirmClient) purgeClient(purgeConfirmClient.id); setPurgeConfirmClient(null); }}
      />

      <ConfirmDialog
        open={!!deleteTaskConfirm}
        onOpenChange={(v) => !v && setDeleteTaskConfirm(null)}
        title="Delete task?"
        description="Are you sure? This cannot be undone."
        confirmLabel="Delete"
        onConfirm={() => { if (deleteTaskConfirm) deleteTask(deleteTaskConfirm.id); setDeleteTaskConfirm(null); }}
      />

      <ConfirmDialog
        open={!!deleteRoutineConfirm}
        onOpenChange={(v) => !v && setDeleteRoutineConfirm(null)}
        title="Remove from routine?"
        description="This permanently removes the task from the daily routine."
        confirmLabel="Remove"
        onConfirm={() => { if (deleteRoutineConfirm) deleteRoutineTask(deleteRoutineConfirm.id); setDeleteRoutineConfirm(null); }}
      />
    </div>
  );
}

// ─────────────── Header ───────────────
function ClientHeader({ theme, client, stats, isDark, onAddTask }: {
  theme: Theme; client: Client; stats: { overdue: number; today: number; done: number }; isDark: boolean; onAddTask: () => void;
}) {
  return (
    <div className="relative overflow-hidden rounded-[14px] p-4" style={{ background: theme.headerBg, border: `1.5px solid ${theme.headerBorder}` }}>

      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[12px] text-sm font-semibold"
            style={{ background: theme.headerAvatarBg, color: theme.headerAvatarText, border: `1.5px solid ${theme.headerAvatarBorder}` }}>
            {initials(client.name)}
          </div>
          <div className="min-w-0">
            <div className="text-[15px] font-semibold truncate flex items-center gap-1.5" style={{ color: theme.headerName }}>
              {client.is_pinned && <Pin className="h-3.5 w-3.5" style={{ color: "#7c3aed" }} />}
              {client.name}
            </div>
            <div className="text-[11px] truncate" style={{ color: theme.headerSub }}>
              {[client.business_type, ...(client.platforms.includes("facebook") ? ["Facebook Ads"] : []), ...(client.platforms.includes("google") ? ["Google Ads"] : [])].filter(Boolean).join(" · ") || "—"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-5">
          <Stat label="Overdue" value={stats.overdue} color={isDark ? "#f87171" : "#dc2626"} theme={theme} />
          <Stat label="Today" value={stats.today} color={isDark ? "#fbbf24" : "#b45309"} theme={theme} />
          <Stat label="Done" value={stats.done} color={isDark ? "#4ade80" : "#15803d"} theme={theme} />
          <button onClick={onAddTask}
            className="flex items-center gap-1 rounded-[10px] px-3 py-2 text-[12px] font-semibold transition-all"
            style={{ background: "#7c3aed", color: "#fff", boxShadow: "0 2px 8px rgba(124,58,237,0.3)" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "#6d28d9"; e.currentTarget.style.boxShadow = "0 4px 14px rgba(124,58,237,0.45)"; e.currentTarget.style.transform = "translateY(-1px)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "#7c3aed"; e.currentTarget.style.boxShadow = "0 2px 8px rgba(124,58,237,0.3)"; e.currentTarget.style.transform = "translateY(0)"; }}>
            <Plus className="h-3.5 w-3.5" /> Task
          </button>
        </div>
      </div>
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

// ─────────────── Routine List ───────────────
function RoutineList({ theme, clientId, routineTasks, isCompleted, onToggle, onAdd, onUpdate, onDelete }: {
  theme: Theme; clientId: string; routineTasks: RoutineTask[];
  isCompleted: (id: string) => boolean; onToggle: (id: string) => void;
  onAdd: (title: string) => void; onUpdate: (id: string, title: string) => void;
  onDelete: (rt: RoutineTask) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  const submit = () => {
    if (!newTitle.trim()) { setAdding(false); return; }
    onAdd(newTitle.trim());
    setNewTitle(""); setAdding(false);
  };

  return (
    <div>
      <SectionLabel theme={theme}>Daily Routine — Resets Tomorrow</SectionLabel>

      {routineTasks.length === 0 && !adding && (
        <div className="mt-2 text-center text-sm py-6" style={{ color: theme.emptyText }}>
          No routine tasks yet.
        </div>
      )}

      {routineTasks.map(rt => {
        const done = isCompleted(rt.id);
        const isEditing = editingId === rt.id;
        return (
          <div key={rt.id} className="group relative rounded-[12px] px-[14px] py-3 mb-[7px] transition-all"
            style={{ background: theme.routineBg, border: `1.5px solid ${theme.routineBorder}`, borderLeft: `3px solid ${theme.routineLeft}` }}>
            <div className="flex items-center gap-3">
              <button
                onClick={() => onToggle(rt.id)}
                className="flex h-[17px] w-[17px] items-center justify-center rounded-[5px] transition-colors"
                style={done
                  ? { background: theme.routineCheckDone, color: "#fff", border: `2px solid ${theme.routineCheckDone}` }
                  : { border: `2px solid ${theme.checkboxBorder}`, background: "transparent" }}
              >
                {done && <Check className="h-3 w-3" strokeWidth={3} />}
              </button>

              {isEditing ? (
                <Input
                  autoFocus value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  onBlur={() => { if (editTitle.trim() && editTitle !== rt.title) onUpdate(rt.id, editTitle.trim()); setEditingId(null); }}
                  onKeyDown={(e) => { if (e.key === "Enter") { (e.target as HTMLInputElement).blur(); } if (e.key === "Escape") setEditingId(null); }}
                  className="flex-1 h-7 text-[13px] bg-transparent"
                />
              ) : (
                <div className="flex-1 text-[13px] font-medium cursor-pointer"
                  onClick={() => { setEditingId(rt.id); setEditTitle(rt.title); }}
                  style={{ color: done ? theme.taskTitleDone : theme.taskTitle, textDecoration: done ? "line-through" : "none" }}>
                  {rt.title}
                </div>
              )}

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="opacity-0 group-hover:opacity-100 transition-opacity rounded p-1" style={{ color: theme.subtleText }}>
                    <MoreVertical className="h-3.5 w-3.5" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" style={{ background: theme.menuBg, border: `1px solid ${theme.menuBorder}`, color: theme.menuText }}>
                  <DropdownMenuItem onClick={() => { setEditingId(rt.id); setEditTitle(rt.title); }} className="text-xs cursor-pointer">
                    <Pencil className="h-3.5 w-3.5 mr-2" /> Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onDelete(rt)} className="text-xs cursor-pointer text-red-500 focus:text-red-500">
                    <Trash2 className="h-3.5 w-3.5 mr-2" /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        );
      })}

      {adding ? (
        <div className="mt-2 flex items-center gap-2">
          <Input
            autoFocus value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onBlur={submit}
            onKeyDown={(e) => { if (e.key === "Enter") submit(); if (e.key === "Escape") { setNewTitle(""); setAdding(false); } }}
            placeholder="Routine task title…"
            className="h-9 text-[13px]"
            style={{ background: theme.routineBg, border: `1.5px solid ${theme.routineBorder}`, color: theme.primaryText }}
          />
        </div>
      ) : (
        <button onClick={() => setAdding(true)}
          className="mt-2 w-full rounded-[10px] py-2 text-[12px] font-medium transition-all flex items-center justify-center gap-1"
          style={{ border: `1.5px dashed ${theme.routineLeft}`, color: theme.routineLeft, background: "transparent" }}>
          <Plus className="h-3.5 w-3.5" /> Add Routine Task
        </button>
      )}
    </div>
  );
}

// ─────────────── Trash Panel ───────────────
function TrashPanel({ theme, trashedClients, onClose, onRestore, onPurge }: {
  theme: Theme; trashedClients: Client[];
  onClose: () => void; onRestore: (id: string) => void; onPurge: (c: Client) => void;
}) {
  return (
    <div className="rounded-[14px] p-5" style={{ background: theme.panel, border: `1px solid ${theme.panelBorder}` }}>
      <div className="flex items-center gap-2 mb-4">
        <button onClick={onClose} className="rounded p-1 hover:bg-black/5" style={{ color: theme.subtleText }}>
          <ChevronLeft className="h-4 w-4" />
        </button>
        <Trash className="h-4 w-4" style={{ color: theme.subtleText }} />
        <div className="text-[14px] font-semibold" style={{ color: theme.primaryText }}>
          Trash ({trashedClients.length})
        </div>
        <div className="text-[11px] ml-auto" style={{ color: theme.subtleText }}>Auto-purged after 30 days</div>
      </div>

      {trashedClients.length === 0 ? (
        <div className="py-10 text-center text-sm" style={{ color: theme.emptyText }}>Trash is empty.</div>
      ) : (
        <div className="space-y-2">
          {trashedClients.map(c => (
            <div key={c.id} className="flex items-center gap-3 rounded-[10px] px-3 py-2"
              style={{ background: theme.panelHover, border: `1px solid ${theme.divider}`, opacity: 0.85 }}>
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />
              <div className="flex-1 min-w-0">
                <div className="text-[13px] truncate" style={{ color: theme.primaryText }}>{c.name}</div>
                <div className="text-[10px]" style={{ color: theme.subtleText }}>
                  Deleted {c.deleted_at ? daysAgo(c.deleted_at) : ""}
                </div>
              </div>
              <button onClick={() => onRestore(c.id)}
                className="text-[11px] font-medium rounded-[8px] px-2.5 py-1 flex items-center gap-1"
                style={{ background: "transparent", border: `1px solid ${theme.addBtnBorder}`, color: theme.addBtnText }}>
                <RotateCcw className="h-3 w-3" /> Restore
              </button>
              <button onClick={() => onPurge(c)}
                className="text-[11px] font-medium rounded-[8px] px-2.5 py-1 flex items-center gap-1"
                style={{ background: "transparent", border: "1px solid rgba(220,38,38,0.4)", color: "#dc2626" }}>
                <Trash2 className="h-3 w-3" /> Delete Forever
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
