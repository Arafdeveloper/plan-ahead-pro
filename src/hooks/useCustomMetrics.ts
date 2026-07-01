import { useCallback, useEffect, useState } from "react";
import { setCustomMetrics, type AdColumnDef } from "@/lib/ad-columns";

export interface CustomMetric {
  id: string;
  name: string;
  a: string;           // operand column key
  op: '+' | '-' | '*' | '/';
  b: string;
  outputFormat: 'number' | 'currency' | 'percent';
}

const key = (ws: string | null) => `adliq_custom_metrics_${ws || 'default'}`;

function load(ws: string | null): CustomMetric[] {
  try {
    const raw = localStorage.getItem(key(ws));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

function toColumnDef(m: CustomMetric): AdColumnDef {
  return {
    key: `custom_${m.id}`,
    label: m.name,
    category: 'Custom Metrics',
    format: 'custom',
    formula: { a: m.a, op: m.op, b: m.b, outputFormat: m.outputFormat },
    isCustom: true,
  };
}

export function useCustomMetrics(workspaceId: string | null) {
  const [metrics, setMetrics] = useState<CustomMetric[]>(() => load(workspaceId));

  // Reload on workspace change
  useEffect(() => { setMetrics(load(workspaceId)); }, [workspaceId]);

  // Register in the ad-columns runtime registry + persist
  useEffect(() => {
    setCustomMetrics(metrics.map(toColumnDef));
    try { localStorage.setItem(key(workspaceId), JSON.stringify(metrics)); } catch {}
  }, [metrics, workspaceId]);

  const addMetric = useCallback((m: Omit<CustomMetric, 'id'>) => {
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    setMetrics(prev => [...prev, { ...m, id }]);
    return `custom_${id}`;
  }, []);

  const deleteMetric = useCallback((id: string) => {
    setMetrics(prev => prev.filter(m => m.id !== id));
  }, []);

  return { metrics, addMetric, deleteMetric };
}
