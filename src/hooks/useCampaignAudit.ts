import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useDateRange } from "@/contexts/DateRangeContext";
import { format, differenceInDays, subDays } from "date-fns";
import {
  buildCampaignAudits,
  buildTotalAudit,
  type CampaignAudit,
  type RawMetaRow,
} from "@/lib/campaign-audit";

export interface CampaignAuditData {
  audits: CampaignAudit[];
  total: CampaignAudit | null;
  loading: boolean;
  hasData: boolean;
  refetch: () => void;
  currRows: RawMetaRow[];
  prevRows: RawMetaRow[];
}

export function useCampaignAudit(): CampaignAuditData {
  const { from, to } = useDateRange();
  const [audits, setAudits] = useState<CampaignAudit[]>([]);
  const [total, setTotal] = useState<CampaignAudit | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasData, setHasData] = useState(false);
  const [tick, setTick] = useState(0);
  const [currRows, setCurrRows] = useState<RawMetaRow[]>([]);
  const [prevRows, setPrevRows] = useState<RawMetaRow[]>([]);

  const refetch = useCallback(() => setTick(t => t + 1), []);

  const fromStr = format(from, "yyyy-MM-dd");
  const toStr = format(to, "yyyy-MM-dd");
  const days = Math.max(1, differenceInDays(to, from) + 1);
  const prevFrom = format(subDays(from, days), "yyyy-MM-dd");
  const prevTo = format(subDays(to, days), "yyyy-MM-dd");


  useEffect(() => {
    let cancelled = false;
    async function run() {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }

      const { data: members } = await supabase
        .from("workspace_members")
        .select("workspace_id")
        .eq("user_id", user.id)
        .limit(1);
      let wsId = members?.[0]?.workspace_id;
      if (!wsId) {
        const { data: portal } = await supabase
          .from("client_portal_access")
          .select("workspace_id")
          .eq("is_active", true)
          .limit(1);
        wsId = portal?.[0]?.workspace_id;
      }
      if (!wsId) { setLoading(false); return; }


      const [currRes, prevRes] = await Promise.all([
        supabase
          .from("ad_metrics")
          .select("*")
          .eq("workspace_id", wsId)
          .eq("level", "campaign")
          .gte("date", fromStr)
          .lte("date", toStr)
          .limit(2000),
        supabase
          .from("ad_metrics")
          .select("*")
          .eq("workspace_id", wsId)
          .eq("level", "campaign")
          .gte("date", prevFrom)
          .lte("date", prevTo)
          .limit(2000),
      ]);

      if (cancelled) return;
      const cRows = (currRes.data ?? []) as unknown as RawMetaRow[];
      const pRows = (prevRes.data ?? []) as unknown as RawMetaRow[];

      const built = buildCampaignAudits(cRows, pRows);
      const totalA = buildTotalAudit(cRows, pRows);

      setCurrRows(cRows);
      setPrevRows(pRows);
      setAudits(built);
      setTotal(totalA);
      setHasData(built.length > 0);
      setLoading(false);
    }
    run();
    return () => { cancelled = true; };
  }, [fromStr, toStr, prevFrom, prevTo, tick]);

  return { audits, total, loading, hasData, refetch, currRows, prevRows };
}
