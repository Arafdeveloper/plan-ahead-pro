import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface WidgetPref { id: string; visible: boolean }

const db = supabase as unknown as { from: (t: string) => any };

export function useDashboardPrefs(workspaceId: string | null, pageKey: string, defaults: WidgetPref[]) {
  const [layout, setLayout] = useState<WidgetPref[]>(defaults);

  useEffect(() => {
    if (!workspaceId) return;
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;
      const { data } = await db
        .from("dashboard_preferences")
        .select("layout")
        .eq("user_id", auth.user.id)
        .eq("workspace_id", workspaceId)
        .eq("page_key", pageKey)
        .maybeSingle();
      const saved = (data?.layout ?? []) as WidgetPref[];
      if (saved.length) {
        const known = saved.filter((s) => defaults.some((d) => d.id === s.id));
        const missing = defaults.filter((d) => !known.some((k) => k.id === d.id));
        setLayout([...known, ...missing]);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId, pageKey]);

  const save = useCallback(
    async (next: WidgetPref[]) => {
      setLayout(next);
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user || !workspaceId) return;
      await db.from("dashboard_preferences").upsert(
        { user_id: auth.user.id, workspace_id: workspaceId, page_key: pageKey, layout: next },
        { onConflict: "user_id,workspace_id,page_key" }
      );
    },
    [workspaceId, pageKey]
  );

  return { layout, save, reset: () => save(defaults) };
}
