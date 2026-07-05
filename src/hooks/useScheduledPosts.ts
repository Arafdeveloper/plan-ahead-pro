import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface ScheduledPost {
  id: string;
  workspace_id: string;
  content: string;
  media_urls: string[];
  platforms: string[];
  status: string;
  scheduled_at: string | null;
  posted_at: string | null;
  created_at: string;
}

export function useScheduledPosts(workspaceId: string | null) {
  const { user } = useAuth();
  const [posts, setPosts] = useState<ScheduledPost[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true);
    const { data } = await supabase
      .from("scheduled_posts")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("scheduled_at", { ascending: true, nullsFirst: false });
    setPosts((data ?? []) as ScheduledPost[]);
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => { refresh(); }, [refresh]);

  const create = useCallback(async (payload: {
    content: string;
    platforms: string[];
    scheduled_at: string | null;
    media_urls?: string[];
    status?: string;
  }) => {
    if (!workspaceId) throw new Error("No workspace");
    const { error } = await supabase.from("scheduled_posts").insert({
      workspace_id: workspaceId,
      created_by: user?.id ?? null,
      content: payload.content,
      platforms: payload.platforms,
      media_urls: payload.media_urls ?? [],
      scheduled_at: payload.scheduled_at,
      status: payload.status ?? (payload.scheduled_at ? "scheduled" : "draft"),
    });
    if (error) throw error;
    await refresh();
  }, [workspaceId, user, refresh]);

  const updateSchedule = useCallback(async (id: string, scheduled_at: string) => {
    await supabase.from("scheduled_posts").update({ scheduled_at }).eq("id", id);
    await refresh();
  }, [refresh]);

  const remove = useCallback(async (id: string) => {
    await supabase.from("scheduled_posts").delete().eq("id", id);
    await refresh();
  }, [refresh]);

  return { posts, loading, refresh, create, updateSchedule, remove };
}
