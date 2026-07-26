import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspaceId } from "@/hooks/useWorkspaceId";
import { isManagerRole } from "@/lib/team-utils";
import type { TeamMember } from "@/hooks/useTeamMembers";

/**
 * Resolves the signed-in user to their team_members row (by invited_user_id, then email)
 * and derives what they are allowed to see.
 */
export function usePermissions() {
  const { user } = useAuth();
  const { workspaceId } = useWorkspaceId();
  const [me, setMe] = useState<TeamMember | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!workspaceId || !user) {
        setLoading(false);
        return;
      }
      const { data } = await supabase
        .from("team_members")
        .select("*")
        .eq("workspace_id", workspaceId)
        .or(`invited_user_id.eq.${user.id},email.eq.${user.email}`)
        .limit(1);
      if (!alive) return;
      setMe((data?.[0] as TeamMember) ?? null);
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [workspaceId, user]);

  return useMemo(() => {
    // Workspace owners without a team_members row still need full access.
    const isManager = me ? isManagerRole(me.role) : true;
    return {
      me,
      loading,
      isManager,
      canSeeEveryone: isManager,
      canManageTeam: isManager || !!me?.permissions?.includes("manage_team"),
      canApproveLeave: isManager || !!me?.permissions?.includes("approve_leave"),
      /** Filter helper: managers see all rows, others see only their own. */
      scopeToMe<T extends { member_id?: string | null }>(rows: T[]) {
        if (isManager || !me) return rows;
        return rows.filter((r) => r.member_id === me.id);
      },
    };
  }, [me, loading]);
}
