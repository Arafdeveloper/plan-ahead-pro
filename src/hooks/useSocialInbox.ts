import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface InboxItem {
  id: string;
  workspace_id: string;
  platform: string;
  sender_name: string | null;
  sender_id: string | null;
  sender_avatar: string | null;
  message: string;
  type: string;
  is_read: boolean;
  is_important: boolean;
  post_id: string | null;
  page_id?: string | null;
  created_at: string;
}

export function useSocialInbox(workspaceId: string | null) {
  const [items, setItems] = useState<InboxItem[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("social_conversations")
      .select("id,workspace_id,platform,sender_id,sender_name,sender_profile_pic,message,direction,is_read,page_id,created_at")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) console.error("useSocialInbox error:", error);

    const mapped: InboxItem[] = (data ?? []).map((r: any) => ({
      id: r.id,
      workspace_id: r.workspace_id,
      platform: r.platform,
      sender_id: r.sender_id ?? null,
      sender_name: r.sender_name ?? null,
      sender_avatar: r.sender_profile_pic ?? null,
      message: r.message ?? "",
      type: r.direction ?? "message",
      is_read: !!r.is_read,
      is_important: false,
      post_id: null,
      page_id: r.page_id ?? null,
      created_at: r.created_at,
    }));
    setItems(mapped);
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => { refresh(); }, [refresh]);

  const update = useCallback(async (id: string, patch: Partial<InboxItem>) => {
    // Only is_read is persisted; is_important is UI-only for now.
    if (typeof patch.is_read === "boolean") {
      await supabase.from("social_conversations").update({ is_read: patch.is_read }).eq("id", id);
    }
    setItems(prev => prev.map(i => i.id === id ? { ...i, ...patch } as InboxItem : i));
  }, []);

  return { items, loading, refresh, update };
}
