import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const SUPABASE_URL = "https://vwcrqqwbxgpazfpdidfp.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ3Y3JxcXdieGdwYXpmcGRpZGZwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU2Njk0OTksImV4cCI6MjA5MTI0NTQ5OX0._lvRKIN-tA-VgAHucklyKaVQT1hqczctZSiTeT6z-z0";

export function useMetaSync(onSyncComplete?: () => void) {
  const [syncing, setSyncing] = useState(false);
  const [connected, setConnected] = useState<boolean | null>(null);

  const checkConnection = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setConnected(false); return false; }
    const { data: members } = await supabase
      .from("workspace_members").select("workspace_id").eq("user_id", user.id).limit(1);
    const wsId = members?.[0]?.workspace_id;
    if (!wsId) { setConnected(false); return false; }
    const { data: conns } = await supabase
      .from("ad_connections").select("id").eq("workspace_id", wsId).eq("platform", "facebook").limit(1);
    const hasConn = (conns?.length || 0) > 0;
    setConnected(hasConn);
    return hasConn;
  }, []);

  const sync = useCallback(async () => {
    setSyncing(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not logged in");
      const { data: members } = await supabase
        .from("workspace_members").select("workspace_id").eq("user_id", user.id).limit(1);
      const wsId = members?.[0]?.workspace_id;
      if (!wsId) throw new Error("No workspace");

      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`${SUPABASE_URL}/functions/v1/facebook-sync-metrics`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.access_token}`,
          apikey: SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({ workspace_id: wsId }),
      });
      const result = await res.json();
      if (result.error) throw new Error(result.error);
      toast.success(`Sync complete — ${result.rows_synced || 0} rows synced`);
      onSyncComplete?.();
    } catch (e: any) {
      toast.error("Sync failed: " + e.message);
    } finally {
      setSyncing(false);
    }
  }, [onSyncComplete]);

  return { sync, syncing, connected, checkConnection };
}
