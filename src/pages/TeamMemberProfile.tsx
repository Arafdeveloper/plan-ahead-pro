import { useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MemberAvatar } from "@/components/team/MemberAvatar";
import { ScoreRing } from "@/components/team/ScoreRing";
import { useTeamMembers } from "@/hooks/useTeamMembers";
import { useTeamTasks } from "@/hooks/useTeamTasks";
import { useTimeTracking } from "@/hooks/useTimeTracking";
import { useTeamPerformance } from "@/hooks/useTeamPerformance";
import { useClientsList } from "@/hooks/useClientsList";
import { formatMinutes, PERMISSION_KEYS } from "@/lib/team-utils";
import { subDays } from "date-fns";

export default function TeamMemberProfile() {
  const { id } = useParams();
  const { members } = useTeamMembers();
  const { tasks } = useTeamTasks();
  const { entries } = useTimeTracking(null);
  const clients = useClientsList();
  const range = useMemo(() => ({ from: subDays(new Date(), 29), to: new Date() }), []);
  const perf = useTeamPerformance({ members, tasks, entries, ...range });

  const member = members.find((m) => m.id === id);
  const row = perf.find((p) => p.member.id === id);
  if (!member) return <p className="text-muted-foreground">Loading member…</p>;

  const memberTasks = tasks.filter((t) => t.assignee_ids?.includes(member.id));
  const minutes = entries.filter((e) => e.member_id === member.id).reduce((s, e) => s + (e.duration_minutes ?? 0), 0);

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link to="/admin/team/members"><ArrowLeft className="mr-2 h-4 w-4" /> Back to members</Link>
      </Button>

      <Card className="flex flex-wrap items-center gap-5 p-6">
        <MemberAvatar name={member.full_name} avatarUrl={member.avatar_url} size={72} online={member.status === "online"} />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold">{member.full_name}</h1>
          <p className="text-sm text-muted-foreground">{member.role}{member.department ? ` · ${member.department}` : ""}</p>
          <p className="text-sm text-muted-foreground">{member.email}</p>
        </div>
        <ScoreRing value={row?.score ?? 0} size={80} label="score" />
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Tasks assigned", value: memberTasks.length },
          { label: "Completed (30d)", value: row?.tasksCompleted ?? 0 },
          { label: "On-time rate", value: `${Math.round((row?.onTimeRate ?? 0) * 100)}%` },
          { label: "Time logged", value: formatMinutes(minutes) },
        ].map((s) => (
          <Card key={s.label} className="p-4">
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="text-xl font-semibold">{s.value}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-3 font-semibold">Assigned clients</h2>
          <div className="flex flex-wrap gap-2">
            {member.assigned_clients.length === 0 && <p className="text-sm text-muted-foreground">None assigned.</p>}
            {member.assigned_clients.map((cid) => {
              const c = clients.find((x) => x.id === cid);
              return <Badge key={cid} variant="outline">{c?.name ?? "Unknown client"}</Badge>;
            })}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 font-semibold">Permissions</h2>
          <div className="flex flex-wrap gap-2">
            {member.permissions.length === 0 && <p className="text-sm text-muted-foreground">Default role permissions.</p>}
            {member.permissions.map((p) => (
              <Badge key={p} variant="secondary">{PERMISSION_KEYS.find((k) => k.key === p)?.label ?? p}</Badge>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="mb-3 font-semibold">Recent tasks</h2>
        {memberTasks.length === 0 ? (
          <p className="text-sm text-muted-foreground">No tasks assigned yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {memberTasks.slice(0, 10).map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-2">
                <span className="truncate text-sm">{t.title}</span>
                <Badge variant="outline">{t.status}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
