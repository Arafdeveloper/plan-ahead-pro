import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserPlus, Search, Users, Activity, Plane, Gauge } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MemberCard } from "@/components/team/MemberCard";
import { MemberFormSheet } from "@/components/team/MemberFormSheet";
import { useTeamMembers, type TeamMember } from "@/hooks/useTeamMembers";
import { useTeamTasks } from "@/hooks/useTeamTasks";
import { useTimeTracking } from "@/hooks/useTimeTracking";
import { useTeamPerformance } from "@/hooks/useTeamPerformance";
import { useAttendance } from "@/hooks/useAttendance";
import { usePermissions } from "@/hooks/usePermissions";
import { TEAM_ROLES } from "@/lib/team-utils";
import { subDays } from "date-fns";
import { toast } from "sonner";

export default function TeamMembers() {
  const navigate = useNavigate();
  const { members, loading, addMember, updateMember } = useTeamMembers();
  const { tasks } = useTeamTasks();
  const { entries } = useTimeTracking(null);
  const { records } = useAttendance();
  const { canManageTeam } = usePermissions();

  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<TeamMember | null>(null);

  const range = useMemo(() => ({ from: subDays(new Date(), 29), to: new Date() }), []);
  const perf = useTeamPerformance({ members, tasks, entries, ...range });
  const scoreOf = (id: string) => perf.find((p) => p.member.id === id)?.score ?? 0;

  const today = new Date().toISOString().slice(0, 10);
  const onLeaveToday = records.filter((r) => r.date === today && r.status === "leave").length;
  const activeNow = members.filter((m) => m.status === "online").length;
  const avgScore = perf.length ? Math.round(perf.reduce((s, p) => s + p.score, 0) / perf.length) : 0;

  const filtered = members.filter((m) => {
    if (query && !`${m.full_name} ${m.email}`.toLowerCase().includes(query.toLowerCase())) return false;
    if (roleFilter !== "all" && m.role !== roleFilter) return false;
    if (statusFilter === "active" && !m.is_active) return false;
    if (statusFilter === "inactive" && m.is_active) return false;
    return true;
  });

  const stats = [
    { label: "Total members", value: members.length, icon: Users },
    { label: "Active now", value: activeNow, icon: Activity },
    { label: "On leave today", value: onLeaveToday, icon: Plane },
    { label: "Avg performance", value: `${avgScore}`, icon: Gauge },
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Team Members</h1>
          <p className="text-sm text-muted-foreground">Manage who works on what, and with which clients.</p>
        </div>
        {canManageTeam && (
          <Button onClick={() => { setEditing(null); setSheetOpen(true); }}>
            <UserPlus className="mr-2 h-4 w-4" /> Invite member
          </Button>
        )}
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="flex items-center gap-3 p-4">
            <div className="rounded-md bg-primary/10 p-2 text-primary">
              <s.icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className="text-xl font-semibold">{s.value}</p>
            </div>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search name or email…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-[170px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All roles</SelectItem>
            {TEAM_ROLES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-44 w-full" />)}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 p-12 text-center">
          <Users className="h-10 w-10 text-muted-foreground" />
          <p className="font-medium">No team members yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Invite your media buyers, designers and writers to start assigning tasks and tracking performance.
          </p>
          {canManageTeam && <Button onClick={() => { setEditing(null); setSheetOpen(true); }}>Invite your first member</Button>}
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((m) => (
            <MemberCard
              key={m.id}
              member={m}
              score={scoreOf(m.id)}
              tasksOpen={tasks.filter((t) => t.assignee_ids?.includes(m.id) && t.status !== "Done").length}
              canManage={canManageTeam}
              onOpen={() => navigate(`/admin/team/members/${m.id}`)}
              onEdit={() => { setEditing(m); setSheetOpen(true); }}
              onToggleActive={async () => {
                await updateMember(m.id, { is_active: !m.is_active });
                toast.success(m.is_active ? "Member deactivated" : "Member reactivated");
              }}
            />
          ))}
        </div>
      )}

      <MemberFormSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        member={editing}
        onSave={async (values) => (editing ? updateMember(editing.id, values) : addMember(values as any))}
      />
    </div>
  );
}
