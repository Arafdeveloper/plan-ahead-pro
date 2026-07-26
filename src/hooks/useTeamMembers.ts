import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspaceId } from "@/hooks/useWorkspaceId";

export interface TeamMember {
  id: string;
  workspace_id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  role: string;
  department: string | null;
  permissions: string[];
  assigned_clients: string[];
  is_active: boolean;
  status: string;
  invited_user_id: string | null;
  joined_at: string;
  created_at: string;
}

export type NewMemberInput = Omit<
  TeamMember,
  "id" | "workspace_id" | "created_at" | "joined_at" | "invited_user_id" | "avatar_url" | "status"
> & { avatar_url?: string | null; status?: string };

export function useTeamMembers() {
  const { workspaceId, loading: wsLoading } = useWorkspaceId();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true);
    const { data } = await supabase
      .from("team_members")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: true });
    setMembers((data ?? []) as TeamMember[]);
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => {
    if (wsLoading) return;
    if (!workspaceId) {
      setLoading(false);
      return;
    }
    load();
  }, [workspaceId, wsLoading, load]);

  const addMember = useCallback(
    async (input: NewMemberInput) => {
      if (!workspaceId) return { error: new Error("No workspace") };
      const { error } = await supabase.from("team_members").insert({ ...input, workspace_id: workspaceId });
      if (!error) await load();
      return { error };
    },
    [workspaceId, load]
  );

  const updateMember = useCallback(
    async (id: string, patch: Partial<TeamMember>) => {
      const { error } = await supabase.from("team_members").update(patch).eq("id", id);
      if (!error) await load();
      return { error };
    },
    [load]
  );

  const removeMember = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("team_members").delete().eq("id", id);
      if (!error) await load();
      return { error };
    },
    [load]
  );

  return { workspaceId, members, loading: loading || wsLoading, reload: load, addMember, updateMember, removeMember };
}
