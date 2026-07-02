import { useMemo, useState } from "react";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { Plus, Download, FileText, Search, ExternalLink, Pencil, Trash2, Flame, Snowflake, Sun } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { AddLeadDrawer } from "@/components/linkedin/AddLeadDrawer";
import { useLinkedinLeads, type LinkedinLead, type LinkedinStatus, type Temperature } from "@/hooks/useLinkedinLeads";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const STAGES: LinkedinStatus[] = [
  "To reach out",
  "Request Sent",
  "Connected",
  "Follow-up Sent",
  "In Conversation",
  "Won",
];

const BOARD_STAGES: LinkedinStatus[] = ["Request Sent", "Connected", "Follow-up Sent", "In Conversation", "Won"];

const STAGE_COLORS: Record<LinkedinStatus, string> = {
  "To reach out": "#5b6478",
  "Request Sent": "#3b82f6",
  Connected: "#8b5cf6",
  "Follow-up Sent": "#a855f7",
  "In Conversation": "#ec4899",
  Won: "#22c55e",
};

const TEMP_STYLES: Record<Temperature, { cls: string; icon: React.ReactNode }> = {
  Hot: { cls: "bg-red-500/15 text-red-400 border-red-500/30", icon: <Flame className="h-3 w-3" /> },
  Warm: { cls: "bg-amber-500/15 text-amber-400 border-amber-500/30", icon: <Sun className="h-3 w-3" /> },
  Cold: { cls: "bg-sky-500/15 text-sky-400 border-sky-500/30", icon: <Snowflake className="h-3 w-3" /> },
};

function initials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function daysBetween(iso: string) {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(0, d);
}

export default function LinkedinTracker() {
  const { leads, loading, addLead, updateLead, deleteLead } = useLinkedinLeads();
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<LinkedinLead | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return leads;
    return leads.filter((l) =>
      [l.full_name, l.company, l.position].some((f) => (f ?? "").toLowerCase().includes(q))
    );
  }, [leads, search]);

  const grouped = useMemo(() => {
    const map: Record<string, LinkedinLead[]> = {};
    for (const s of STAGES) map[s] = [];
    for (const l of filtered) {
      if (map[l.status]) map[l.status].push(l);
      else map["To reach out"].push(l);
    }
    return map;
  }, [filtered]);

  const total = leads.length;
  const inPipeline = leads.filter((l) => l.status !== "Won" && l.status !== "To reach out").length;
  const won = leads.filter((l) => l.status === "Won").length;
  const requested = leads.filter((l) => STAGES.indexOf(l.status) >= 1).length;
  const connected = leads.filter((l) => STAGES.indexOf(l.status) >= 2).length;
  const replied = leads.filter((l) => STAGES.indexOf(l.status) >= 4).length;
  const acceptRate = requested ? Math.round((connected / requested) * 100) : 0;
  const replyRate = connected ? Math.round((replied / connected) * 100) : 0;

  const handleDragStart = (e: DragStartEvent) => setActiveId(String(e.active.id));
  const handleDragEnd = (e: DragEndEvent) => {
    setActiveId(null);
    if (!e.over) return;
    const leadId = String(e.active.id);
    const newStatus = String(e.over.id) as LinkedinStatus;
    const lead = leads.find((l) => l.id === leadId);
    if (!lead || lead.status === newStatus) return;
    updateLead(leadId, { status: newStatus });
  };

  const activeLead = activeId ? leads.find((l) => l.id === activeId) ?? null : null;

  const exportCsv = () => {
    const headers = ["Name", "Company", "Position", "Status", "Temperature", "LinkedIn", "Email", "Follow-up"];
    const rows = leads.map((l) =>
      [l.full_name, l.company, l.position, l.status, l.temperature, l.linkedin_url, l.email, l.follow_up_date]
        .map((v) => `"${(v ?? "").toString().replace(/"/g, '""')}"`)
        .join(",")
    );
    const blob = new Blob([[headers.join(","), ...rows].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `linkedin-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-full bg-[#0d0e14] text-foreground -m-6 p-6 font-[DM_Sans,ui-sans-serif]" style={{ fontFamily: "'DM Sans', ui-sans-serif, system-ui" }}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">LinkedIn Outreach</h1>
          <p className="text-sm text-white/50">Track prospects through your warming funnel</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/40" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, company, role..."
              className="pl-9 w-64 bg-[#1a1c26] border-white/10 text-white placeholder:text-white/40"
            />
          </div>
          <Button variant="outline" className="border-white/10 bg-[#1a1c26] text-white/80 hover:bg-[#242735]" onClick={() => toast.info("Templates coming soon")}>
            <FileText className="h-4 w-4" />
            Templates
          </Button>
          <Button variant="outline" className="border-white/10 bg-[#1a1c26] text-white/80 hover:bg-[#242735]" onClick={exportCsv}>
            <Download className="h-4 w-4" />
            Export
          </Button>
          <Button className="bg-[#7c6ff7] hover:bg-[#6a5df0] text-white" onClick={() => { setEditing(null); setDrawerOpen(true); }}>
            <Plus className="h-4 w-4" />
            Add Contact
          </Button>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard label="In Pipeline" value={inPipeline} color="#7c6ff7" />
        <StatCard label="Accept Rate" value={`${acceptRate}%`} color="#3b82f6" />
        <StatCard label="Reply Rate" value={`${replyRate}%`} color="#ec4899" />
        <StatCard label="Won" value={won} color="#22c55e" />
      </div>

      {/* Warming Funnel */}
      <div className="rounded-xl border border-white/5 bg-[#141621] p-5 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-white">Warming Funnel</h2>
            <p className="text-xs text-white/40">{total} total contacts</p>
          </div>
        </div>
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-white/5">
          {STAGES.map((stage) => {
            const count = grouped[stage].length;
            const pct = total ? (count / total) * 100 : 0;
            if (pct === 0) return null;
            return (
              <div
                key={stage}
                className="h-full transition-all"
                style={{ width: `${pct}%`, background: STAGE_COLORS[stage] }}
                title={`${stage}: ${count}`}
              />
            );
          })}
        </div>
        <div className="mt-4 grid grid-cols-3 md:grid-cols-6 gap-3">
          {STAGES.map((stage) => (
            <div key={stage} className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full" style={{ background: STAGE_COLORS[stage] }} />
              <div className="min-w-0">
                <div className="text-xs text-white/50 truncate">{stage}</div>
                <div className="text-sm font-semibold text-white">{grouped[stage].length}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Kanban */}
      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="grid grid-flow-col auto-cols-[minmax(260px,1fr)] gap-3 overflow-x-auto pb-4">
          {BOARD_STAGES.map((stage) => (
            <KanbanColumn
              key={stage}
              stage={stage}
              cards={grouped[stage]}
              onEdit={(l) => { setEditing(l); setDrawerOpen(true); }}
              onDelete={deleteLead}
            />
          ))}
        </div>
        <DragOverlay>
          {activeLead ? <LeadCard lead={activeLead} dragging /> : null}
        </DragOverlay>
      </DndContext>

      {loading && <div className="text-center text-white/40 py-8">Loading...</div>}

      <AddLeadDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        initial={editing}
        onSubmit={async (input) => {
          if (editing) await updateLead(editing.id, input as Partial<LinkedinLead>);
          else await addLead(input);
        }}
      />
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div className="rounded-xl border border-white/5 bg-[#141621] p-4">
      <div className="flex items-center gap-2 text-xs text-white/50">
        <span className="h-2 w-2 rounded-full" style={{ background: color }} />
        {label}
      </div>
      <div className="mt-2 text-2xl font-bold text-white">{value}</div>
    </div>
  );
}

function KanbanColumn({
  stage,
  cards,
  onEdit,
  onDelete,
}: {
  stage: LinkedinStatus;
  cards: LinkedinLead[];
  onEdit: (l: LinkedinLead) => void;
  onDelete: (id: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex flex-col rounded-xl border border-white/5 bg-[#141621] transition-colors",
        isOver && "border-[#7c6ff7]/60 bg-[#1a1c2a]"
      )}
    >
      <div className="flex items-center justify-between px-3 py-3 border-b border-white/5">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ background: STAGE_COLORS[stage] }} />
          <span className="text-sm font-semibold text-white">{stage}</span>
        </div>
        <span className="text-xs font-medium text-white/60 bg-white/5 px-2 py-0.5 rounded-full">{cards.length}</span>
      </div>
      <div className="p-2 space-y-2 min-h-[200px]">
        {cards.map((l) => (
          <DraggableCard key={l.id} lead={l} onEdit={onEdit} onDelete={onDelete} />
        ))}
        {cards.length === 0 && (
          <div className="text-center text-xs text-white/30 py-8 border border-dashed border-white/5 rounded-lg">
            Drop here
          </div>
        )}
      </div>
    </div>
  );
}

function DraggableCard({
  lead,
  onEdit,
  onDelete,
}: {
  lead: LinkedinLead;
  onEdit: (l: LinkedinLead) => void;
  onDelete: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: lead.id });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={cn(isDragging && "opacity-30")}
    >
      <LeadCard lead={lead} onEdit={onEdit} onDelete={onDelete} />
    </div>
  );
}

function LeadCard({
  lead,
  dragging,
  onEdit,
  onDelete,
}: {
  lead: LinkedinLead;
  dragging?: boolean;
  onEdit?: (l: LinkedinLead) => void;
  onDelete?: (id: string) => void;
}) {
  const days = daysBetween(lead.updated_at);
  const temp = TEMP_STYLES[lead.temperature] ?? TEMP_STYLES.Warm;
  return (
    <div
      className={cn(
        "group rounded-lg border border-white/5 bg-[#1a1c26] p-3 cursor-grab active:cursor-grabbing transition-all hover:border-[#7c6ff7]/40 hover:shadow-lg hover:shadow-[#7c6ff7]/10",
        dragging && "shadow-2xl border-[#7c6ff7]/60 rotate-2"
      )}
    >
      <div className="flex items-start gap-3">
        <div className="h-9 w-9 rounded-full bg-gradient-to-br from-[#7c6ff7] to-[#4f3dd6] flex items-center justify-center text-xs font-bold text-white shrink-0">
          {lead.avatar_url ? (
            <img src={lead.avatar_url} alt="" className="h-full w-full rounded-full object-cover" />
          ) : (
            initials(lead.full_name)
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-white truncate">{lead.full_name}</div>
          <div className="text-xs text-white/50 truncate">{lead.company || "—"}</div>
        </div>
      </div>
      {lead.position && (
        <div className="mt-2 text-xs text-white/60 line-clamp-1">{lead.position}</div>
      )}
      <div className="mt-3 flex items-center justify-between">
        <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium", temp.cls)}>
          {temp.icon}
          {lead.temperature}
        </span>
        <span className="text-[10px] text-white/40">{days}d in stage</span>
      </div>
      {(lead.linkedin_url || onEdit) && (
        <div className="mt-3 flex items-center justify-between pt-2 border-t border-white/5">
          {lead.linkedin_url ? (
            <a
              href={lead.linkedin_url}
              target="_blank"
              rel="noreferrer"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 text-[11px] text-[#7c6ff7] hover:underline"
            >
              <ExternalLink className="h-3 w-3" /> LinkedIn
            </a>
          ) : <span />}
          {onEdit && (
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => { e.stopPropagation(); onEdit(lead); }}
                className="p-1 rounded hover:bg-white/10 text-white/60"
              >
                <Pencil className="h-3 w-3" />
              </button>
              <button
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => { e.stopPropagation(); onDelete?.(lead.id); }}
                className="p-1 rounded hover:bg-red-500/20 text-red-400"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
