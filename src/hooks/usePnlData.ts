import { useCallback, useEffect, useMemo, useState } from "react";
import { differenceInCalendarDays, format, subDays } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspaceId } from "@/hooks/useWorkspaceId";
import type { ManualWithdrawal, PnlAdSpend, PnlCost, PnlOrder, StockPurchase } from "@/lib/profit-loss";

export type PnlPreferences = {
  display_currency: "BDT" | "USD";
  monthly_rate_overrides: Record<string, number>;
  ad_cost_extra_pct: number;
  product_cost_per_unit: number;
};

const CURRENCY_STORAGE_KEY = "adliq_pnl_currency";

function getStoredCurrency(): "BDT" | "USD" {
  try {
    const saved = localStorage.getItem(CURRENCY_STORAGE_KEY);
    if (saved === "USD" || saved === "BDT") return saved;
  } catch {
    // ignore storage errors
  }
  return "BDT";
}

const DEFAULT_PREFERENCES: PnlPreferences = {
  display_currency: getStoredCurrency(),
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

export function usePnlData(from: Date, to: Date) {
  const { workspaceId, loading: workspaceLoading } = useWorkspaceId();
  const [orders, setOrders] = useState<PnlOrder[]>([]);
  const [prevOrders, setPrevOrders] = useState<PnlOrder[]>([]);
  const [costs, setCosts] = useState<PnlCost[]>([]);
  const [purchases, setPurchases] = useState<StockPurchase[]>([]);
  const [withdrawals, setWithdrawals] = useState<ManualWithdrawal[]>([]);
  const [adSpend, setAdSpend] = useState<PnlAdSpend[]>([]);
  const [prevAdSpend, setPrevAdSpend] = useState<PnlAdSpend[]>([]);
  const [rates, setRates] = useState<{ rate_date: string; usd_to_bdt: number }[]>([]);
  const [preferences, setPreferences] = useState<PnlPreferences>(DEFAULT_PREFERENCES);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const spanDays = Math.max(0, differenceInCalendarDays(to, from));
  const prevTo = useMemo(() => subDays(from, 1), [from]);
  const prevFrom = useMemo(() => subDays(prevTo, spanDays), [prevTo, spanDays]);

  const fromStr = format(from, "yyyy-MM-dd");
  const toStr = format(to, "yyyy-MM-dd");
  const prevFromStr = format(prevFrom, "yyyy-MM-dd");
  const prevToStr = format(prevTo, "yyyy-MM-dd");

  const reload = useCallback(async () => {
    if (!workspaceId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const today = format(new Date(), "yyyy-MM-dd");
      const [
        { data: rateRows, error: rateError },
        { data: prefRow, error: prefError },
        { data: connStatus },
      ] = await Promise.all([
        supabase
          .from("exchange_rates")
          .select("rate_date, usd_to_bdt")
          .eq("workspace_id", workspaceId)
          .gte("rate_date", prevFromStr)
          .lte("rate_date", toStr),
        supabase
          .from("pnl_preferences")
          .select("display_currency, monthly_rate_overrides, ad_cost_extra_pct, product_cost_per_unit")
          .eq("workspace_id", workspaceId)
          .maybeSingle(),
        supabase.functions.invoke("courier-connections", {
          body: { action: "list", workspace_id: workspaceId },
        }),
      ]);
      if (rateError) throw rateError;
      if (prefError) throw prefError;

      const syncedDates = Array.isArray(connStatus?.connections)
        ? (connStatus.connections as { last_synced_at: string | null }[])
            .map((c) => c.last_synced_at)
            .filter((d): d is string => Boolean(d))
            .sort()
        : [];
      setLastSyncedAt(syncedDates.length > 0 ? syncedDates[syncedDates.length - 1] : null);

      let nextRates = (rateRows ?? []) as { rate_date: string; usd_to_bdt: number }[];
      if (!nextRates.some((row) => row.rate_date === today)) {
        const { data: freshRate } = await supabase.functions.invoke("exchange-rate", {
          body: { workspace_id: workspaceId },
        });
        if (freshRate?.rate_date && freshRate?.usd_to_bdt) {
          nextRates = [...nextRates, freshRate as { rate_date: string; usd_to_bdt: number }];
        }
      }

      const [nextOrders, nextPrevOrders, nextCosts, nextPurchases, nextWithdrawals, nextAdSpend, nextPrevAdSpend] = await Promise.all([
        fetchAll<PnlOrder>((start, end) =>
          supabase
            .from("courier_orders")
            .select("id, courier, consignment_id, order_ref, customer_name, status, cod_amount, delivery_charge, return_charge, cod_fee, order_date, delivered_date, returned_date, campaign_ref")
            .eq("workspace_id", workspaceId)
            .gte("order_date", fromStr)
            .lte("order_date", toStr)
            .order("order_date", { ascending: true })
            .range(start, end),
        ),
        fetchAll<PnlOrder>((start, end) =>
          supabase
            .from("courier_orders")
            .select("id, courier, status, cod_amount, delivery_charge, return_charge, cod_fee, order_date")
            .eq("workspace_id", workspaceId)
            .gte("order_date", prevFromStr)
            .lte("order_date", prevToStr)
            .order("order_date", { ascending: true })
            .range(start, end),
        ),
        fetchAll<PnlCost>((start, end) =>
          supabase
            .from("business_costs")
            .select("id, cost_date, category, amount, currency, amount_bdt, is_recurring, quantity, unit_cost, note, linked_order_id, platform")
            .eq("workspace_id", workspaceId)
            .lte("cost_date", toStr)
            .order("cost_date", { ascending: false })
            .range(start, end),
        ),
        fetchAll<StockPurchase>((start, end) =>
          supabase
            .from("stock_purchases" as any)
            .select("id, purchase_date, description, quantity, amount_bdt, note")
            .eq("workspace_id", workspaceId)
            .lte("purchase_date", toStr)
            .order("purchase_date", { ascending: false })
            .range(start, end),
        ),
        fetchAll<ManualWithdrawal>((start, end) =>
          supabase
            .from("manual_withdrawals" as any)
            .select("id, withdraw_date, delivered_orders, delivered_pieces, buying_price_per_unit, total_buying_price, cod_received, returned_orders, note")
            .eq("workspace_id", workspaceId)
            .gte("withdraw_date", fromStr)
            .lte("withdraw_date", toStr)
            .order("withdraw_date", { ascending: false })
            .range(start, end),
        ),
        fetchAll<PnlAdSpend>((start, end) =>
          supabase
            .from("ad_metrics")
            .select("date, spend, campaign_id, campaign_name")
            .eq("workspace_id", workspaceId)
            .eq("level", "campaign")
            .gte("date", fromStr)
            .lte("date", toStr)
            .order("date", { ascending: true })
            .range(start, end),
        ),
        fetchAll<PnlAdSpend>((start, end) =>
          supabase
            .from("ad_metrics")
            .select("date, spend")
            .eq("workspace_id", workspaceId)
            .eq("level", "campaign")
            .gte("date", prevFromStr)
            .lte("date", prevToStr)
            .order("date", { ascending: true })
            .range(start, end),
        ),
      ]);

      setOrders(nextOrders);
      setPrevOrders(nextPrevOrders);
      setCosts(nextCosts);
      setPurchases(nextPurchases);
      setWithdrawals(nextWithdrawals);
      setAdSpend(nextAdSpend);
      setPrevAdSpend(nextPrevAdSpend);
      setRates(nextRates);

      const storedCurrency = getStoredCurrency();
      setPreferences({
        ...DEFAULT_PREFERENCES,
        ...(prefRow as Partial<PnlPreferences> | null),
        display_currency: storedCurrency,
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load Profit & Loss data");
    } finally {
      setLoading(false);
    }
  }, [workspaceId, fromStr, toStr, prevFromStr, prevToStr]);

  useEffect(() => {
    if (workspaceLoading) return;
    void reload();
  }, [workspaceLoading, reload]);

  const usdToBdtByDay = useMemo(() => {
    const daily: Record<string, number> = {};
    const sortedRates = [...rates].sort((a, b) => a.rate_date.localeCompare(b.rate_date));
    const latestKnown = sortedRates.length > 0 ? Number(sortedRates[sortedRates.length - 1].usd_to_bdt) || 120 : 120;
    for (const rate of sortedRates) daily[rate.rate_date] = Number(rate.usd_to_bdt) || latestKnown;
    for (const day of eachDate(prevFromStr, toStr)) {
      if (!daily[day]) daily[day] = latestKnown;
      const monthly = Number(preferences.monthly_rate_overrides?.[day.slice(0, 7)]) || 0;
      if (monthly > 0) daily[day] = monthly;
    }
    return daily;
  }, [rates, preferences.monthly_rate_overrides, prevFromStr, toStr]);

  const activeRate = useMemo(() => {
    const monthKey = toStr.slice(0, 7);
    const monthly = Number(preferences.monthly_rate_overrides?.[monthKey]) || 0;
    if (monthly > 0) return monthly;
    const today = format(new Date(), "yyyy-MM-dd");
    return usdToBdtByDay[today] || usdToBdtByDay[toStr] || 120;
  }, [preferences.monthly_rate_overrides, toStr, usdToBdtByDay]);

  const savePreferences = useCallback(
    async (patch: Partial<PnlPreferences>) => {
      if (patch.display_currency) {
        try {
          localStorage.setItem(CURRENCY_STORAGE_KEY, patch.display_currency);
        } catch {
          // ignore
        }
      }
      const next = { ...preferences, ...patch };
      setPreferences(next);
      if (!workspaceId) return { error: null };
      const { error: saveError } = await supabase
        .from("pnl_preferences")
        .upsert({ workspace_id: workspaceId, ...next }, { onConflict: "workspace_id" });
      return { error: saveError };
    },
    [workspaceId, preferences],
  );

  const overrideExchangeRate = useCallback(
    async (rate: number, rateDate?: string) => {
      if (!workspaceId || rate <= 0) return { error: new Error("Invalid rate") };
      const targetDate = rateDate || format(new Date(), "yyyy-MM-dd");
      const { data, error: fnErr } = await supabase.functions.invoke("exchange-rate", {
        body: { workspace_id: workspaceId, rate_date: targetDate, manual_rate: rate },
      });
      if (!fnErr && data) {
        await reload();
      }
      return { error: fnErr };
    },
    [workspaceId, reload],
  );

  const syncCouriers = useCallback(
    async (courier?: string) => {
      if (!workspaceId) return { error: new Error("Workspace not found") };
      setSyncing(true);
      try {
        const { data, error: syncErr } = await supabase.functions.invoke("courier-sync", {
          body: { workspace_id: workspaceId, courier },
        });
        if (!syncErr) await reload();
        return { data, error: syncErr };
      } finally {
        setSyncing(false);
      }
    },
    [workspaceId, reload],
  );

  const deleteCost = useCallback(
    async (costId: string) => {
      if (!workspaceId) return { error: new Error("Workspace not found") };
      const { error: delErr } = await supabase
        .from("business_costs")
        .delete()
        .eq("id", costId)
        .eq("workspace_id", workspaceId);
      if (!delErr) await reload();
      return { error: delErr };
    },
    [workspaceId, reload],
  );

  const deletePurchase = useCallback(
    async (id: string) => {
      if (!workspaceId) return { error: new Error("Workspace not found") };
      const { error: delErr } = await supabase
        .from("stock_purchases" as any)
        .delete()
        .eq("id", id)
        .eq("workspace_id", workspaceId);
      if (!delErr) await reload();
      return { error: delErr };
    },
    [workspaceId, reload],
  );

  const deleteWithdrawal = useCallback(
    async (id: string) => {
      if (!workspaceId) return { error: new Error("Workspace not found") };
      const { error: delErr } = await supabase
        .from("manual_withdrawals" as any)
        .delete()
        .eq("id", id)
        .eq("workspace_id", workspaceId);
      if (!delErr) await reload();
      return { error: delErr };
    },
    [workspaceId, reload],
  );

  return {
    workspaceId,
    orders,
    prevOrders,
    costs,
    purchases,
    withdrawals,
    adSpend,
    prevAdSpend,
    prevFrom,
    prevTo,
    rates,
    usdToBdtByDay,
    activeRate,
    preferences,
    lastSyncedAt,
    syncing,
    loading: loading || workspaceLoading,
    error,
    reload,
    savePreferences,
    overrideExchangeRate,
    syncCouriers,
    deleteCost,
    deletePurchase,
    deleteWithdrawal,
  };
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
