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
    const { data } = await supabase
      .from("social_inbox")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false })
      .limit(200);
    setItems((data ?? []) as unknown as InboxItem[]);
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => { refresh(); }, [refresh]);

  const update = useCallback(async (id: string, patch: Partial<InboxItem>) => {
    const { page_id: _omit, ...safePatch } = patch as any;
    await supabase.from("social_inbox").update(safePatch).eq("id", id);
    setItems(prev => prev.map(i => i.id === id ? { ...i, ...patch } as InboxItem : i));
  }, []);

  return { items, loading, refresh, update };
}
