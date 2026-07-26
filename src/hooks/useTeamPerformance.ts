import { useMemo } from "react";
import { computePerformanceScore, workingDaysBetween, type ScoreBreakdown } from "@/lib/team-utils";
import type { TeamMember } from "@/hooks/useTeamMembers";
import type { TeamTask } from "@/hooks/useTeamTasks";
import type { TimeEntry } from "@/hooks/useTimeTracking";

export interface MemberPerformance {
  member: TeamMember;
  tasksAssigned: number;
  tasksCompleted: number;
  tasksOnTime: number;
  tasksLate: number;
  onTimeRate: number;
  hoursLogged: number;
  clientRating: number;
  avgResponseMinutes: number;
  breakdown: ScoreBreakdown;
  score: number;
}

interface Args {
  members: TeamMember[];
  tasks: TeamTask[];
  entries: TimeEntry[];
  from: Date;
  to: Date;
}

export function useTeamPerformance({ members, tasks, entries, from, to }: Args) {
  return useMemo<MemberPerformance[]>(() => {
    const workingDays = workingDaysBetween(from, to);

    const inRange = (iso?: string | null) => {
      if (!iso) return false;
      const d = new Date(iso);
      return d >= from && d <= to;
    };

    const rows = members.map((member) => {
      const assigned = tasks.filter((t) => t.assignee_ids?.includes(member.id));
      const completed = assigned.filter((t) => t.status === "Done" && inRange(t.completed_at));
      const onTime = completed.filter((t) => !t.due_date || (t.completed_at && new Date(t.completed_at) <= new Date(t.due_date)));
      const late = completed.length - onTime.length;

      const memberEntries = entries.filter((e) => e.member_id === member.id && inRange(e.start_time) && e.duration_minutes);
      const minutes = memberEntries.reduce((s, e) => s + (e.duration_minutes ?? 0), 0);
      const days = new Set(memberEntries.map((e) => e.start_time.slice(0, 10)));

      const rated = assigned.filter((t) => typeof t.client_rating === "number");
      const clientRating = rated.length ? rated.reduce((s, t) => s + (t.client_rating ?? 0), 0) / rated.length : 0;

      // Response proxy: time from task creation to first move out of Backlog/To Do,
      // approximated by completion latency when no activity exists.
      const latencies = completed
        .map((t) => (t.completed_at ? (new Date(t.completed_at).getTime() - new Date(t.created_at).getTime()) / 60000 : null))
        .filter((v): v is number => v !== null);
      const avgResponseMinutes = latencies.length ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length) : 0;

      const breakdown = computePerformanceScore({
        tasksCompleted: completed.length,
        tasksOnTime: onTime.length,
        avgResponseMinutes,
        clientRating,
        daysWithLoggedTime: days.size,
        workingDays,
      });

      return {
        member,
        tasksAssigned: assigned.length,
        tasksCompleted: completed.length,
        tasksOnTime: onTime.length,
        tasksLate: late,
        onTimeRate: completed.length ? onTime.length / completed.length : 0,
        hoursLogged: Math.round((minutes / 60) * 10) / 10,
        clientRating: Math.round(clientRating * 10) / 10,
        avgResponseMinutes,
        breakdown,
        score: breakdown.total,
      };
    });

    return rows.sort((a, b) => b.score - a.score);
  }, [members, tasks, entries, from, to]);
}
