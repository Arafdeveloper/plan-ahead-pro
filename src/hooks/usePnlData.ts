import { useCallback, useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspaceId } from "@/hooks/useWorkspaceId";
import type { PnlAdSpend, PnlCost, PnlOrder } from "@/lib/profit-loss";

export type PnlPreferences = {
  display_currency: "BDT" | "USD";
  monthly_rate_overrides: Record<string, number>;
  ad_cost_extra_pct: number;
  product_cost_per_unit: number;
};

const DEFAULT_PREFERENCES: PnlPreferences = {
  display_currency: "BDT",
  monthly_rate_overrides: {},
  ad_cost_extra_pct: 0,
  product_cost_per_unit: 0,
};

async function fetchAll<T>(makeQuery: (start: number, end: number) => any): Promise<T[]> {
  const all: T[] = [];
  for (let start = 0; start < 10000; start += 1000) {
    const { data, error } = await makeQuery(start, start + 999);
    if (error) throw error;
    const page = (data ?? []) as T[];
    all.push(...page);
    if (page.length < 1000) break;
  }
  return all;
}

export function usePnlData(from: Date, to: Date, queryFrom: Date = from) {
  const { workspaceId, loading: workspaceLoading } = useWorkspaceId();
  const [orders, setOrders] = useState<PnlOrder[]>([]);
  const [costs, setCosts] = useState<PnlCost[]>([]);
  const [adSpend, setAdSpend] = useState<PnlAdSpend[]>([]);
  const [rates, setRates] = useState<{ rate_date: string; usd_to_bdt: number }[]>([]);
  const [preferences, setPreferences] = useState<PnlPreferences>(DEFAULT_PREFERENCES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const toStr = format(to, "yyyy-MM-dd");
  const queryFromStr = format(queryFrom, "yyyy-MM-dd");

  const reload = useCallback(async () => {
    if (!workspaceId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const today = format(new Date(), "yyyy-MM-dd");
      const [{ data: rateRows, error: rateError }, { data: prefRow, error: prefError }] = await Promise.all([
        supabase.from("exchange_rates").select("rate_date, usd_to_bdt").eq("workspace_id", workspaceId).gte("rate_date", queryFromStr).lte("rate_date", toStr),
        supabase.from("pnl_preferences").select("display_currency, monthly_rate_overrides, ad_cost_extra_pct, product_cost_per_unit").eq("workspace_id", workspaceId).maybeSingle(),
      ]);
      if (rateError) throw rateError;
      if (prefError) throw prefError;

      let nextRates = (rateRows ?? []) as { rate_date: string; usd_to_bdt: number }[];
      if (today >= queryFromStr && today <= toStr && !nextRates.some((row) => row.rate_date === today)) {
        const { data: freshRate } = await supabase.functions.invoke("exchange-rate", { body: { workspace_id: workspaceId } });
        if (freshRate?.rate_date && freshRate?.usd_to_bdt) {
          nextRates = [...nextRates, freshRate as { rate_date: string; usd_to_bdt: number }];
        }
      }

      const [nextOrders, nextCosts, nextAdSpend] = await Promise.all([
        fetchAll<PnlOrder>((start, end) => supabase.from("courier_orders").select("id, courier, status, cod_amount, delivery_charge, return_charge, cod_fee, order_date, delivered_date, returned_date, campaign_ref").eq("workspace_id", workspaceId).gte("order_date", queryFromStr).lte("order_date", toStr).order("order_date", { ascending: true }).range(start, end)),
        fetchAll<PnlCost>((start, end) => supabase.from("business_costs").select("id, cost_date, category, amount_bdt, is_recurring, quantity, unit_cost, note").eq("workspace_id", workspaceId).lte("cost_date", toStr).order("cost_date", { ascending: true }).range(start, end)),
        fetchAll<PnlAdSpend>((start, end) => supabase.from("ad_metrics").select("date, spend, campaign_id, campaign_name").eq("workspace_id", workspaceId).eq("level", "campaign").gte("date", queryFromStr).lte("date", toStr).order("date", { ascending: true }).range(start, end)),
      ]);
      setOrders(nextOrders);
      setCosts(nextCosts);
      setAdSpend(nextAdSpend);
      setRates(nextRates);
      setPreferences({ ...DEFAULT_PREFERENCES, ...(prefRow as Partial<PnlPreferences> | null) });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load Profit & Loss data");
    } finally {
      setLoading(false);
    }
  }, [workspaceId, toStr, queryFromStr]);

  useEffect(() => {
    if (workspaceLoading) return;
    void reload();
  }, [workspaceLoading, reload]);

  const usdToBdtByDay = useMemo(() => {
    const daily: Record<string, number> = {};
    for (const rate of rates) daily[rate.rate_date] = Number(rate.usd_to_bdt) || 0;
    for (const day of eachDate(queryFromStr, toStr)) {
      const monthly = Number(preferences.monthly_rate_overrides?.[day.slice(0, 7)]) || 0;
      if (monthly > 0) daily[day] = monthly;
    }
    return daily;
  }, [rates, preferences.monthly_rate_overrides, queryFromStr, toStr]);

  const savePreferences = useCallback(async (patch: Partial<PnlPreferences>) => {
    if (!workspaceId) return { error: new Error("Workspace not found") };
    const next = { ...preferences, ...patch };
    const { error: saveError } = await supabase.from("pnl_preferences").upsert({ workspace_id: workspaceId, ...next }, { onConflict: "workspace_id" });
    if (!saveError) setPreferences(next);
    return { error: saveError };
  }, [workspaceId, preferences]);

  return { workspaceId, orders, costs, adSpend, rates, usdToBdtByDay, preferences, loading: loading || workspaceLoading, error, reload, savePreferences };
}

function eachDate(from: string, to: string) {
  const dates: string[] = [];
  const cursor = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  while (cursor <= end) {
    dates.push(format(cursor, "yyyy-MM-dd"));
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}