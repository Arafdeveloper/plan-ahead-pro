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

const SECTION_STYLE: Record<string, { container: string; borderLeft: string }> = {
  overdue: {
    container: "bg-[#1a0c0c] border-[1.5px] border-[rgba(220,38,38,0.4)] hover:bg-[#200f0f] hover:border-[rgba(220,38,38,0.7)] hover:shadow-[0_4px_16px_rgba(220,38,38,0.15)]",
    borderLeft: "border-l-[3px] border-l-[#dc2626]",
  },
  today: {
    container: "bg-[#1a1408] border-[1.5px] border-[rgba(217,119,6,0.4)] hover:bg-[#201a0a] hover:border-[rgba(217,119,6,0.7)] hover:shadow-[0_4px_16px_rgba(217,119,6,0.15)]",
    borderLeft: "border-l-[3px] border-l-[#d97706]",
  },
  upcoming: {
    container: "bg-[#111327] border-[1.5px] border-[#1e2240] hover:bg-[#161829] hover:border-[#5b3fd4] hover:shadow-[0_4px_16px_rgba(124,58,237,0.12)]",
    borderLeft: "border-l-[3px] border-l-[#2a2d45] hover:border-l-[#7c3aed]",
  },
  done: {
    container: "bg-[#0d0f1a] border-[1.5px] border-[#161829] opacity-45",
    borderLeft: "border-l-[3px] border-l-[#161829]",
  },
};

function priorityTagStyle(priority: string) {
  switch (priority) {
    case "critical":
    case "high":
      return { background: "rgba(220,38,38,0.15)", color: "#f87171" };
    case "medium":
      return { background: "rgba(217,119,6,0.15)", color: "#fbbf24" };
    default:
      return { background: "#1e2240", color: "#6b7290" };
  }
}

function platformTagStyle(platform: string | null) {
  if (platform === "facebook") return { background: "#0c1828", color: "#60a5fa", label: "Facebook Ads" };
  if (platform === "google") return { background: "#180c0c", color: "#f87171", label: "Google Ads" };
  if (platform === "both") return { background: "#1a1040", color: "#a78bfa", label: "Both" };
  return null;
}

function dueColor(section: string) {
  if (section === "overdue") return "#f87171";
  if (section === "today") return "#fbbf24";
  return "#4b5280";
}

interface TaskCardProps {
  task: Task;
  section: "overdue" | "today" | "upcoming" | "done";
  onToggle: (t: Task) => void;
}

function TaskCard({ task, section, onToggle }: TaskCardProps) {
  const styles = SECTION_STYLE[section];
  const ptag = platformTagStyle(task.platform);
  const ptyStyle = priorityTagStyle(task.priority);
  const isDone = task.status === "done";

  return (
    <div className={`rounded-[12px] px-[14px] py-3 mb-[7px] transition-all duration-200 ${styles.container} ${styles.borderLeft}`}>
      <div className="flex items-start gap-3">
        <button
          onClick={() => onToggle(task)}
          aria-label="Toggle complete"
          className="mt-[2px] flex h-[17px] w-[17px] items-center justify-center rounded-[5px] transition-colors"
          style={
            isDone
              ? { background: "#7c3aed", color: "#fff", border: "2px solid #7c3aed" }
              : { border: "2px solid #2a2d45", background: "transparent" }
          }
          onMouseEnter={(e) => {
            if (!isDone) (e.currentTarget.style.borderColor = "#7c3aed");
          }}
          onMouseLeave={(e) => {
            if (!isDone) (e.currentTarget.style.borderColor = "#2a2d45");
          }}
        >
          {isDone && <Check className="h-3 w-3" strokeWidth={3} />}
        </button>

        <div className="flex-1 min-w-0">
          <div
            className="text-[12px] font-medium"
            style={{
              color: isDone ? "#3d4270" : "#c4c9e8",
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
              <span className="rounded px-1.5 py-0.5 text-[10px] font-medium" style={{ background: "rgba(22,163,74,0.15)", color: "#4ade80" }}>
                Done
              </span>
            )}
            <span className="ml-auto text-[10px]" style={{ color: dueColor(section) }}>
              {formatDue(task.due_date)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 mb-2 mt-4">
      <span className="text-[10px] uppercase tracking-[1.2px] text-[#3d4270] font-semibold">
        {children}
      </span>
      <span className="flex-1 h-px bg-[#1e2240]" />
    </div>
  );
}

export default function Tasks() {
  const { clients, tasks, loading, addClient, addTask, toggleTask } = useTasksData();
  const { isDark } = useDesignVariant();
  const [activeClientId, setActiveClientId] = useState<string | null>(null);
  const [platformFilter, setPlatformFilter] = useState<"all" | "facebook" | "google">("all");
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  // auto-select first client
  const effectiveClientId = activeClientId ?? clients[0]?.id ?? null;
  const activeClient: Client | undefined = clients.find(c => c.id === effectiveClientId);

  // counts per client (for badges)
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

  // tasks for active client + platform filter
  const filteredTasks = useMemo(() => {
    if (!effectiveClientId) return [];
    return tasks.filter(t => {
      if (t.client_id !== effectiveClientId) return false;
      if (platformFilter === "all") return true;
      return t.platform === platformFilter || t.platform === "both";
    });
  }, [tasks, effectiveClientId, platformFilter]);

  // 7-day window for done tasks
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

  // header stats (for active client, ignoring platform filter)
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

  const platformTabs = [
    { key: "all", label: "All", border: "#7c3aed", bg: "#1a1040", color: "#a78bfa", glow: "rgba(124,58,237,0.1)" },
    { key: "facebook", label: "Facebook Ads", border: "#1877f2", bg: "#0c1828", color: "#60a5fa", glow: "rgba(24,119,242,0.1)" },
    { key: "google", label: "Google Ads", border: "#ea4335", bg: "#180c0c", color: "#f87171", glow: "rgba(234,67,53,0.1)" },
  ] as const;

  return (
    <div className="-m-6 p-6 min-h-[calc(100vh-3.5rem)] flex gap-4" style={{ background: isDark ? "#0d0f1a" : "#ffffff" }}>
      {/* LEFT SIDEBAR */}
      <aside className="w-[195px] shrink-0 rounded-[14px] border border-[#1e2240] bg-[#111327] p-3 flex flex-col">
        <div className="text-[10px] uppercase tracking-[1.5px] text-[#3d4270] font-semibold px-1 mb-2">
          Clients
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto">
          {loading && clients.length === 0 && (
            <div className="text-xs text-[#4b5280] px-1 py-2">Loading…</div>
          )}
          {!loading && clients.length === 0 && (
            <div className="text-xs text-[#4b5280] px-1 py-2">No clients yet</div>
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
                        background: "#1a1040",
                        border: "1.5px solid #5b3fd4",
                        boxShadow: "inset 0 0 0 1px rgba(124,58,237,0.15)",
                      }
                    : {
                        background: "transparent",
                        border: "1.5px solid transparent",
                      }
                }
                onMouseEnter={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = "#161829";
                    e.currentTarget.style.borderColor = "#2a2d45";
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
                  style={{ color: isActive ? "#d4bbff" : "#8b92b8" }}
                >
                  {c.name}
                </span>
                {totalCount > 0 && (
                  <span
                    className="text-[10px] font-semibold rounded px-1.5 py-0.5"
                    style={
                      overdueCount > 0
                        ? { background: "rgba(220,38,38,0.2)", color: "#f87171", border: "1px solid rgba(220,38,38,0.3)" }
                        : { background: "#1e2240", color: "#4b5280" }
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
          style={{ border: "1.5px dashed #2a1f5a", color: "#6d28d9", background: "transparent" }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = "#7c3aed";
            e.currentTarget.style.background = "#130d2a";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = "#2a1f5a";
            e.currentTarget.style.background = "transparent";
          }}
        >
          + Add Client
        </button>
      </aside>

      {/* MAIN */}
      <div className="flex-1 min-w-0 space-y-4">
        {/* Client Header Card */}
        {activeClient ? (
          <div
            className="relative overflow-hidden rounded-[14px] p-4"
            style={{
              background: "linear-gradient(135deg, #1a1040, #0f1535)",
              border: "1.5px solid #5b3fd4",
            }}
          >
            <div
              className="pointer-events-none absolute"
              style={{
                top: -40, right: -40, width: 120, height: 120,
                borderRadius: "50%", background: "rgba(124,58,237,0.08)",
              }}
            />
            <div className="relative flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[12px] text-sm font-semibold"
                  style={{
                    background: "rgba(124,58,237,0.25)",
                    color: "#c4b5fd",
                    border: "1.5px solid rgba(124,58,237,0.4)",
                  }}
                >
                  {initials(activeClient.name)}
                </div>
                <div className="min-w-0">
                  <div className="text-[15px] font-semibold truncate" style={{ color: "#e9d5ff" }}>
                    {activeClient.name}
                  </div>
                  <div className="text-[11px] truncate" style={{ color: "#7c6fd0" }}>
                    {[activeClient.business_type, ...(activeClient.platforms.includes("facebook") ? ["Facebook Ads"] : []), ...(activeClient.platforms.includes("google") ? ["Google Ads"] : [])]
                      .filter(Boolean).join(" · ") || "—"}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-5">
                <Stat label="Overdue" value={headerStats.overdue} color="#f87171" />
                <Stat label="Today" value={headerStats.today} color="#fbbf24" />
                <Stat label="Done" value={headerStats.done} color="#4ade80" />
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
          <div className="rounded-[14px] border border-[#1e2240] bg-[#111327] p-8 text-center text-sm text-[#4b5280]">
            Add your first client to get started.
          </div>
        )}

        {/* Platform Tabs */}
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
                          background: "#111327",
                          border: "1.5px solid #1e2240",
                          color: "#4b5280",
                        }
                  }
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Sections */}
        {activeClient && (
          <div>
            {sections.overdue.length > 0 && (
              <>
                <SectionLabel>Overdue</SectionLabel>
                {sections.overdue.map(t => <TaskCard key={t.id} task={t} section="overdue" onToggle={toggleTask} />)}
              </>
            )}
            {sections.today.length > 0 && (
              <>
                <SectionLabel>Today</SectionLabel>
                {sections.today.map(t => <TaskCard key={t.id} task={t} section="today" onToggle={toggleTask} />)}
              </>
            )}
            {sections.upcoming.length > 0 && (
              <>
                <SectionLabel>Upcoming</SectionLabel>
                {sections.upcoming.map(t => <TaskCard key={t.id} task={t} section="upcoming" onToggle={toggleTask} />)}
              </>
            )}
            {sections.done.length > 0 && (
              <>
                <SectionLabel>Done</SectionLabel>
                {sections.done.map(t => <TaskCard key={t.id} task={t} section="done" onToggle={toggleTask} />)}
              </>
            )}
            {sections.overdue.length + sections.today.length + sections.upcoming.length + sections.done.length === 0 && (
              <div className="mt-8 text-center text-sm text-[#4b5280]">
                No tasks yet. Click <span className="text-[#a78bfa]">+ Task</span> to add one.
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

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="text-center">
      <div className="text-[18px] font-bold leading-none" style={{ color }}>{value}</div>
      <div className="text-[10px] mt-1" style={{ color: "#4b5280" }}>{label}</div>
    </div>
  );
}
