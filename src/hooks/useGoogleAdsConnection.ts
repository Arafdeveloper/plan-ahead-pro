import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

const ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ3Y3JxcXdieGdwYXpmcGRpZGZwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU2Njk0OTksImV4cCI6MjA5MTI0NTQ5OX0._lvRKIN-tA-VgAHucklyKaVQT1hqczctZSiTeT6z-z0";
const BASE = "https://vwcrqqwbxgpazfpdidfp.supabase.co/functions/v1";

export interface GoogleAdsConnection {
  id: string;
  workspace_id: string;
  customer_id: string;
  customer_name: string | null;
  currency: string | null;
  last_sync_at: string | null;
}

async function callFn<T = any>(path: string, body: any): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession();
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session?.access_token}`,
      apikey: ANON,
    },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok || json.error) throw new Error(json.error || "Request failed");
  return json;
}

export function useGoogleAdsConnection(workspaceId: string | null) {
  const [connection, setConnection] = useState<GoogleAdsConnection | null>(null);
  const [loading, setLoading] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const refresh = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true);
    const { data } = await supabase
      .from("google_ads_connections")
      .select("id, workspace_id, customer_id, customer_name, currency, last_sync_at")
      .eq("workspace_id", workspaceId)
      .maybeSingle();
    setConnection(data);
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => { refresh(); }, [refresh]);

  const connect = async () => {
    if (!workspaceId) return;
    setConnecting(true);
    try {
      const { url } = await callFn<{ url: string }>("/google-ads-oauth-start", {
        workspace_id: workspaceId,
        return_url: window.location.origin + window.location.pathname,
      });
      window.location.href = url;
    } catch (e: any) {
      toast({ title: "Google connect failed", description: e.message, variant: "destructive" });
      setConnecting(false);
    }
  };

  const disconnect = async () => {
    if (!workspaceId) return;
    try {
      await callFn("/google-ads-disconnect", { workspace_id: workspaceId });
      setConnection(null);
      toast({ title: "Disconnected", description: "Google Ads account removed." });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  };

  const sync = async () => {
    if (!workspaceId) return 0;
    setSyncing(true);
    try {
      const { rows_synced } = await callFn<{ rows_synced: number }>("/google-ads-sync", { workspace_id: workspaceId });
      toast({ title: "Google Ads sync complete", description: `${rows_synced} rows synced.` });
      await refresh();
      return rows_synced as number;
    } catch (e: any) {
      toast({ title: "Sync failed", description: e.message, variant: "destructive" });
      return 0;
    } finally {
      setSyncing(false);
    }
  };

  return { connection, loading, connecting, syncing, connect, disconnect, sync, refresh };
}
