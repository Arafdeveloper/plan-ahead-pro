import { useState, useCallback, useEffect } from "react";

export interface AdMetricsInput {
  cpm: number;
  hookRate: number;
  holdRate: number;
  ctrLink: number;
  frequency: number;
  roas: number;
}

export interface SignalAuditInput {
  pixelEvents: "firing" | "partial" | "not_firing";
  emqScore: number;
  attributionWindow: "7d_click_1d_view" | "7d_click" | "1d_click" | "1d_view";
  audienceOverlap: number;
  learningPhase: "active" | "limited" | "completed";
  capiConnected: boolean;
}

export interface HeatmapCell {
  active: boolean;
}

const STORAGE_KEY = "adoptimizer_state";

const DEFAULT_METRICS: AdMetricsInput = {
  cpm: 248,
  hookRate: 34,
  holdRate: 19,
  ctrLink: 1.8,
  frequency: 3.1,
  roas: 2.1,
};

const DEFAULT_SIGNALS: SignalAuditInput = {
  pixelEvents: "firing",
  emqScore: 5.2,
  attributionWindow: "7d_click_1d_view",
  audienceOverlap: 38,
  learningPhase: "limited",
  capiConnected: false,
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return null;
}

function saveState(state: any) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function useAdOptimizerStore() {
  const saved = loadState();

  const [metrics, setMetrics] = useState<AdMetricsInput>(saved?.metrics || DEFAULT_METRICS);
  const [signals, setSignals] = useState<SignalAuditInput>(saved?.signals || DEFAULT_SIGNALS);
  const [heatmap, setHeatmap] = useState<boolean[]>(saved?.heatmap || Array(35).fill(false));
  const [currentBudget, setCurrentBudget] = useState<number>(saved?.currentBudget || 1000);

  useEffect(() => {
    saveState({ metrics, signals, heatmap, currentBudget });
  }, [metrics, signals, heatmap, currentBudget]);

  const updateMetric = useCallback((key: keyof AdMetricsInput, value: number) => {
    setMetrics(prev => ({ ...prev, [key]: value }));
  }, []);

  const updateSignal = useCallback(<K extends keyof SignalAuditInput>(key: K, value: SignalAuditInput[K]) => {
    setSignals(prev => ({ ...prev, [key]: value }));
  }, []);

  const toggleHeatmapCell = useCallback((index: number) => {
    setHeatmap(prev => {
      const next = [...prev];
      next[index] = !next[index];
      return next;
    });
  }, []);

  const signalHealthScore = calculateSignalHealth(signals);

  return {
    metrics, setMetrics, updateMetric,
    signals, setSignals, updateSignal,
    heatmap, toggleHeatmapCell,
    currentBudget, setCurrentBudget,
    signalHealthScore,
  };
}

function calculateSignalHealth(s: SignalAuditInput): number {
  let score = 0;
  // Pixel events: 20 pts
  if (s.pixelEvents === "firing") score += 20;
  else if (s.pixelEvents === "partial") score += 10;
  // EMQ: 20 pts
  score += Math.min(20, (s.emqScore / 10) * 20);
  // Attribution: 15 pts
  if (s.attributionWindow === "7d_click_1d_view") score += 15;
  else if (s.attributionWindow === "7d_click") score += 10;
  else score += 5;
  // Overlap: 15 pts (lower is better)
  score += Math.max(0, 15 - (s.audienceOverlap / 100) * 15);
  // Learning: 15 pts
  if (s.learningPhase === "completed") score += 15;
  else if (s.learningPhase === "active") score += 10;
  else score += 3;
  // CAPI: 15 pts
  if (s.capiConnected) score += 15;

  return Math.round(score);
}
