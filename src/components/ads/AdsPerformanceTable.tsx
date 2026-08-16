import { useState, useMemo, useEffect, useRef, Fragment } from "react";
import { cn } from "@/lib/utils";
import { useColumnPresets } from "@/hooks/useColumnPresets";
import { ArrowUpDown, Columns3, Download, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useReadOnly } from "@/contexts/ReadOnlyContext";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ALL_COLUMNS,
  DEFAULT_COLUMN_KEYS,
  getColumnDef,
  getAction,
  getActionValue,
  getCostPerAction,
  getMetaRawValue,
  getPrimaryConversion,
  BREAKDOWN_OPTIONS,
  type AdColumnDef,
  type BreakdownOption,
} from "@/lib/ad-columns";
import { computeSignal, SIGNAL_COLORS, type SignalLevel } from "@/lib/ad-signals";
import { evaluateRules, evaluateRuleForMetric, COLUMN_TO_METRIC, type SignalRule, type RuleMatch } from "@/lib/rule-engine";
import { ColumnCustomizerSidebar } from "./ColumnCustomizerSidebar";
import { SignalDetailPanel } from "./SignalDetailPanel";
import { HealthScoreCell } from "./HealthScoreCell";
import { computeCreativeMetrics, scoreToStars, scoreColor } from "@/lib/creative-score";
import { useCustomMetrics } from "@/hooks/useCustomMetrics";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useDateRange } from "@/contexts/DateRangeContext";
import { format } from "date-fns";
import { ChevronRight } from "lucide-react";


interface AdsPerformanceTableProps {
  data: any[];
  workspaceId: string | null;
  signalFilter?: SignalLevel | "all";
  signalRules?: SignalRule[];
}

const SELECT_COLUMN_WIDTH = 40;
const SCORE_COLUMN_WIDTH = 70;
const PINNED_BASE_WIDTH = SELECT_COLUMN_WIDTH + SCORE_COLUMN_WIDTH;

function formatCurrency(v: number): string {
  if (!v && v !== 0) return "—";
  return "$" + v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatNumber(v: number): string {
  if (!v && v !== 0) return "—";
  return v.toLocaleString();
}

function formatPercent(v: number): string {
  if (!v && v !== 0) return "—";
  return v.toFixed(2) + "%";
}

function cellBgClass(level: SignalLevel): string {
  switch (level) {
    case "excellent": return "bg-excellent/40 text-excellent-foreground font-medium";
    case "positive":  return "bg-success/40 text-success-foreground font-medium";
    case "warning":   return "bg-warning/40 text-warning-foreground font-medium";
    case "critical":  return "bg-destructive/40 text-destructive-foreground font-medium";
    default: return "";
  }
}

// Aggregate metrics for a set of rows, grouped by the given key. Returns a
// campaign-shaped object per group so `renderCell` works unchanged.
function aggregateBy(
  rows: any[],
  keyFn: (r: any) => string,
  labelFn: (r: any) => { id: string; name: string; extras?: any },
): any[] {
  const map = new Map<string, any>();
  for (const row of rows) {
    const key = keyFn(row);
    if (!key) continue;
    if (!map.has(key)) {
      const meta = labelFn(row);
      map.set(key, {
        campaign_id: meta.id,
        campaign_name: meta.name,
        objective: row.objective,
        effective_status: row.effective_status,
        bid_strategy: row.bid_strategy,
        buying_type: row.buying_type,
        daily_budget: row.daily_budget,
        lifetime_budget: row.lifetime_budget,
        start_time: row.start_time,
        stop_time: row.stop_time,
        creative_thumb_url: row.creative_thumb_url,
        _parent_campaign_id: row.campaign_id,
        _parent_adset_id: row.adset_id,
        spend: 0, impressions: 0, clicks: 0, conversions: 0, revenue: 0,
        _actions: {} as Record<string, number>,
        _action_values: {} as Record<string, number>,
        _reach: 0, _frequency_sum: 0, _days: 0,
        _meta_raw_latest: row.meta_raw,
        meta_raw: null as any,
        ...(meta.extras || {}),
      });
    }
    const agg = map.get(key)!;
    agg.spend += Number(row.spend) || 0;
    agg.impressions += Number(row.impressions) || 0;
    agg.clicks += Number(row.clicks) || 0;
    agg.conversions += Number(row.conversions) || 0;
    agg.revenue += Number(row.revenue) || 0;
    agg._days += 1;
    const mr = row.meta_raw;
    if (mr) {
      agg._reach += Number(mr.reach) || 0;
      agg._frequency_sum += Number(mr.frequency) || 0;
      for (const a of (mr.actions || [])) {
        agg._actions[a.action_type] = (agg._actions[a.action_type] || 0) + parseInt(a.value || '0');
      }
      for (const a of (mr.action_values || [])) {
        agg._action_values[a.action_type] = (agg._action_values[a.action_type] || 0) + parseFloat(a.value || '0');
      }
      agg._meta_raw_latest = mr;
    }
  }
  return Array.from(map.values()).map(agg => {
    const actions = Object.entries(agg._actions).map(([action_type, value]) => ({ action_type, value: String(value) }));
    const action_values = Object.entries(agg._action_values).map(([action_type, value]) => ({ action_type, value: String(value) }));
    const cost_per_action_type = actions.map(a => ({
      action_type: a.action_type,
      value: String(parseInt(a.value) > 0 ? (agg.spend / parseInt(a.value)).toFixed(2) : '0'),
    }));
    agg.meta_raw = {
      ...(agg._meta_raw_latest || {}),
      actions, action_values, cost_per_action_type,
      reach: agg._reach,
      frequency: agg._days > 0 ? (agg._frequency_sum / agg._days) : 0,
      cpc: agg.clicks > 0 ? agg.spend / agg.clicks : 0,
      cpm: agg.impressions > 0 ? (agg.spend / agg.impressions) * 1000 : 0,
      ctr: agg.impressions > 0 ? (agg.clicks / agg.impressions) * 100 : 0,
      unique_clicks: 0, unique_ctr: 0,
    };
    delete agg._actions; delete agg._action_values;
    delete agg._reach; delete agg._frequency_sum; delete agg._days;
    delete agg._meta_raw_latest;
    return agg;
  });
}

function aggregateByCampaign(rows: any[]): any[] {
  return aggregateBy(
    rows.filter(r => (r.level || 'campaign') === 'campaign'),
    (r) => r.campaign_id || r.campaign_name || 'Unknown',
    (r) => ({ id: r.campaign_id, name: r.campaign_name || 'Unknown' }),
  );
}

function getRowSignal(row: any, signalRules?: SignalRule[]): { level: SignalLevel; label: string; reason: string; recommendation: string; ruleName?: string } {
  if (signalRules && signalRules.length > 0) {
    const match = evaluateRules(row, signalRules);
    if (match) {
      return { level: match.signal, label: match.badge, reason: match.tooltip, recommendation: `Matched rule: ${match.ruleName}`, ruleName: match.ruleName };
    }
  }
  return computeSignal(row);
}

function SignalBadgeInline({ row, signalRules, onClick }: { row: any; signalRules?: SignalRule[]; onClick?: (row: any, signal: any) => void }) {
  const signal = getRowSignal(row, signalRules);
  if (signal.level === "none") return null;
  const colors = SIGNAL_COLORS[signal.level];

  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            onClick={(e) => { e.stopPropagation(); onClick?.(row, signal); }}
            className={cn(
              "inline-flex items-center gap-0.5 rounded-full px-1.5 py-px ml-1.5 shrink-0 cursor-pointer hover:opacity-80 transition-opacity",
              colors.bg, colors.text
            )}
            style={{ fontSize: "10px", maxWidth: "70px", fontWeight: 600 }}
          >
            {colors.dot} {signal.label}
          </span>
        </TooltipTrigger>
        <TooltipContent
          side="bottom"
          align="start"
          className="max-w-[220px] rounded-lg border-0 px-3 py-2.5 shadow-xl"
          style={{ backgroundColor: "#0f1117", color: "#fff", zIndex: 100 }}
        >
          <p className="text-xs font-medium leading-relaxed">{signal.reason}</p>
          <p className="text-[11px] mt-1.5 opacity-80 leading-relaxed">{signal.recommendation}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

function AdStatusToggle({ row, workspaceId }: { row: any; workspaceId: string | null }) {
  const { readOnly } = useReadOnly();
  const initial = row.effective_status === 'ACTIVE';
  const [checked, setChecked] = useState(initial);
  const [loading, setLoading] = useState(false);

  useEffect(() => { setChecked(row.effective_status === 'ACTIVE'); }, [row.effective_status]);

  const onToggle = async (next: boolean) => {
    if (!workspaceId) { toast.error("No workspace"); return; }
    const id = row.campaign_id || row.adset_id || row.ad_id;
    if (!id) { toast.error("Missing ad object id"); return; }
    const prev = checked;
    setChecked(next);
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("meta-campaign-toggle", {
        body: { workspace_id: workspaceId, campaign_id: id, status: next ? "ACTIVE" : "PAUSED" },
      });
      if (error || (data as any)?.error) throw new Error((data as any)?.error || error?.message);
      row.effective_status = next ? "ACTIVE" : "PAUSED";
      toast.success(next ? "Turned on" : "Paused");
    } catch (e: any) {
      setChecked(prev);
      toast.error("Failed: " + (e?.message || "unknown"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Switch
      checked={checked}
      disabled={loading || readOnly}
      onCheckedChange={onToggle}
      onClick={(e) => e.stopPropagation()}
      className="data-[state=checked]:bg-primary"
    />
  );
}

function renderCell(col: AdColumnDef, row: any, signalRules?: SignalRule[], onSignalClick?: (row: any, signal: any) => void, onNameClick?: (row: any) => void, workspaceId?: string | null): React.ReactNode {
  const mr = row.meta_raw || {};

  switch (col.key) {
    case 'toggle':
      return <AdStatusToggle row={row} workspaceId={workspaceId ?? null} />;
    case 'campaign_name':
      return (
        <div className="flex items-center gap-2 max-w-[260px]">
          {row.creative_thumb_url ? (
            <img
              src={row.creative_thumb_url}
              alt=""
              className="h-10 w-10 rounded object-cover shrink-0 border border-border"
              loading="lazy"
            />
          ) : null}
          <div className="min-w-0">
            {onNameClick ? (
              <button
                onClick={(e) => { e.stopPropagation(); onNameClick(row); }}
                className="font-medium text-sm truncate text-left hover:text-primary hover:underline block max-w-full"
                title={row.campaign_name}
              >
                {row.campaign_name}
              </button>
            ) : (
              <div className="font-medium text-sm truncate" title={row.campaign_name}>{row.campaign_name}</div>
            )}
            {row.objective && <div className="text-[10px] text-muted-foreground truncate">{row.objective.replace('OUTCOME_', '')}</div>}
          </div>
          <SignalBadgeInline row={row} signalRules={signalRules} onClick={onSignalClick} />
        </div>
      );
    case 'results': {
      const pc = getPrimaryConversion(mr, row.objective);
      return (
        <div>
          <div className="font-medium text-sm">{formatNumber(pc.count)}</div>
          <div className="text-[10px] text-muted-foreground">{pc.label}</div>
        </div>
      );
    }
    case 'cost_per_result': {
      const pc = getPrimaryConversion(mr, row.objective);
      const cost = pc.count > 0 ? row.spend / pc.count : 0;
      return (
        <div>
          <div className="font-medium text-sm">{cost > 0 ? formatCurrency(cost) : '—'}</div>
          <div className="text-[10px] text-muted-foreground">Per {pc.label}</div>
        </div>
      );
    }
    case 'spend':
      return <span className="font-medium">{formatCurrency(row.spend)}</span>;
    case 'impressions':
      return formatNumber(row.impressions);
    case 'clicks':
      return formatNumber(row.clicks);
    case 'roas': {
      const roas = row.spend > 0 ? row.revenue / row.spend : 0;
      const roasFromMeta = mr.website_purchase_roas?.[0]?.value;
      const val = roasFromMeta ? parseFloat(roasFromMeta) : roas;
      return (
        <span className={cn("font-medium", val >= 3 ? "text-success" : val >= 1 ? "text-warning" : "text-destructive")}>
          {val > 0 ? val.toFixed(2) + "x" : "—"}
        </span>
      );
    }
    case 'ctr':
      return formatPercent(mr.ctr || (row.impressions > 0 ? (row.clicks / row.impressions) * 100 : 0));
    case 'lpv_rate': {
      const lpv = getAction(mr, 'landing_page_view');
      const linkClicks = getAction(mr, 'link_click') || row.clicks;
      return lpv && linkClicks ? formatPercent((lpv / linkClicks) * 100) : "—";
    }
    case 'hook_rate': {
      const cm = computeCreativeMetrics(row);
      return cm.hook_rate == null ? "—" : formatPercent(cm.hook_rate);
    }
    case 'hold_rate': {
      const cm = computeCreativeMetrics(row);
      return cm.hold_rate == null ? "—" : formatPercent(cm.hold_rate);
    }
    case 'purchase_rate_lpv': {
      const cm = computeCreativeMetrics(row);
      return cm.purchase_rate_lpv == null ? "—" : formatPercent(cm.purchase_rate_lpv);
    }
    case 'creative_score': {
      const cm = computeCreativeMetrics(row);
      if (cm.creative_score == null) return <span className="text-muted-foreground">—</span>;
      const col = scoreColor(cm.creative_score);
      const stars = "★".repeat(cm.stars) + "☆".repeat(5 - cm.stars);
      return (
        <TooltipProvider delayDuration={100}>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className={cn(
                "inline-flex flex-col items-center justify-center rounded-md border px-2 py-1 cursor-help min-w-[64px]",
                col.bg, col.border, col.text,
              )}>
                <span className="text-sm font-semibold tabular-nums leading-none">{cm.creative_score}<span className="text-[10px] opacity-70">/100</span></span>
                <span className="text-[10px] leading-none mt-0.5 tracking-tighter">{stars}</span>
              </div>
            </TooltipTrigger>
            <TooltipContent side="left" className="text-xs">
              <div className="font-semibold mb-1">Creative Score {cm.creative_score}/100 &nbsp;{stars}</div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
                <span>Hook Rate</span><span className="text-right tabular-nums">{cm.hook_rate == null ? "—" : cm.hook_rate.toFixed(1) + "%"}</span>
                <span>Hold Rate</span><span className="text-right tabular-nums">{cm.hold_rate == null ? "—" : cm.hold_rate.toFixed(1) + "%"}</span>
                <span>CTR (link)</span><span className="text-right tabular-nums">{cm.ctr_link == null ? "—" : cm.ctr_link.toFixed(2) + "%"}</span>
                <span>LPV Rate</span><span className="text-right tabular-nums">{cm.lpv_rate == null ? "—" : cm.lpv_rate.toFixed(1) + "%"}</span>
                <span>Purchase / LPV</span><span className="text-right tabular-nums">{cm.purchase_rate_lpv == null ? "—" : cm.purchase_rate_lpv.toFixed(2) + "%"}</span>
              </div>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    }
    default:
      break;
  }

  // Settings / text columns sourced directly from the row
  if (col.format === 'text') {
    const v = col.rowKey ? row[col.rowKey] : (col.metaRawKey ? mr[col.metaRawKey] : row[col.key]);
    if (!v) return "—";
    return <span className="text-xs">{String(v).replace(/_/g, ' ').toLowerCase()}</span>;
  }
  if (col.format === 'datetime') {
    const v = col.rowKey ? row[col.rowKey] : null;
    if (!v) return "—";
    try { return <span className="text-xs">{new Date(v).toLocaleDateString()}</span>; }
    catch { return "—"; }
  }
  if (col.format === 'duration_secs') {
    const v = col.metaRawKey ? getMetaRawValue(mr, col.metaRawKey) : 0;
    if (!v) return "—";
    const s = Math.round(Number(v));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }
  if (col.format === 'action_value') {
    const v = getActionValue(mr, col.actionType!);
    return v > 0 ? formatCurrency(v) : "—";
  }

  switch (col.format) {
    case 'action':
      return formatNumber(getAction(mr, col.actionType!));
    case 'cost_per_action': {
      const cpa = getCostPerAction(mr, col.actionType!);
      return cpa > 0 ? formatCurrency(cpa) : "—";
    }
    case 'currency': {
      const v = col.rowKey ? row[col.rowKey]
        : col.metaRawKey ? getMetaRawValue(mr, col.metaRawKey)
        : (row[col.key] || 0);
      return formatCurrency(Number(v) || 0);
    }
    case 'number': {
      const v = col.rowKey ? row[col.rowKey]
        : col.metaRawKey ? getMetaRawValue(mr, col.metaRawKey)
        : (row[col.key] || 0);
      if (typeof v !== 'number') return v || "—";
      if (col.key === 'frequency' || col.key === 'aw_frequency') return v.toFixed(2);
      return formatNumber(Math.round(v));
    }
    case 'percent': {
      const v = col.metaRawKey ? getMetaRawValue(mr, col.metaRawKey) : (row[col.key] || 0);
      return formatPercent(Number(v) || 0);
    }
    case 'roas': {
      // Generic ROAS column (Website Purchase ROAS, Mobile App ROAS)
      let val = 0;
      if (col.key === 'website_purchase_roas') val = parseFloat(mr.website_purchase_roas?.[0]?.value || '0');
      else if (col.key === 'mobile_app_purchase_roas') val = parseFloat(mr.mobile_app_purchase_roas?.[0]?.value || '0');
      else val = row.spend > 0 ? row.revenue / row.spend : 0;
      return val > 0 ? <span className="font-medium">{val.toFixed(2) + "x"}</span> : "—";
    }
    case 'ranking': {
      const v = col.metaRawKey ? mr[col.metaRawKey] : null;
      if (!v || v === 'UNKNOWN') return "—";
      const colorMap: Record<string, string> = {
        'ABOVE_AVERAGE_35': 'text-success',
        'AVERAGE': 'text-warning',
        'BELOW_AVERAGE_35': 'text-destructive',
        'BELOW_AVERAGE_20': 'text-destructive',
        'BELOW_AVERAGE_10': 'text-destructive',
      };
      return <span className={cn("text-xs font-medium", colorMap[v] || "")}>{v.replace(/_/g, ' ').toLowerCase()}</span>;
    }
    case 'time': {
      const v = col.metaRawKey ? getMetaRawValue(mr, col.metaRawKey) : 0;
      if (!v) return "—";
      return `${Math.round(Number(v))}s`;
    }
    case 'custom': {
      const v = getCellNumericValue(col, row);
      if (!isFinite(v) || v === 0) return "—";
      const fmt = col.formula?.outputFormat || 'number';
      if (fmt === 'currency') return formatCurrency(v);
      if (fmt === 'percent') return formatPercent(v * 100);
      return Math.abs(v) >= 100 ? formatNumber(Math.round(v)) : v.toFixed(2);
    }
    default:
      return "—";
  }
}

function getCellNumericValue(col: AdColumnDef, row: any): number {
  const mr = row.meta_raw || {};
  if (col.format === 'custom' && col.formula) {
    const aCol = getColumnDef(col.formula.a);
    const bCol = getColumnDef(col.formula.b);
    if (!aCol || !bCol) return 0;
    const a = getCellNumericValue(aCol, row);
    const b = getCellNumericValue(bCol, row);
    switch (col.formula.op) {
      case '+': return a + b;
      case '-': return a - b;
      case '*': return a * b;
      case '/': return b !== 0 ? a / b : 0;
    }
  }
  switch (col.key) {
    case 'spend': return row.spend;
    case 'impressions': return row.impressions;
    case 'clicks': return row.clicks;
    case 'roas': return row.spend > 0 ? row.revenue / row.spend : 0;
    case 'ctr': return mr.ctr || 0;
    case 'results': return getPrimaryConversion(mr, row.objective).count;
    case 'cost_per_result': {
      const pc = getPrimaryConversion(mr, row.objective);
      return pc.count > 0 ? row.spend / pc.count : 0;
    }
    case 'creative_score': return computeCreativeMetrics(row).creative_score ?? 0;
    case 'hook_rate': return computeCreativeMetrics(row).hook_rate ?? 0;
    case 'hold_rate': return computeCreativeMetrics(row).hold_rate ?? 0;
    case 'purchase_rate_lpv': return computeCreativeMetrics(row).purchase_rate_lpv ?? 0;
    default:
      break;
  }
  if (col.format === 'action') return getAction(mr, col.actionType!);
  if (col.format === 'cost_per_action') return getCostPerAction(mr, col.actionType!);
  if (col.format === 'action_value') return getActionValue(mr, col.actionType!);
  if (col.metaRawKey) return Number(getMetaRawValue(mr, col.metaRawKey)) || 0;
  if (col.rowKey) return Number(row[col.rowKey]) || 0;
  return Number(row[col.key]) || 0;
}

export function AdsPerformanceTable({ data, workspaceId, signalFilter = "all", signalRules }: AdsPerformanceTableProps) {
  const {
    columnKeys,
    activePresetName,
    allPresets,
    applyPreset,
    applyColumns,
    saveAsPreset,
    deletePreset,
  } = useColumnPresets(workspaceId);
  const { metrics: customMetrics, addMetric: addCustomMetric, deleteMetric: deleteCustomMetric } = useCustomMetrics(workspaceId);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sortKey, setSortKey] = useState<string>("spend");
  const [sortAsc, setSortAsc] = useState(false);
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [detailRow, setDetailRow] = useState<any | null>(null);
  const [detailSignal, setDetailSignal] = useState<any | null>(null);

  // Breakdown state
  const { from, to } = useDateRange();
  const [breakdown, setBreakdown] = useState<BreakdownOption | null>(null);
  const [breakdownLoading, setBreakdownLoading] = useState(false);
  const [breakdownRows, setBreakdownRows] = useState<any[]>([]);
  const [expandedCampaigns, setExpandedCampaigns] = useState<Set<string>>(new Set());
  const [expandedAdsets, setExpandedAdsets] = useState<Set<string>>(new Set());

  // Hierarchical view state (Meta Ads Manager style)
  const [viewLevel, setViewLevel] = useState<'campaign' | 'adset' | 'ad'>('campaign');
  const [campaignFilter, setCampaignFilter] = useState<{ id: string; name: string } | null>(null);
  const [adsetFilter, setAdsetFilter] = useState<{ id: string; name: string } | null>(null);

  // Column resize + reorder state
  const widthsStorageKey = workspaceId ? `adliq.colw.${workspaceId}` : null;
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>({});
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<{ key: string; side: "left" | "right" } | null>(null);
  const resizeRef = useRef<{ key: string; startX: number; startWidth: number } | null>(null);

  useEffect(() => {
    if (!widthsStorageKey) return;
    try {
      const raw = localStorage.getItem(widthsStorageKey);
      if (raw) setColumnWidths(JSON.parse(raw));
    } catch {}
  }, [widthsStorageKey]);

  const persistWidths = (next: Record<string, number>) => {
    setColumnWidths(next);
    if (widthsStorageKey) {
      try { localStorage.setItem(widthsStorageKey, JSON.stringify(next)); } catch {}
    }
  };

  const getWidth = (col: AdColumnDef) => columnWidths[col.key] ?? col.width ?? 120;

  const onResizeMouseDown = (col: AdColumnDef, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    resizeRef.current = { key: col.key, startX: e.clientX, startWidth: getWidth(col) };
    const onMove = (ev: MouseEvent) => {
      const r = resizeRef.current;
      if (!r) return;
      const delta = ev.clientX - r.startX;
      const w = Math.max(60, Math.min(600, r.startWidth + delta));
      setColumnWidths(prev => ({ ...prev, [r.key]: w }));
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      const r = resizeRef.current;
      resizeRef.current = null;
      if (r && widthsStorageKey) {
        setColumnWidths(prev => {
          try { localStorage.setItem(widthsStorageKey, JSON.stringify(prev)); } catch {}
          return prev;
        });
      }
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const onResizeDoubleClick = (col: AdColumnDef) => {
    const next = { ...columnWidths };
    delete next[col.key];
    persistWidths(next);
  };

  const onHeaderDragStart = (col: AdColumnDef, e: React.DragEvent) => {
    setDragKey(col.key);
    e.dataTransfer.effectAllowed = "move";
    try { e.dataTransfer.setData("text/plain", col.key); } catch {}
  };

  const onHeaderDragOver = (col: AdColumnDef, e: React.DragEvent) => {
    if (!dragKey || dragKey === col.key) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const side = e.clientX < rect.left + rect.width / 2 ? "left" : "right";
    setDropTarget(prev => (prev?.key === col.key && prev.side === side ? prev : { key: col.key, side }));
  };

  const onHeaderDragEnd = () => {
    setDragKey(null);
    setDropTarget(null);
  };

  const onHeaderDrop = (col: AdColumnDef, e: React.DragEvent) => {
    e.preventDefault();
    const src = dragKey;
    const target = dropTarget?.key === col.key ? dropTarget : null;
    onHeaderDragEnd();
    if (!src || src === col.key || !target) return;
    reorderColumnKey(src, target.key, target.side);
  };

  const onEndZoneDragOver = (e: React.DragEvent) => {
    if (!dragKey) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDropTarget({ key: "__end__", side: "right" });
  };

  const onEndZoneDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const src = dragKey;
    onHeaderDragEnd();
    if (!src) return;
    reorderColumnKey(src, "__end__", "right");
  };


  const handleSignalClick = (row: any, signal: any) => {
    setDetailRow(row);
    setDetailSignal(signal);
  };

  const reorderColumnKey = (src: string, targetKey: string, side: "left" | "right") => {
    const keys = [...columnKeys];
    const srcIdx = keys.indexOf(src);
    if (srcIdx < 0) return;
    keys.splice(srcIdx, 1);
    if (targetKey === "__end__") {
      keys.push(src);
    } else {
      const tIdx = keys.indexOf(targetKey);
      if (tIdx < 0) { keys.push(src); }
      else keys.splice(side === "left" ? tIdx : tIdx + 1, 0, src);
    }
    applyColumns(keys);
  };


  const selectBreakdown = async (opt: BreakdownOption | null) => {
    setBreakdown(opt);
    setBreakdownRows([]);
    setExpandedCampaigns(new Set());
    if (!opt || !workspaceId) return;
    setBreakdownLoading(true);
    try {
      const since = format(from, "yyyy-MM-dd");
      const until = format(to, "yyyy-MM-dd");
      const { data: result, error } = await supabase.functions.invoke("facebook-sync-breakdown", {
        body: {
          workspace_id: workspaceId,
          breakdown_key: opt.key,
          since, until,
          ...(opt.timeIncrement ? { time_increment: opt.timeIncrement } : {}),
        },
      });
      if (error) throw error;
      // After sync, read from db
      const { data: rows } = await supabase
        .from("ad_breakdown_metrics")
        .select("*")
        .eq("workspace_id", workspaceId)
        .eq("breakdown_key", opt.key)
        .eq("date_from", since)
        .eq("date_to", until);
      setBreakdownRows(rows || []);
    } catch (e) {
      console.error("breakdown load failed", e);
    } finally {
      setBreakdownLoading(false);
    }
  };

  const toggleCampaignExpand = (id: string) => {
    setExpandedCampaigns(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleAdsetExpand = (id: string) => {
    setExpandedAdsets(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const breakdownByCampaign = useMemo(() => {
    const map = new Map<string, any[]>();
    for (const r of breakdownRows) {
      const cid = r.campaign_id || "account";
      if (!map.has(cid)) map.set(cid, []);
      map.get(cid)!.push(r);
    }
    return map;
  }, [breakdownRows]);

  const campaignAgg = useMemo(() => aggregateByCampaign(data), [data]);

  // Aggregations for view-switching (Meta Ads Manager style)
  const aggregated = useMemo(() => {
    if (viewLevel === 'campaign') return campaignAgg;

    if (viewLevel === 'adset') {
      let adsetRows = (data || []).filter((r: any) => r.level === 'adset');
      if (campaignFilter) adsetRows = adsetRows.filter((r: any) => r.campaign_id === campaignFilter.id);
      return aggregateBy(
        adsetRows,
        (r) => r.adset_id || r.adset_name || '',
        (r) => ({ id: r.adset_id, name: r.adset_name || 'Untitled ad set' }),
      );
    }

    // ad level
    let adRows = (data || []).filter((r: any) => r.level === 'ad');
    if (adsetFilter) adRows = adRows.filter((r: any) => r.adset_id === adsetFilter.id);
    else if (campaignFilter) adRows = adRows.filter((r: any) => r.campaign_id === campaignFilter.id);
    return aggregateBy(
      adRows,
      (r) => r.ad_id || r.ad_name || '',
      (r) => ({ id: r.ad_id, name: r.ad_name || 'Untitled ad' }),
    );
  }, [data, viewLevel, campaignFilter, adsetFilter, campaignAgg]);

  const handleNameClick = (row: any) => {
    if (viewLevel === 'campaign') {
      setCampaignFilter({ id: row.campaign_id, name: row.campaign_name });
      setAdsetFilter(null);
      setViewLevel('adset');
    } else if (viewLevel === 'adset') {
      // row.campaign_id here is the adset id (from aggregateBy)
      setAdsetFilter({ id: row.campaign_id, name: row.campaign_name });
      setViewLevel('ad');
    }
  };

  // Ad set rows grouped by parent campaign_id
  const adsetsByCampaign = useMemo(() => {
    const adsetRows = (data || []).filter((r: any) => r.level === 'adset');
    const grouped = aggregateBy(
      adsetRows,
      (r) => r.adset_id || r.adset_name || '',
      (r) => ({ id: r.adset_id, name: r.adset_name || 'Untitled ad set' }),
    );
    const map = new Map<string, any[]>();
    for (const g of grouped) {
      const cid = g._parent_campaign_id || 'unknown';
      if (!map.has(cid)) map.set(cid, []);
      map.get(cid)!.push(g);
    }
    return map;
  }, [data]);

  // Ad rows grouped by parent adset_id
  const adsByAdset = useMemo(() => {
    const adRows = (data || []).filter((r: any) => r.level === 'ad');
    const grouped = aggregateBy(
      adRows,
      (r) => r.ad_id || r.ad_name || '',
      (r) => ({ id: r.ad_id, name: r.ad_name || 'Untitled ad' }),
    );
    const map = new Map<string, any[]>();
    for (const g of grouped) {
      const aid = g._parent_adset_id || 'unknown';
      if (!map.has(aid)) map.set(aid, []);
      map.get(aid)!.push(g);
    }
    return map;
  }, [data]);

  // Badge: only non-cellcolor rules drive the campaign-status badge
  const badgeRules = useMemo(
    () => (signalRules || []).filter(r => (r as any).kind !== "cellcolor"),
    [signalRules]
  );
  // Cell coloring uses ALL rules (badge + cellcolor) so every metric the user
  // has a rule for gets a coloured background automatically.
  const cellColorRules = useMemo(() => signalRules || [], [signalRules]);

  const filtered = useMemo(() => {
    if (signalFilter === "all") return aggregated;
    return aggregated.filter(row => getRowSignal(row, badgeRules).level === signalFilter);
  }, [aggregated, signalFilter, badgeRules]);

  const sorted = useMemo(() => {
    const col = getColumnDef(sortKey);
    if (!col) return filtered;
    return [...filtered].sort((a, b) => {
      const aVal = getCellNumericValue(col, a);
      const bVal = getCellNumericValue(col, b);
      return sortAsc ? aVal - bVal : bVal - aVal;
    });
  }, [filtered, sortKey, sortAsc]);

  const columns = columnKeys.map(k => getColumnDef(k)).filter(Boolean) as AdColumnDef[];
  const stickyColumns = columns.filter(c => c.sticky);
  const scrollColumns = columns.filter(c => !c.sticky);
  const tableMinWidth = PINNED_BASE_WIDTH
    + stickyColumns.reduce((sum, col) => sum + (col.width || 120), 0)
    + scrollColumns.reduce((sum, col) => sum + getWidth(col), 0)
    + 24; // end-zone drop target

  const toggleSort = (key: string) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(false); }
  };

  const toggleRow = (id: string) => {
    setSelectedRows(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selectedRows.size === sorted.length) setSelectedRows(new Set());
    else setSelectedRows(new Set(sorted.map(r => r.campaign_id || r.campaign_name)));
  };

  const summaryRow = useMemo(() => {
    if (sorted.length === 0) return null;
    const sum = { spend: 0, impressions: 0, clicks: 0, conversions: 0, revenue: 0 };
    for (const r of sorted) {
      sum.spend += r.spend;
      sum.impressions += r.impressions;
      sum.clicks += r.clicks;
      sum.conversions += r.conversions;
      sum.revenue += r.revenue;
    }
    return sum;
  }, [sorted]);

  const handleExport = () => {
    const headers = columns.filter(c => c.key !== 'toggle').map(c => c.label);
    const csvRows = [headers.join(",")];
    for (const row of sorted) {
      const cells = columns.filter(c => c.key !== 'toggle').map(col => {
        const val = getCellNumericValue(col, row);
        if (col.key === 'campaign_name') return `"${row.campaign_name}"`;
        return val;
      });
      csvRows.push(cells.join(","));
    }
    const blob = new Blob([csvRows.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ads-performance.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  // Compute signal counts for filter badge counts
  const signalCounts = useMemo(() => {
    const counts = { critical: 0, warning: 0, positive: 0, none: 0 };
    for (const row of aggregated) {
      const s = getRowSignal(row, signalRules);
      counts[s.level]++;
    }
    return counts;
  }, [aggregated]);

  const levelTabs: { key: 'campaign' | 'adset' | 'ad'; label: string }[] = [
    { key: 'campaign', label: 'Campaigns' },
    { key: 'adset', label: 'Ad Sets' },
    { key: 'ad', label: 'Ads' },
  ];

  return (
    <div className="space-y-3">
      {/* Level tabs + breadcrumb (Meta Ads Manager style) */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="inline-flex items-center rounded-lg border border-border bg-muted/30 p-0.5">
          {levelTabs.map(t => (
            <button
              key={t.key}
              onClick={() => {
                setViewLevel(t.key);
                if (t.key === 'campaign') { setCampaignFilter(null); setAdsetFilter(null); }
                if (t.key === 'adset') setAdsetFilter(null);
              }}
              className={cn(
                "px-3 py-1.5 text-xs font-medium rounded-md transition-colors",
                viewLevel === t.key ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        {(campaignFilter || adsetFilter) && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground flex-wrap">
            <button
              onClick={() => { setCampaignFilter(null); setAdsetFilter(null); setViewLevel('campaign'); }}
              className="hover:text-foreground hover:underline"
            >
              All Campaigns
            </button>
            {campaignFilter && (
              <>
                <ChevronRight className="h-3 w-3" />
                <button
                  onClick={() => { setAdsetFilter(null); setViewLevel('adset'); }}
                  className={cn("hover:text-foreground hover:underline max-w-[200px] truncate", !adsetFilter && "text-foreground font-medium")}
                  title={campaignFilter.name}
                >
                  {campaignFilter.name}
                </button>
              </>
            )}
            {adsetFilter && (
              <>
                <ChevronRight className="h-3 w-3" />
                <span className="text-foreground font-medium max-w-[200px] truncate" title={adsetFilter.name}>{adsetFilter.name}</span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="text-xs gap-1.5">
                Columns: {activePresetName}
                <ChevronDown className="h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {allPresets.map(preset => (
                <DropdownMenuItem key={preset.id} onClick={() => applyPreset(preset)} className={cn(activePresetName === preset.name && "bg-muted")}>
                  {preset.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Breakdown selector — mirrors Meta Ads Manager */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="text-xs gap-1.5">
                Breakdown: {breakdown ? breakdown.label : "None"}
                <ChevronDown className="h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="max-h-[420px] overflow-y-auto w-56">
              <DropdownMenuItem onClick={() => selectBreakdown(null)} className={cn(!breakdown && "bg-muted")}>
                None
              </DropdownMenuItem>
              {Array.from(new Set(BREAKDOWN_OPTIONS.map(o => o.category))).map(cat => (
                <div key={cat}>
                  <div className="px-2 pt-2 pb-1 text-[10px] uppercase tracking-wide text-muted-foreground">{cat}</div>
                  {BREAKDOWN_OPTIONS.filter(o => o.category === cat).map(opt => (
                    <DropdownMenuItem
                      key={opt.key}
                      onClick={() => selectBreakdown(opt)}
                      className={cn(breakdown?.key === opt.key && "bg-muted")}
                    >
                      {opt.label}
                    </DropdownMenuItem>
                  ))}
                </div>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {breakdownLoading && <span className="text-xs text-muted-foreground">Loading breakdown…</span>}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="text-xs gap-1.5" onClick={handleExport}>
            <Download className="h-3 w-3" /> Export
          </Button>
          <Button variant="outline" size="sm" className="text-xs gap-1.5" onClick={() => setSidebarOpen(true)}>
            <Columns3 className="h-3 w-3" /> Columns
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="max-h-[calc(100vh-18rem)] min-h-[220px] overflow-auto overscroll-contain">
          <table className="min-w-full text-sm" style={{ minWidth: tableMinWidth }}>
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="sticky left-0 top-0 z-30 bg-muted px-3 py-2.5 border-r border-border" style={{ width: SELECT_COLUMN_WIDTH, minWidth: SELECT_COLUMN_WIDTH }}>
                  <Checkbox
                    checked={sorted.length > 0 && selectedRows.size === sorted.length}
                    onCheckedChange={toggleAll}
                    className="h-3.5 w-3.5"
                  />
                </th>
                <th
                  className="sticky top-0 z-30 bg-muted px-3 py-2.5 text-left text-xs font-medium text-muted-foreground whitespace-nowrap border-r border-border"
                  style={{ left: SELECT_COLUMN_WIDTH, width: SCORE_COLUMN_WIDTH, minWidth: SCORE_COLUMN_WIDTH }}
                  title="Overall campaign health score (0–100). Click any score for the sub-score breakdown."
                >
                  Score
                </th>
                {stickyColumns.map((col, i) => {
                  const colWidth = col.width || 120;
                  const leftOffset = PINNED_BASE_WIDTH + stickyColumns.slice(0, i).reduce((sum, c) => sum + (c.width || 120), 0);
                  return (
                    <th
                      key={col.key}
                      onClick={() => col.format !== 'toggle' && toggleSort(col.key)}
                      className={cn(
                        "sticky top-0 z-30 bg-muted px-3 py-2.5 text-left text-xs font-medium text-muted-foreground whitespace-nowrap border-r border-border",
                        col.format !== 'toggle' && "cursor-pointer hover:text-foreground"
                      )}
                      style={{ left: leftOffset, width: colWidth, minWidth: colWidth }}
                    >
                      <span className="inline-flex items-center gap-1">
                        {col.label}
                        {col.format !== 'toggle' && <ArrowUpDown className="h-3 w-3" />}
                      </span>
                    </th>
                  );
                })}
                {scrollColumns.map(col => {
                  const w = getWidth(col);
                  const isDropL = dropTarget?.key === col.key && dropTarget.side === "left";
                  const isDropR = dropTarget?.key === col.key && dropTarget.side === "right";
                  const isDragging = dragKey === col.key;
                  return (
                  <th
                    key={col.key}
                    draggable
                    onDragStart={(e) => onHeaderDragStart(col, e)}
                    onDragOver={(e) => onHeaderDragOver(col, e)}
                    onDrop={(e) => onHeaderDrop(col, e)}
                    onDragEnd={onHeaderDragEnd}
                    onClick={() => toggleSort(col.key)}
                    className={cn(
                      "relative sticky top-0 z-20 bg-muted px-3 py-2.5 text-left text-xs font-medium text-muted-foreground whitespace-nowrap cursor-pointer hover:text-foreground border-r border-border last:border-r-0 select-none",
                      isDragging && "opacity-50",
                    )}
                    style={{ width: w, minWidth: w }}
                  >
                    <span className="inline-flex items-center gap-1">
                      {col.label}
                      <ArrowUpDown className="h-3 w-3" />
                    </span>
                    {isDropL && <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-primary pointer-events-none" />}
                    {isDropR && <span className="absolute right-0 top-0 bottom-0 w-0.5 bg-primary pointer-events-none" />}
                    <span
                      onMouseDown={(e) => onResizeMouseDown(col, e)}
                      onDoubleClick={() => onResizeDoubleClick(col)}
                      onClick={(e) => e.stopPropagation()}
                      onDragStart={(e) => e.preventDefault()}
                      className="absolute top-0 right-0 h-full w-1.5 cursor-col-resize hover:bg-primary/60 active:bg-primary z-30"
                      title="Drag to resize · double-click to reset"
                    />
                  </th>
                  );
                })}
                <th
                  onDragOver={onEndZoneDragOver}
                  onDrop={onEndZoneDrop}
                  className={cn(
                    "sticky top-0 z-20 bg-muted",
                    dropTarget?.key === "__end__" && "border-l-2 border-primary",
                  )}
                  style={{ width: 24, minWidth: 24 }}
                />

              </tr>
            </thead>
            <tbody>
              {sorted.map((row, idx) => {
                const rowId = row.campaign_id || row.campaign_name;
                const isSelected = selectedRows.has(rowId);
                const signal = getRowSignal(row, badgeRules);
                const borderColor = SIGNAL_COLORS[signal.level].border;
                const bdRows = breakdown ? (breakdownByCampaign.get(rowId) || []) : [];
                const adsets = !breakdown ? (adsetsByCampaign.get(rowId) || []) : [];
                const isExpanded = expandedCampaigns.has(rowId);
                const canExpand = breakdown ? bdRows.length > 0 : adsets.length > 0;

                // Renders a nested row (adset / ad / breakdown) using the same columns.
                const renderNested = (
                  synth: any,
                  key: string,
                  depth: number,
                  chevron?: React.ReactNode,
                ) => (
                  <tr key={key} className="bg-muted/20 text-xs border-b border-border/50">
                    <td className="sticky left-0 z-10 bg-muted px-3 py-2 border-r border-border" style={{ width: SELECT_COLUMN_WIDTH, minWidth: SELECT_COLUMN_WIDTH }}>
                      <div className="flex items-center gap-1" style={{ paddingLeft: depth * 12 }}>
                        {chevron}
                      </div>
                    </td>
                    <td className="sticky z-10 bg-muted px-3 py-2 border-r border-border" style={{ left: SELECT_COLUMN_WIDTH, width: SCORE_COLUMN_WIDTH, minWidth: SCORE_COLUMN_WIDTH }}>
                      <HealthScoreCell row={synth} />
                    </td>
                    {stickyColumns.map((col, i) => {
                      const colWidth = col.width || 120;
                      const leftOffset = PINNED_BASE_WIDTH + stickyColumns.slice(0, i).reduce((sum, c) => sum + (c.width || 120), 0);
                      return (
                        <td
                          key={col.key}
                          className="sticky z-10 bg-muted px-3 py-2 border-r border-border text-muted-foreground"
                          style={{ left: leftOffset, width: colWidth, minWidth: colWidth }}
                        >
                          {col.key === 'campaign_name' ? (
                            <div className="flex items-center gap-2" style={{ paddingLeft: depth * 10 }}>
                              {synth.creative_thumb_url && (
                                <img src={synth.creative_thumb_url} alt="" className="h-6 w-6 rounded object-cover shrink-0" />
                              )}
                              <span className="truncate" title={synth.campaign_name}>↳ {synth.campaign_name}</span>
                            </div>
                          ) : col.key === 'toggle' ? null
                            : renderCell(col, synth, undefined, undefined, undefined, workspaceId)}
                        </td>
                      );
                    })}
                    {scrollColumns.map(col => {
                      const w = getWidth(col);
                      return (
                      <td key={col.key} className="px-3 py-2 whitespace-nowrap border-r border-border last:border-r-0 text-muted-foreground" style={{ width: w, minWidth: w }}>
                        {renderCell(col, synth, undefined, undefined, undefined, workspaceId)}
                      </td>
                      );
                    })}
                    <td style={{ width: 24, minWidth: 24 }} />

                  </tr>
                );

                return (
                  <Fragment key={rowId + idx}>
                    <tr
                      className={cn(
                        "border-b border-border last:border-0 transition-colors",
                        isSelected ? "bg-primary/5" : "hover:bg-muted/50"
                      )}
                      style={{
                        borderLeft: signal.level !== "none" ? `3px solid ${borderColor}` : undefined,
                      }}
                    >
                      <td className="sticky left-0 z-10 bg-card px-3 py-2.5 border-r border-border" style={{ width: SELECT_COLUMN_WIDTH, minWidth: SELECT_COLUMN_WIDTH }}>
                        <div className="flex items-center gap-1">
                          {canExpand ? (
                            <button
                              onClick={() => toggleCampaignExpand(rowId)}
                              className="p-0.5 hover:bg-muted rounded"
                              title={breakdown ? "Toggle breakdown" : "Show ad sets"}
                            >
                              <ChevronRight className={cn("h-3 w-3 transition-transform", isExpanded && "rotate-90")} />
                            </button>
                          ) : <span className="w-4" />}
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => toggleRow(rowId)}
                            className="h-3.5 w-3.5"
                          />
                        </div>
                      </td>
                      <td className="sticky z-10 bg-card px-3 py-2.5 border-r border-border" style={{ left: SELECT_COLUMN_WIDTH, width: SCORE_COLUMN_WIDTH, minWidth: SCORE_COLUMN_WIDTH }}>
                        <HealthScoreCell row={row} />
                      </td>
                      {stickyColumns.map((col, i) => {
                        const colWidth = col.width || 120;
                        const leftOffset = PINNED_BASE_WIDTH + stickyColumns.slice(0, i).reduce((sum, c) => sum + (c.width || 120), 0);
                        const metric = COLUMN_TO_METRIC[col.key];
                        const cellMatch = metric && cellColorRules.length ? evaluateRuleForMetric(row, cellColorRules, metric) : null;
                        const cellBg = cellMatch ? cellBgClass(cellMatch.signal) : "bg-card";
                        return (
                          <td key={col.key} className={cn("sticky z-10 px-3 py-2.5 border-r border-border", cellBg)} style={{ left: leftOffset, width: colWidth, minWidth: colWidth }} title={cellMatch?.tooltip}>
                           {renderCell(col, row, badgeRules, handleSignalClick, viewLevel !== "ad" ? handleNameClick : undefined, workspaceId)}
                          </td>
                        );
                      })}
                      {scrollColumns.map(col => {
                        const metric = COLUMN_TO_METRIC[col.key];
                        const cellMatch = metric && cellColorRules.length ? evaluateRuleForMetric(row, cellColorRules, metric) : null;
                        const cellBg = cellMatch ? cellBgClass(cellMatch.signal) : "";
                        const w = getWidth(col);
                        return (
                          <td key={col.key} className={cn("px-3 py-2.5 whitespace-nowrap border-r border-border last:border-r-0", cellBg)} style={{ width: w, minWidth: w }} title={cellMatch?.tooltip}>
                            {renderCell(col, row, badgeRules, handleSignalClick, viewLevel !== "ad" ? handleNameClick : undefined, workspaceId)}
                          </td>
                        );
                      })}
                      <td style={{ width: 24, minWidth: 24 }} />

                    </tr>

                    {/* Breakdown rows (when a breakdown is selected) */}
                    {isExpanded && breakdown && bdRows.map((bd, j) => {
                      const mr = bd.meta_raw || {};
                      const synth = {
                        campaign_id: row.campaign_id,
                        campaign_name: Object.values(bd.breakdown_value || {}).join(' · ') || '—',
                        objective: row.objective,
                        spend: parseFloat(mr.spend || '0'),
                        impressions: parseInt(mr.impressions || '0'),
                        clicks: parseInt(mr.clicks || '0'),
                        revenue: parseFloat(mr.action_values?.find((a: any) => a.action_type === 'purchase')?.value || '0'),
                        meta_raw: mr,
                      };
                      return renderNested(synth, `bd-${rowId}-${j}`, 1);
                    })}

                    {/* Ad set + Ad drill-down (no breakdown) */}
                    {isExpanded && !breakdown && adsets.map((adset) => {
                      const adsetId = adset.campaign_id;
                      const ads = adsByAdset.get(adsetId) || [];
                      const isAdsetOpen = expandedAdsets.has(adsetId);
                      const chevron = ads.length > 0 ? (
                        <button
                          onClick={() => toggleAdsetExpand(adsetId)}
                          className="p-0.5 hover:bg-muted rounded"
                          title="Show ads"
                        >
                          <ChevronRight className={cn("h-3 w-3 transition-transform", isAdsetOpen && "rotate-90")} />
                        </button>
                      ) : <span className="w-4" />;
                      return (
                        <Fragment key={`as-${adsetId}`}>
                          {renderNested(adset, `as-${adsetId}`, 1, chevron)}
                          {isAdsetOpen && ads.map((ad) => renderNested(ad, `ad-${ad.campaign_id}`, 2))}
                        </Fragment>
                      );
                    })}
                  </Fragment>
                );
              })}
              {sorted.length === 0 && (
                <tr>
                  <td colSpan={columns.length + 3} className="px-4 py-8 text-center text-muted-foreground text-sm">
                    No campaign data available. Sync your Meta Ads to see performance.
                  </td>
                </tr>
              )}
            </tbody>
            {summaryRow && sorted.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-border bg-muted/30 font-medium text-xs">
                  <td className="sticky left-0 z-10 bg-muted px-3 py-2.5 border-r border-border" style={{ width: SELECT_COLUMN_WIDTH, minWidth: SELECT_COLUMN_WIDTH }}></td>
                  <td className="sticky z-10 bg-muted px-3 py-2.5 border-r border-border" style={{ left: SELECT_COLUMN_WIDTH, width: SCORE_COLUMN_WIDTH, minWidth: SCORE_COLUMN_WIDTH }}></td>
                  {stickyColumns.map((col, i) => {
                    const colWidth = col.width || 120;
                    const leftOffset = PINNED_BASE_WIDTH + stickyColumns.slice(0, i).reduce((sum, c) => sum + (c.width || 120), 0);
                    return (
                      <td key={col.key} className="sticky z-10 bg-muted px-3 py-2.5 border-r border-border" style={{ left: leftOffset, width: colWidth, minWidth: colWidth }}>
                        {col.key === 'campaign_name' ? `${sorted.length} campaigns` : ''}
                      </td>
                    );
                  })}
                  {scrollColumns.map(col => {
                    const w = getWidth(col);
                    return (
                    <td key={col.key} className="px-3 py-2.5 whitespace-nowrap border-r border-border last:border-r-0" style={{ width: w, minWidth: w }}>
                      {col.key === 'spend' ? formatCurrency(summaryRow.spend) :
                       col.key === 'impressions' ? formatNumber(summaryRow.impressions) :
                       col.key === 'clicks' ? formatNumber(summaryRow.clicks) :
                       col.key === 'roas' ? (summaryRow.spend > 0 ? (summaryRow.revenue / summaryRow.spend).toFixed(2) + 'x' : '—') :
                       col.key === 'ctr' ? (summaryRow.impressions > 0 ? ((summaryRow.clicks / summaryRow.impressions) * 100).toFixed(2) + '%' : '—') :
                       ''}
                    </td>
                    );
                  })}
                  <td style={{ width: 24, minWidth: 24 }} />

                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Column Customizer Sidebar */}
      <ColumnCustomizerSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        selectedKeys={columnKeys}
        onApply={applyColumns}
        allPresets={allPresets}
        activePresetName={activePresetName}
        onSelectPreset={applyPreset}
        onSavePreset={saveAsPreset}
        onDeletePreset={deletePreset}
        customMetrics={customMetrics}
        onCreateCustomMetric={addCustomMetric}
        onDeleteCustomMetric={deleteCustomMetric}
      />
      {sidebarOpen && <div className="fixed inset-0 z-40 bg-black/20" onClick={() => setSidebarOpen(false)} />}

      {/* Signal Detail Panel */}
      <SignalDetailPanel
        open={!!detailRow && !!detailSignal}
        onClose={() => { setDetailRow(null); setDetailSignal(null); }}
        row={detailRow}
        signal={detailSignal || { level: "none", label: "", reason: "", recommendation: "" }}
      />
    </div>
  );
}
