import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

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

export function useSocialInbox(workspaceId: string | null, pageIds?: string[] | null) {
  const [items, setItems] = useState<InboxItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const scopedPageIds = useMemo(() => {
    if (pageIds === undefined) return undefined;
    if (pageIds === null) return null;
    return Array.from(new Set(pageIds.filter(Boolean))).sort();
  }, [pageIds]);

  const pageScopeKey = Array.isArray(scopedPageIds) ? scopedPageIds.join(",") : String(scopedPageIds);

  const refresh = useCallback(async () => {
    if (!workspaceId || scopedPageIds === null || (Array.isArray(scopedPageIds) && scopedPageIds.length === 0)) {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    let query = supabase
      .from("social_conversations")
      .select("id,workspace_id,platform,sender_id,sender_name,sender_profile_pic,message,direction,is_read,page_id,created_at")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false })
      .limit(200);

    if (Array.isArray(scopedPageIds)) {
      query = query.in("page_id", scopedPageIds);
    }

    const { data, error } = await query;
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
  }, [workspaceId, pageScopeKey]);

  useEffect(() => { refresh(); }, [refresh]);

  const update = useCallback(async (id: string, patch: Partial<InboxItem>) => {
    // Only is_read is persisted; is_important is UI-only for now.
    if (typeof patch.is_read === "boolean") {
      await supabase.from("social_conversations").update({ is_read: patch.is_read }).eq("id", id);
    }
    setItems(prev => prev.map(i => i.id === id ? { ...i, ...patch } as InboxItem : i));
  }, []);

  const syncFromMeta = useCallback(async () => {
    if (!workspaceId) return;
    if (scopedPageIds === null) return;
    if (Array.isArray(scopedPageIds) && scopedPageIds.length === 0) {
      toast.info("No connected page selected for inbox sync.");
      return;
    }
    setSyncing(true);
    try {
      const { data, error } = await supabase.functions.invoke("meta-sync-inbox", {
        body: {
          workspace_id: workspaceId,
          limit: 25,
          ...(Array.isArray(scopedPageIds) ? { page_ids: scopedPageIds } : {}),
        },
      });
      if (error) throw error;

      await refresh();
      const inserted = Number((data as any)?.inserted ?? 0);
      const checked = Number((data as any)?.pages_checked ?? 0);
      const errors = Array.isArray((data as any)?.errors) ? (data as any).errors : [];

      if (errors.length > 0 && inserted === 0) {
        toast.warning(errors[0]);
      } else {
        toast.success(inserted > 0 ? `${inserted} recent messages synced` : `Inbox already up to date (${checked} pages checked)`);
      }
    } catch (e: any) {
      toast.error(e.message ?? "Inbox sync failed");
    } finally {
      setSyncing(false);
    }
  }, [workspaceId, pageScopeKey, refresh]);

  return { items, loading, syncing, refresh, syncFromMeta, update };
}
