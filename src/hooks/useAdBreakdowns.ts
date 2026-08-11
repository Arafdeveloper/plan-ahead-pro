import { useCallback, useEffect, useRef, useState } from "react";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { useDateRange } from "@/contexts/DateRangeContext";
import { useWorkspaceId } from "@/hooks/useWorkspaceId";
import { byId, type BreakdownDef } from "@/lib/ad-breakdowns";

export interface BreakdownRow {
  campaign_id: string;
  breakdown_key: string;
  meta_raw: any;
}

export function useAdBreakdowns(enabledIds: string[]) {
  const { workspaceId } = useWorkspaceId();
  const { from, to } = useDateRange();
  const fromStr = format(from, "yyyy-MM-dd");
  const toStr = format(to, "yyyy-MM-dd");

  const [rows, setRows] = useState<BreakdownRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncingKeys, setSyncingKeys] = useState<string[]>([]);
  const attempted = useRef<Set<string>>(new Set());

  const keys = enabledIds.map(id => byId(id)?.key).filter(Boolean) as string[];
  const keysSig = keys.slice().sort().join("|");

  const fetchRows = useCallback(async () => {
    if (!workspaceId || keys.length === 0) { setRows([]); return; }
    setLoading(true);
    const { data } = await supabase
      .from("ad_breakdown_metrics")
      .select("campaign_id, breakdown_key, meta_raw")
      .eq("workspace_id", workspaceId)
      .eq("date_from", fromStr)
      .eq("date_to", toStr)
      .in("breakdown_key", keys)
      .limit(5000);
    setRows((data as any) ?? []);
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId, fromStr, toStr, keysSig]);

  useEffect(() => { fetchRows(); }, [fetchRows]);

  const syncBreakdown = useCallback(async (def: BreakdownDef) => {
    if (!workspaceId) return;
    setSyncingKeys(k => (k.includes(def.key) ? k : [...k, def.key]));
    try {
      await supabase.functions.invoke("facebook-sync-breakdown", {
        body: {
          workspace_id: workspaceId,
          breakdown_key: def.key,
          since: fromStr,
          until: toStr,
          ...(def.timeIncrement ? { time_increment: def.timeIncrement } : {}),
        },
      });
      await fetchRows();
    } finally {
      setSyncingKeys(k => k.filter(x => x !== def.key));
    }
  }, [workspaceId, fromStr, toStr, fetchRows]);

  const refreshAll = useCallback(async () => {
    for (const id of enabledIds) {
      const def = byId(id);
      if (def) await syncBreakdown(def);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabledIds.join("|"), syncBreakdown]);

  // Auto-fetch dimensions that have no cached rows for this range.
  useEffect(() => {
    if (loading || !workspaceId) return;
    for (const id of enabledIds) {
      const def = byId(id);
      if (!def) continue;
      const token = `${def.key}|${fromStr}|${toStr}|${workspaceId}`;
      if (attempted.current.has(token)) continue;
      if (rows.some(r => r.breakdown_key === def.key)) continue;
      attempted.current.add(token);
      syncBreakdown(def);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, rows, enabledIds.join("|"), workspaceId, fromStr, toStr]);

  return { rows, loading, syncingKeys, syncBreakdown, refreshAll, refetch: fetchRows };
}
