import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Info } from "lucide-react";
import type { SignalAuditInput } from "@/hooks/useAdOptimizerStore";

interface Props {
  signals: SignalAuditInput;
  updateSignal: <K extends keyof SignalAuditInput>(key: K, value: SignalAuditInput[K]) => void;
  healthScore: number;
}

type SignalStatus = "green" | "amber" | "red";

interface SignalRow {
  key: keyof SignalAuditInput;
  label: string;
  tooltip: string;
  getStatus: (s: SignalAuditInput) => SignalStatus;
  getDisplay: (s: SignalAuditInput) => string;
  fix: string;
}

const SIGNAL_ROWS: SignalRow[] = [
  {
    key: "pixelEvents",
    label: "Pixel Events",
    tooltip: "Facebook Pixel tracks actions on your website like purchases and add-to-cart",
    getStatus: (s) => s.pixelEvents === "firing" ? "green" : s.pixelEvents === "partial" ? "amber" : "red",
    getDisplay: (s) => s.pixelEvents === "firing" ? "Firing — Purchase, AddToCart" : s.pixelEvents === "partial" ? "Partial — some events missing" : "Not firing",
    fix: "Go to Events Manager → Pixel → Test Events. Verify Purchase and AddToCart events are firing correctly.",
  },
  {
    key: "emqScore",
    label: "Event Match Quality",
    tooltip: "Score (1-10) measuring how well your event data matches Facebook users",
    getStatus: (s) => s.emqScore >= 7 ? "green" : s.emqScore >= 4 ? "amber" : "red",
    getDisplay: (s) => `Score: ${s.emqScore} / 10${s.emqScore < 7 ? " — Needs email hash" : ""}`,
    fix: "Add email, phone, and external_id parameters to your pixel events. Use Advanced Matching in Events Manager.",
  },
  {
    key: "attributionWindow",
    label: "Attribution Window",
    tooltip: "Time window Facebook uses to attribute conversions to your ads",
    getStatus: (s) => s.attributionWindow === "7d_click_1d_view" ? "green" : "amber",
    getDisplay: (s) => {
      const map = { "7d_click_1d_view": "7-day click, 1-day view", "7d_click": "7-day click", "1d_click": "1-day click", "1d_view": "1-day view" };
      return map[s.attributionWindow];
    },
    fix: "In Ads Manager → Columns → Customize → Compare Windows. Use '7-day click, 1-day view' for best results.",
  },
  {
    key: "audienceOverlap",
    label: "Audience Overlap",
    tooltip: "Percentage of audience shared between ad sets — high overlap means you compete with yourself",
    getStatus: (s) => s.audienceOverlap <= 15 ? "green" : s.audienceOverlap <= 30 ? "amber" : "red",
    getDisplay: (s) => `${s.audienceOverlap}%${s.audienceOverlap > 30 ? " — Ad sets competing!" : ""}`,
    fix: "Go to Audiences → Select 2+ audiences → Actions → Show Audience Overlap. Merge overlapping ad sets.",
  },
  {
    key: "learningPhase",
    label: "Learning Phase",
    tooltip: "Facebook's algorithm needs ~50 conversions/week to optimize. Limited = not enough data.",
    getStatus: (s) => s.learningPhase === "completed" ? "green" : s.learningPhase === "active" ? "amber" : "red",
    getDisplay: (s) => {
      const map = { active: "Active — learning", limited: "Limited — need more conversions", completed: "Completed" };
      return map[s.learningPhase];
    },
    fix: "Consolidate ad sets, raise budget, or switch to a higher-funnel event (e.g. AddToCart instead of Purchase).",
  },
  {
    key: "capiConnected",
    label: "Conversions API",
    tooltip: "Server-side event tracking that complements the pixel — critical for iOS 14+ tracking",
    getStatus: (s) => s.capiConnected ? "green" : "red",
    getDisplay: (s) => s.capiConnected ? "Connected" : "Not connected",
    fix: "Set up Conversions API via Partner Integration (Shopify, WooCommerce) or direct API integration.",
  },
];

const STATUS_COLORS: Record<SignalStatus, string> = {
  green: "bg-[hsl(100,50%,40%)]",
  amber: "bg-[hsl(38,80%,48%)]",
  red: "bg-[hsl(0,60%,45%)]",
};

function getHealthLabel(score: number): { label: string; color: string } {
  if (score >= 80) return { label: "Excellent", color: "hsl(152 60% 40%)" };
  if (score >= 60) return { label: "Fair", color: "hsl(38 92% 50%)" };
  return { label: "Poor", color: "hsl(0 72% 51%)" };
}

export function SignalAuditTab({ signals, updateSignal, healthScore }: Props) {
  const health = getHealthLabel(healthScore);
  const circumference = 2 * Math.PI * 26;
  const dashLen = (healthScore / 100) * circumference;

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
          <text x="32" y="36" textAnchor="middle" fontSize="14" fontWeight="600" fill="currentColor">{healthScore}</text>
        </svg>
        <div>
          <p className="text-base font-semibold">Signal health: {health.label}</p>
          <p className="text-sm text-muted-foreground mt-0.5">
            {healthScore < 80 ? "Fix CAPI and EMQ to unlock better delivery" : "Your signal setup is strong!"}
          </p>
        </div>
      </div>

      {/* Audit Table */}
      <Card className="border shadow-sm">
        <CardContent className="p-0">
          <Accordion type="multiple">
            {SIGNAL_ROWS.map((row, i) => {
              const status = row.getStatus(signals);
              return (
                <AccordionItem key={row.key} value={row.key} className={i === 0 ? "" : ""}>
                  <div className="flex items-center gap-3 px-4 py-3">
                    <div className={`h-2 w-2 rounded-full flex-shrink-0 ${STATUS_COLORS[status]}`} />
                    <div className="flex items-center gap-1.5 w-36 flex-shrink-0">
                      <span className="text-sm font-medium">{row.label}</span>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="h-3 w-3 text-muted-foreground/40 cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-[220px] text-xs">{row.tooltip}</TooltipContent>
                      </Tooltip>
                    </div>
                    <span className="text-sm text-muted-foreground flex-1">{row.getDisplay(signals)}</span>
                    <AccordionTrigger className="p-0 text-xs text-primary hover:no-underline">
                      {status === "green" ? "OK" : "Fix →"}
                    </AccordionTrigger>
                  </div>
                  <AccordionContent className="px-4 pb-3 pt-0">
                    <div className="bg-muted/50 rounded-md p-3 text-xs text-muted-foreground">
                      <p className="font-medium text-foreground mb-1">How to fix:</p>
                      <p>{row.fix}</p>

                      {/* Inline editors */}
                      <div className="mt-3 flex items-center gap-2">
                        {row.key === "pixelEvents" && (
                          <Select value={signals.pixelEvents} onValueChange={(v) => updateSignal("pixelEvents", v as any)}>
                            <SelectTrigger className="h-8 w-40 text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="firing">Firing</SelectItem>
                              <SelectItem value="partial">Partial</SelectItem>
                              <SelectItem value="not_firing">Not Firing</SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                        {row.key === "emqScore" && (
                          <Input type="number" min={0} max={10} step={0.1} value={signals.emqScore}
                            onChange={(e) => updateSignal("emqScore", parseFloat(e.target.value) || 0)}
                            className="h-8 w-24 text-xs" />
                        )}
                        {row.key === "attributionWindow" && (
                          <Select value={signals.attributionWindow} onValueChange={(v) => updateSignal("attributionWindow", v as any)}>
                            <SelectTrigger className="h-8 w-48 text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="7d_click_1d_view">7-day click, 1-day view ✓</SelectItem>
                              <SelectItem value="7d_click">7-day click</SelectItem>
                              <SelectItem value="1d_click">1-day click</SelectItem>
                              <SelectItem value="1d_view">1-day view</SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                        {row.key === "audienceOverlap" && (
                          <div className="flex items-center gap-1">
                            <Input type="number" min={0} max={100} value={signals.audienceOverlap}
                              onChange={(e) => updateSignal("audienceOverlap", parseInt(e.target.value) || 0)}
                              className="h-8 w-20 text-xs" />
                            <span className="text-xs">%</span>
                          </div>
                        )}
                        {row.key === "learningPhase" && (
                          <Select value={signals.learningPhase} onValueChange={(v) => updateSignal("learningPhase", v as any)}>
                            <SelectTrigger className="h-8 w-36 text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="active">Active</SelectItem>
                              <SelectItem value="limited">Limited</SelectItem>
                              <SelectItem value="completed">Completed</SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                        {row.key === "capiConnected" && (
                          <div className="flex items-center gap-2">
                            <Switch checked={signals.capiConnected} onCheckedChange={(v) => updateSignal("capiConnected", v)} />
                            <span className="text-xs">{signals.capiConnected ? "Connected" : "Not connected"}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        </CardContent>
      </Card>
    </div>
  );
}
