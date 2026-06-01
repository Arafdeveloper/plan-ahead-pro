import { useCallback, useEffect, useState } from "react";
import { DEFAULT_SALES_METRIC_KEYS, SALES_METRICS } from "@/lib/sales-metrics";

const STORAGE_KEY = "adliq_sales_metrics";
const VALID_KEYS = new Set(SALES_METRICS.map(m => m.key));

function load(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SALES_METRIC_KEYS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_SALES_METRIC_KEYS;
    const filtered = parsed.filter((k): k is string => typeof k === "string" && VALID_KEYS.has(k));
    return filtered.length > 0 ? filtered : DEFAULT_SALES_METRIC_KEYS;
  } catch {
    return DEFAULT_SALES_METRIC_KEYS;
  }
}

export function useSalesMetricPrefs() {
  const [selectedKeys, setSelectedKeysState] = useState<string[]>(load);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedKeys)); } catch {}
  }, [selectedKeys]);

  const setSelectedKeys = useCallback((keys: string[]) => {
    setSelectedKeysState(keys.filter(k => VALID_KEYS.has(k)));
  }, []);

  return { selectedKeys, setSelectedKeys };
}
