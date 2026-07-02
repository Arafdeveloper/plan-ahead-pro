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
import { Plus, Download, FileText, Search, ExternalLink, Pencil, Trash2, Flame, Snowflake, Sun, ArrowRight } from "lucide-react";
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

const STAGE_COLORS: Record<LinkedinStatus, string> = {
  "To reach out": "#5b6478",
  "Request Sent": "#3b82f6",
  Connected: "#8b5cf6",
  "Follow-up Sent": "#a855f7",
  "In Conversation": "#f59e0b",
  Won: "#22c55e",
};

const TEMP_STYLES: Record<Temperature, { cls: string; icon: React.ReactNode }> = {
  Hot: { cls: "bg-red-500/15 text-red-400 border-red-500/30", icon: <Flame className="h-3 w-3" /> },
  Warm: { cls: "bg-amber-500/15 text-amber-400 border-amber-500/30", icon: <Sun className="h-3 w-3" /> },
  Cold: { cls: "bg-sky-500/15 text-sky-400 border-sky-500/30", icon: <Snowflake className="h-3 w-3" /> },
};

function initials(name: string) {
  return name.split(" ").map((n) => n[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();
}
function daysBetween(iso: string) {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000));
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
    return leads.filter((l) => [l.full_name, l.company, l.position].some((f) => (f ?? "").toLowerCase().includes(q)));
  }, [leads, search]);

  const grouped = useMemo(() => {
    const map: Record<string, LinkedinLead[]> = {};
    for (const s of STAGES) map[s] = [];
    for (const l of filtered) (map[l.status] ?? map["To reach out"]).push(l);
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
        .map((v) => `"${(v ?? "").toString().replace(/"/g, '""')}"`).join(",")
    );
    const blob = new Blob([[headers.join(","), ...rows].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `linkedin-leads-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-full bg-[#0d0e14] text-foreground -m-6 p-6" style={{ fontFamily: "'DM Sans', ui-sans-serif, system-ui" }}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Outreach<span className="text-[#7c6ff7]">.</span></h1>
          <p className="text-sm text-white/50 mt-0.5">your LinkedIn relationship pipeline</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="border-white/10 bg-[#1a1c26] text-white/80 hover:bg-[#242735]" onClick={() => toast.info("Templates coming soon")}>
            <FileText className="h-4 w-4" /> Templates
          </Button>
          <Button variant="outline" className="border-white/10 bg-[#1a1c26] text-white/80 hover:bg-[#242735]" onClick={exportCsv}>
            <Download className="h-4 w-4" /> Export
          </Button>
          <Button className="bg-[#7c6ff7] hover:bg-[#6a5df0] text-white" onClick={() => { setEditing(null); setDrawerOpen(true); }}>
            <Plus className="h-4 w-4" /> Add contact
          </Button>
        </div>
      </div>

      {/* Warming Funnel card with inline stats */}
      <div className="rounded-2xl border border-white/5 bg-[#141621] p-5 mb-6">
        <div className="flex flex-wrap items-start justify-between gap-6 mb-5">
          <div>
            <h2 className="text-base font-semibold text-white">The warming funnel</h2>
            <p className="text-xs text-white/40 mt-0.5">Contacts heat up as they move from cold prospect to won.</p>
          </div>
          <div className="flex items-center gap-8">
            <InlineStat label="In pipeline" value={inPipeline} />
            <InlineStat label="Accept rate" value={`${acceptRate}%`} accent="#3b82f6" />
            <InlineStat label="Reply rate" value={`${replyRate}%`} accent="#ec4899" />
            <InlineStat label="Won" value={won} accent="#22c55e" />
          </div>
        </div>

        {/* Segmented funnel bars */}
        <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${STAGES.length}, minmax(0, 1fr))` }}>
          {STAGES.map((stage) => {
            const count = grouped[stage].length;
            const maxCount = Math.max(1, ...STAGES.map((s) => grouped[s].length));
            const heightPct = 20 + (count / maxCount) * 80;
            return (
              <div key={stage} className="flex items-end h-16">
                <div
                  className="w-full rounded-md flex items-center justify-center text-xs font-bold text-white transition-all"
                  style={{ height: `${heightPct}%`, background: count ? STAGE_COLORS[stage] : "rgba(255,255,255,0.05)" }}
                >
                  {count > 0 ? count : ""}
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-2 grid gap-1.5 text-[11px] text-white/50 text-center" style={{ gridTemplateColumns: `repeat(${STAGES.length}, minmax(0, 1fr))` }}>
          {STAGES.map((s) => <div key={s} className="truncate">{s}</div>)}
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-4 max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/40" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search names, roles, companies..."
          className="pl-9 bg-[#1a1c26] border-white/10 text-white placeholder:text-white/40"
        />
      </div>

      {/* Kanban */}
      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="grid grid-flow-col auto-cols-[minmax(240px,1fr)] gap-3 overflow-x-auto pb-4">
          {STAGES.map((stage) => (
            <KanbanColumn key={stage} stage={stage} cards={grouped[stage]} onEdit={(l) => { setEditing(l); setDrawerOpen(true); }} onDelete={deleteLead} onAdvance={(l) => {
              const idx = STAGES.indexOf(l.status);
              const next = STAGES[Math.min(idx + 1, STAGES.length - 1)];
              if (next !== l.status) updateLead(l.id, { status: next });
            }} />
          ))}
        </div>
        <DragOverlay>{activeLead ? <LeadCard lead={activeLead} dragging /> : null}</DragOverlay>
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

function InlineStat({ label, value, accent }: { label: string; value: string | number; accent?: string }) {
  return (
    <div className="text-right">
      <div className="text-2xl font-bold" style={{ color: accent ?? "#fff" }}>{value}</div>
      <div className="text-[10px] uppercase tracking-wider text-white/40 mt-0.5">{label}</div>
    </div>
  );
}

function KanbanColumn({ stage, cards, onEdit, onDelete, onAdvance }: { stage: LinkedinStatus; cards: LinkedinLead[]; onEdit: (l: LinkedinLead) => void; onDelete: (id: string) => void; onAdvance: (l: LinkedinLead) => void; }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const isLast = stage === STAGES[STAGES.length - 1];
  return (
    <div ref={setNodeRef} className={cn("flex flex-col rounded-xl border border-white/5 bg-[#141621] transition-colors", isOver && "border-[#7c6ff7]/60 bg-[#1a1c2a]")}>
      <div className="flex items-center justify-between px-3 py-3 border-b border-white/5">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ background: STAGE_COLORS[stage] }} />
          <span className="text-xs font-semibold uppercase tracking-wide text-white/80">{stage}</span>
        </div>
        <span className="text-xs font-medium text-white/60 bg-white/5 px-2 py-0.5 rounded-full">{cards.length}</span>
      </div>
      <div className="p-2 space-y-2 min-h-[200px]">
        {cards.map((l) => <DraggableCard key={l.id} lead={l} onEdit={onEdit} onDelete={onDelete} onAdvance={isLast ? undefined : onAdvance} nextStage={isLast ? undefined : STAGES[STAGES.indexOf(stage) + 1]} />)}
        {cards.length === 0 && (
          <div className="text-center text-xs text-white/30 py-8 border border-dashed border-white/5 rounded-lg">Drag or use → to move here</div>
        )}
      </div>
    </div>
  );
}


function DraggableCard({ lead, onEdit, onDelete, onAdvance, nextStage }: { lead: LinkedinLead; onEdit: (l: LinkedinLead) => void; onDelete: (id: string) => void; onAdvance?: (l: LinkedinLead) => void; nextStage?: LinkedinStatus; }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: lead.id });
  return (
    <div ref={setNodeRef} {...attributes} {...listeners} className={cn(isDragging && "opacity-30")}>
      <LeadCard lead={lead} onEdit={onEdit} onDelete={onDelete} onAdvance={onAdvance} nextStage={nextStage} />
    </div>
  );
}

function LeadCard({ lead, dragging, onEdit, onDelete, onAdvance, nextStage }: { lead: LinkedinLead; dragging?: boolean; onEdit?: (l: LinkedinLead) => void; onDelete?: (id: string) => void; onAdvance?: (l: LinkedinLead) => void; nextStage?: LinkedinStatus; }) {
  const days = daysBetween(lead.updated_at);
  const temp = TEMP_STYLES[lead.temperature] ?? TEMP_STYLES.Warm;
  return (
    <div className={cn("group rounded-lg border border-white/5 bg-[#1a1c26] p-3 cursor-grab active:cursor-grabbing transition-all hover:border-[#7c6ff7]/40 hover:shadow-lg hover:shadow-[#7c6ff7]/10", dragging && "shadow-2xl border-[#7c6ff7]/60 rotate-2")}>
      <div className="flex items-start gap-2.5">
        <div className="h-8 w-8 rounded-full bg-gradient-to-br from-[#7c6ff7] to-[#4f3dd6] flex items-center justify-center text-[10px] font-bold text-white shrink-0">
          {lead.avatar_url ? <img src={lead.avatar_url} alt="" className="h-full w-full rounded-full object-cover" /> : initials(lead.full_name)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-white truncate leading-tight">{lead.full_name}</div>
          <div className="text-[11px] text-white/50 truncate mt-0.5">{[lead.position, lead.company].filter(Boolean).join(" · ") || "—"}</div>
        </div>
      </div>
      <div className="mt-2.5 flex items-center justify-between">
        <span className={cn("inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-medium", temp.cls)}>
          {temp.icon}{lead.temperature}
        </span>
        <span className="text-[10px] text-white/40">{days}d</span>
      </div>
      <div className="mt-2 flex items-center justify-between pt-2 border-t border-white/5 gap-2">
        {lead.linkedin_url ? (
          <a href={lead.linkedin_url} target="_blank" rel="noreferrer" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1 text-[11px] text-[#7c6ff7] hover:underline">
            <ExternalLink className="h-3 w-3" /> LinkedIn
          </a>
        ) : <span />}
        <div className="flex items-center gap-1">
          {onEdit && (
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); onEdit(lead); }} className="p-1 rounded hover:bg-white/10 text-white/60" title="Edit"><Pencil className="h-3 w-3" /></button>
              <button onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); onDelete?.(lead.id); }} className="p-1 rounded hover:bg-red-500/20 text-red-400" title="Delete"><Trash2 className="h-3 w-3" /></button>
            </div>
          )}
          {onAdvance && nextStage && (
            <button
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); onAdvance(lead); }}
              className="inline-flex items-center gap-1 rounded-md bg-[#7c6ff7]/15 hover:bg-[#7c6ff7]/30 text-[#a99dff] px-1.5 py-0.5 text-[10px] font-medium"
              title={`Move to ${nextStage}`}
            >
              {nextStage} <ArrowRight className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

