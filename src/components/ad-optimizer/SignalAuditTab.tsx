import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Info, Database, Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { SignalAuditInput } from "@/hooks/useAdOptimizerStore";
import type { AutoSignals } from "@/hooks/useCROData";

interface Props {
  signals: SignalAuditInput;
  updateSignal: <K extends keyof SignalAuditInput>(key: K, value: SignalAuditInput[K]) => void;
  healthScore: number;
  autoSignals?: AutoSignals;
  hasData?: boolean;
}

type SignalStatus = "green" | "amber" | "red";

const STATUS_COLORS: Record<SignalStatus, string> = {
  green: "bg-[hsl(100,50%,40%)]",
  amber: "bg-[hsl(38,80%,48%)]",
  red: "bg-[hsl(0,60%,45%)]",
};

function computeAutoHealth(auto: AutoSignals, manual: SignalAuditInput): number {
  let score = 0;
  // Pixel: 20pts
  if (auto.pixelStatus === "green") score += 20;
  else if (auto.pixelStatus === "amber") score += 10;
  // EMQ (manual): 20pts
  score += Math.min(20, (manual.emqScore / 10) * 20);
  // Attribution (manual): 15pts
  if (manual.attributionWindow === "7d_click_1d_view") score += 15;
  else if (manual.attributionWindow === "7d_click") score += 10;
  else score += 5;
  // Learning phase: 15pts
  if (auto.learningPhase === "green") score += 15;
  else if (auto.learningPhase === "amber") score += 10;
  else score += 3;
  // CAPI: 15pts
  if (auto.capiConnected) score += 15;
  // LPVR: 15pts
  if (auto.lpvrStatus === "green") score += 15;
  else if (auto.lpvrStatus === "amber") score += 10;
  else if (auto.lpvr > 0) score += 5;
  return Math.round(score);
}

function getHealthLabel(score: number): { label: string; color: string } {
  if (score >= 80) return { label: "Excellent", color: "hsl(152 60% 40%)" };
  if (score >= 60) return { label: "Fair", color: "hsl(38 92% 50%)" };
  return { label: "Poor", color: "hsl(0 72% 51%)" };
}

export function SignalAuditTab({ signals, updateSignal, healthScore, autoSignals, hasData }: Props) {
  const useAuto = hasData && autoSignals;
  const effectiveScore = useAuto ? computeAutoHealth(autoSignals!, signals) : healthScore;
  const health = getHealthLabel(effectiveScore);
  const circumference = 2 * Math.PI * 26;
  const dashLen = (effectiveScore / 100) * circumference;

  // Build rows dynamically
  const rows: {
    key: string; label: string; tooltip: string;
    status: SignalStatus; display: string; fix: string;
    source: "auto" | "manual"; editor?: React.ReactNode;
  }[] = [];

  if (useAuto) {
    rows.push({
      key: "pixel", label: "Pixel Events",
      tooltip: "Auto-detected from conversion counts in your ad data",
      status: autoSignals!.pixelStatus, display: autoSignals!.pixelDisplay,
      fix: "Go to Events Manager → Pixel → Test Events. Verify Purchase and AddToCart events are firing correctly.",
      source: "auto",
    });
  } else {
    rows.push({
      key: "pixel", label: "Pixel Events",
      tooltip: "Facebook Pixel tracks actions on your website",
      status: signals.pixelEvents === "firing" ? "green" : signals.pixelEvents === "partial" ? "amber" : "red",
      display: signals.pixelEvents === "firing" ? "Firing — Purchase, AddToCart" : signals.pixelEvents === "partial" ? "Partial — some events missing" : "Not firing",
      fix: "Go to Events Manager → Pixel → Test Events.",
      source: "manual",
      editor: (
        <Select value={signals.pixelEvents} onValueChange={(v) => updateSignal("pixelEvents", v as any)}>
          <SelectTrigger className="h-8 w-40 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="firing">Firing</SelectItem>
            <SelectItem value="partial">Partial</SelectItem>
            <SelectItem value="not_firing">Not Firing</SelectItem>
          </SelectContent>
        </Select>
      ),
    });
  }

  // EMQ - always manual
  rows.push({
    key: "emq", label: "Event Match Quality",
    tooltip: "Score (1-10) measuring how well your event data matches Facebook users",
    status: signals.emqScore >= 7 ? "green" : signals.emqScore >= 4 ? "amber" : "red",
    display: `Score: ${signals.emqScore} / 10${signals.emqScore < 7 ? " — Needs email hash" : ""}`,
    fix: "Add email, phone, and external_id parameters to your pixel events. Use Advanced Matching.",
    source: "manual",
    editor: (
      <Input type="number" min={0} max={10} step={0.1} value={signals.emqScore}
        onChange={(e) => updateSignal("emqScore", parseFloat(e.target.value) || 0)}
        className="h-8 w-24 text-xs" />
    ),
  });

  // Attribution - always manual
  const attrMap: Record<string, string> = {
    "7d_click_1d_view": "7-day click, 1-day view",
    "7d_click": "7-day click", "1d_click": "1-day click", "1d_view": "1-day view",
  };
  rows.push({
    key: "attribution", label: "Attribution Window",
    tooltip: "Time window Facebook uses to attribute conversions",
    status: signals.attributionWindow === "7d_click_1d_view" ? "green" : "amber",
    display: attrMap[signals.attributionWindow],
    fix: "In Ads Manager → Columns → Customize → Compare Windows. Use '7-day click, 1-day view'.",
    source: "manual",
    editor: (
      <Select value={signals.attributionWindow} onValueChange={(v) => updateSignal("attributionWindow", v as any)}>
        <SelectTrigger className="h-8 w-48 text-xs"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="7d_click_1d_view">7-day click, 1-day view ✓</SelectItem>
          <SelectItem value="7d_click">7-day click</SelectItem>
          <SelectItem value="1d_click">1-day click</SelectItem>
          <SelectItem value="1d_view">1-day view</SelectItem>
        </SelectContent>
      </Select>
    ),
  });

  // Learning Phase - auto if available
  if (useAuto) {
    rows.push({
      key: "learning", label: "Learning Phase",
      tooltip: "Auto-detected from ad effective_status field",
      status: autoSignals!.learningPhase, display: autoSignals!.learningDisplay,
      fix: "Consolidate ad sets, raise budget, or switch to a higher-funnel event (e.g. AddToCart instead of Purchase).",
      source: "auto",
    });
  } else {
    const lpMap: Record<string, string> = { active: "Active — learning", limited: "Limited — need more conversions", completed: "Completed" };
    rows.push({
      key: "learning", label: "Learning Phase",
      tooltip: "Facebook's algorithm needs ~50 conversions/week to optimize",
      status: signals.learningPhase === "completed" ? "green" : signals.learningPhase === "active" ? "amber" : "red",
      display: lpMap[signals.learningPhase],
      fix: "Consolidate ad sets, raise budget, or switch to a higher-funnel event.",
      source: "manual",
      editor: (
        <Select value={signals.learningPhase} onValueChange={(v) => updateSignal("learningPhase", v as any)}>
          <SelectTrigger className="h-8 w-36 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="limited">Limited</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
          </SelectContent>
        </Select>
      ),
    });
  }

  // Audience Overlap - auto estimate if available
  if (useAuto) {
    const overlap = autoSignals!.audienceOverlapEstimate;
    rows.push({
      key: "overlap", label: "Audience Overlap",
      tooltip: `Estimated from frequency (${autoSignals!.frequency.toFixed(1)}) across ${autoSignals!.activeAdSets} ad sets`,
      status: overlap <= 15 ? "green" : overlap <= 30 ? "amber" : "red",
      display: `~${overlap}% estimated${overlap > 30 ? " — Ad sets competing!" : ""}`,
      fix: "Go to Audiences → Select 2+ audiences → Actions → Show Audience Overlap. Merge overlapping ad sets.",
      source: "auto",
    });
  } else {
    rows.push({
      key: "overlap", label: "Audience Overlap",
      tooltip: "% of audience shared between ad sets",
      status: signals.audienceOverlap <= 15 ? "green" : signals.audienceOverlap <= 30 ? "amber" : "red",
      display: `${signals.audienceOverlap}%${signals.audienceOverlap > 30 ? " — Ad sets competing!" : ""}`,
      fix: "Go to Audiences → Select 2+ audiences → Actions → Show Audience Overlap.",
      source: "manual",
      editor: (
        <div className="flex items-center gap-1">
          <Input type="number" min={0} max={100} value={signals.audienceOverlap}
            onChange={(e) => updateSignal("audienceOverlap", parseInt(e.target.value) || 0)}
            className="h-8 w-20 text-xs" />
          <span className="text-xs">%</span>
        </div>
      ),
    });
  }

  // CAPI - auto from ad_connections
  if (useAuto) {
    rows.push({
      key: "capi", label: "Conversions API",
      tooltip: "Auto-detected from connected ad accounts",
      status: autoSignals!.capiConnected ? "green" : "red",
      display: autoSignals!.capiConnected ? "Connected" : "Not connected",
      fix: "Set up Conversions API via Partner Integration (Shopify, WooCommerce) or direct API integration.",
      source: "auto",
    });
  } else {
    rows.push({
      key: "capi", label: "Conversions API",
      tooltip: "Server-side event tracking — critical for iOS 14+ tracking",
      status: signals.capiConnected ? "green" : "red",
      display: signals.capiConnected ? "Connected" : "Not connected",
      fix: "Set up Conversions API via Partner Integration.",
      source: "manual",
    });
  }

  // LPVR - auto
  if (useAuto) {
    rows.push({
      key: "lpvr", label: "Landing Page View Rate",
      tooltip: "Auto-calculated: (Landing Page Views / Link Clicks) × 100",
      status: autoSignals!.lpvrStatus, display: autoSignals!.lpvrDisplay,
      fix: "Optimize page load speed — use PageSpeed Insights. Target < 3s load time. Consider AMP or lightweight pages.",
      source: "auto",
    });
  }

  return (
    <div className="space-y-5">
      {/* Health Score */}
      <div className="flex items-center gap-4">
        <svg width="72" height="72" viewBox="0 0 64 64">
          <circle cx="32" cy="32" r="26" fill="none" stroke="hsl(220 16% 90%)" strokeWidth="5" />
          <circle
            cx="32" cy="32" r="26" fill="none"
            stroke={health.color} strokeWidth="5"
            strokeDasharray={`${dashLen} ${circumference}`}
            strokeLinecap="round"
            transform="rotate(-90 32 32)"
          />
          <text x="32" y="36" textAnchor="middle" fontSize="14" fontWeight="600" fill="currentColor">{effectiveScore}</text>
        </svg>
        <div>
          <p className="text-base font-semibold">Signal health: {health.label}</p>
          <p className="text-sm text-muted-foreground mt-0.5">
            {effectiveScore < 80 ? "Fix red signals to unlock better delivery" : "Your signal setup is strong!"}
          </p>
          {useAuto && (
            <Badge variant="outline" className="mt-1 text-[10px] gap-1">
              <Database className="h-2.5 w-2.5" /> Live data
            </Badge>
          )}
        </div>
      </div>

      {/* Audit Table */}
      <Card className="border shadow-sm">
        <CardContent className="p-0">
          <Accordion type="multiple">
            {rows.map((row) => (
              <AccordionItem key={row.key} value={row.key}>
                <div className="flex items-center gap-3 px-4 py-3">
                  <div className={`h-2 w-2 rounded-full flex-shrink-0 ${STATUS_COLORS[row.status]}`} />
                  <div className="flex items-center gap-1.5 w-40 flex-shrink-0">
                    <span className="text-sm font-medium">{row.label}</span>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="h-3 w-3 text-muted-foreground/40 cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-[220px] text-xs">{row.tooltip}</TooltipContent>
                    </Tooltip>
                  </div>
                  <span className="text-sm text-muted-foreground flex-1">{row.display}</span>
                  <div className="flex items-center gap-1.5">
                    {row.source === "auto" ? (
                      <Badge variant="outline" className="text-[9px] px-1.5 py-0 gap-0.5 text-muted-foreground">
                        <Database className="h-2.5 w-2.5" /> auto
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[9px] px-1.5 py-0 gap-0.5 text-muted-foreground">
                        <Pencil className="h-2.5 w-2.5" /> manual
                      </Badge>
                    )}
                    <AccordionTrigger className="p-0 text-xs text-primary hover:no-underline">
                      {row.status === "green" ? "OK" : "Fix →"}
                    </AccordionTrigger>
                  </div>
                </div>
                <AccordionContent className="px-4 pb-3 pt-0">
                  <div className="bg-muted/50 rounded-md p-3 text-xs text-muted-foreground">
                    <p className="font-medium text-foreground mb-1">How to fix:</p>
                    <p>{row.fix}</p>
                    {row.editor && (
                      <div className="mt-3 flex items-center gap-2">
                        {row.editor}
                      </div>
                    )}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>
    </div>
  );
}
