import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface CompetitorAdvertiser {
  id: string;
  workspace_id: string;
  page_id: string | null;
  page_name: string;
  page_url: string | null;
  country: string;
  notes: string | null;
  last_synced_at: string | null;
  created_at: string;
  strategy_json?: any;
  decoded_at?: string | null;
}

export interface CompetitorAd {
  id: string;
  workspace_id: string;
  advertiser_id: string;
  ad_archive_id: string;
  first_seen: string;
  last_seen: string;
  ad_start_date: string | null;
  days_running: number;
  is_active: boolean;
  is_winner: boolean;
  creative_type: string | null;
  thumbnail_url: string | null;
  video_url: string | null;
  headline: string | null;
  body_text: string | null;
  cta_text: string | null;
  landing_url: string | null;
  page_name: string | null;
  publisher_platforms: any;
  estimated_spend_min: number | null;
  estimated_spend_max: number | null;
  ai_angle: string | null;
  ai_hook: string | null;
  ai_emotion: string | null;
  ai_summary: string | null;
}

export function useCompetitorSpy() {
  const { user } = useAuth();
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [advertisers, setAdvertisers] = useState<CompetitorAdvertiser[]>([]);
  const [ads, setAds] = useState<CompetitorAd[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState<string | null>(null);
  const [decoding, setDecoding] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("workspace_members").select("workspace_id")
        .eq("user_id", user.id).limit(1).maybeSingle();
      if (data?.workspace_id) setWorkspaceId(data.workspace_id);
    })();
  }, [user]);

  const fetchAll = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true);
    const [{ data: advs }, { data: adRows }] = await Promise.all([
      supabase.from("competitor_advertisers").select("*")
        .eq("workspace_id", workspaceId).order("created_at", { ascending: false }),
      supabase.from("competitor_ads").select("*")
        .eq("workspace_id", workspaceId).order("days_running", { ascending: false }).limit(500),
    ]);
    setAdvertisers((advs ?? []) as CompetitorAdvertiser[]);
    setAds((adRows ?? []) as CompetitorAd[]);
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const addAdvertiser = async (input: { page_name: string; page_id?: string; page_url?: string; country?: string; notes?: string }) => {
    if (!workspaceId) return;
    const { error } = await supabase.from("competitor_advertisers").insert({
      workspace_id: workspaceId,
      page_name: input.page_name,
      page_id: input.page_id || null,
      page_url: input.page_url || null,
      country: input.country || "US",
      notes: input.notes || null,
    });
    if (error) toast.error(error.message);
    else { toast.success("Competitor added"); fetchAll(); }
  };

  const deleteAdvertiser = async (id: string) => {
    const { error } = await supabase.from("competitor_advertisers").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Removed"); fetchAll(); }
  };

  const syncAdvertiser = async (id: string) => {
    setSyncing(id);
    try {
      const { data, error } = await supabase.functions.invoke("competitor-ad-scrape", {
        body: { advertiser_id: id },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      toast.success(`Synced ${data?.count ?? 0} ads`);
      // Fire AI analysis in background
      supabase.functions.invoke("competitor-ad-analyze", { body: { advertiser_id: id } })
        .then(() => fetchAll());
      await fetchAll();
    } catch (e: any) {
      toast.error(e?.message || "Sync failed");
    } finally {
      setSyncing(null);
    }
  };

  const decodeStrategy = async (id: string): Promise<any | null> => {
    setDecoding(id);
    try {
      const { data, error } = await supabase.functions.invoke("competitor-strategy-decode", {
        body: { advertiser_id: id },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      toast.success("Strategy decoded");
      await fetchAll();
      return data?.strategy ?? null;
    } catch (e: any) {
      toast.error(e?.message || "Decode failed");
      return null;
    } finally {
      setDecoding(null);
    }
  };

  return { workspaceId, advertisers, ads, loading, syncing, decoding, addAdvertiser, deleteAdvertiser, syncAdvertiser, decodeStrategy, refetch: fetchAll };
}

