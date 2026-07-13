import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Gauge, AlertTriangle, CheckCircle, Zap, MousePointerClick, History, FileDown, FileText, Languages } from "lucide-react";
import { useLandingPageAnalyzer, type LandingAudit } from "@/hooks/useLandingPageAnalyzer";
import { cn } from "@/lib/utils";

const LP_LANG_KEY = "adliq_lp_lang";

function downloadCSV(audit: LandingAudit) {
  const r = audit.report;
  const rows: string[][] = [
    ["Section", "Field", "Value"],
    ["Meta", "URL", audit.url],
    ["Meta", "Analyzed", new Date(audit.created_at).toLocaleString()],
    ["Overall", "Score", String(r.overall_score)],
  ];
  const m = r.speed_metrics?.mobile;
  const d = r.speed_metrics?.desktop;
  if (m) {
    rows.push(["Speed (Mobile)", "Performance", String(m.performance_score)]);
    rows.push(["Speed (Mobile)", "LCP (ms)", String(m.lcp_ms ?? "")]);
    rows.push(["Speed (Mobile)", "FCP (ms)", String(m.fcp_ms ?? "")]);
    rows.push(["Speed (Mobile)", "CLS", String(m.cls ?? "")]);
    rows.push(["Speed (Mobile)", "TBT (ms)", String(m.tbt_ms ?? "")]);
  }
  if (d) {
    rows.push(["Speed (Desktop)", "Performance", String(d.performance_score)]);
    rows.push(["Speed (Desktop)", "LCP (ms)", String(d.lcp_ms ?? "")]);
    rows.push(["Speed (Desktop)", "FCP (ms)", String(d.fcp_ms ?? "")]);
    rows.push(["Speed (Desktop)", "CLS", String(d.cls ?? "")]);
    rows.push(["Speed (Desktop)", "TBT (ms)", String(d.tbt_ms ?? "")]);
  }
  rows.push(["Above the Fold", "Verdict", r.above_the_fold?.verdict ?? ""]);
  rows.push(["Above the Fold", "Value Prop Present", String(r.above_the_fold?.value_prop_present ?? "")]);
  rows.push(["Above the Fold", "Hero CTA Visible", String(r.above_the_fold?.hero_cta_visible ?? "")]);
  rows.push(["CTA", "Primary", r.cta?.primary_cta_text ?? ""]);
  rows.push(["CTA", "Placement Score", String(r.cta?.placement_score ?? "")]);
  rows.push(["CTA", "Count", String(r.cta?.count ?? "")]);
  (r.conversion_killers ?? []).forEach((k, i) => {
    rows.push([`Killer ${i + 1}`, "Severity", k.severity]);
    rows.push([`Killer ${i + 1}`, "Title", k.title]);
    rows.push([`Killer ${i + 1}`, "Why", k.why]);
    rows.push([`Killer ${i + 1}`, "Fix", k.fix]);
  });
  (r.quick_wins ?? []).forEach((w, i) => rows.push([`Quick Win ${i + 1}`, "", w]));
  const csv = rows
    .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `landing-audit-${new URL(audit.url).hostname}-${new Date(audit.created_at).toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function downloadPDF(audit: LandingAudit) {
  const r = audit.report;
  const w = window.open("", "_blank");
  if (!w) return;
  const killers = (r.conversion_killers ?? [])
    .map((k) => `<li><b>[${k.severity}] ${k.title}</b><br/><span style="color:#555">${k.why}</span><br/><i>Fix: ${k.fix}</i></li>`)
    .join("");
  const wins = (r.quick_wins ?? []).map((x) => `<li>${x}</li>`).join("");
  const m = r.speed_metrics?.mobile;
  const d = r.speed_metrics?.desktop;
  const speedRow = (label: string, s: typeof m) =>
    s
      ? `<tr><td>${label}</td><td>${s.performance_score}</td><td>${s.lcp_ms ?? "—"}</td><td>${s.fcp_ms ?? "—"}</td><td>${s.cls ?? "—"}</td><td>${s.tbt_ms ?? "—"}</td></tr>`
      : "";
  w.document.write(`<!doctype html><html><head><title>Landing Audit — ${audit.url}</title>
    <style>body{font-family:-apple-system,Segoe UI,Roboto,sans-serif;padding:32px;color:#111;max-width:800px;margin:auto}
    h1{margin:0 0 4px}h2{margin-top:24px;border-bottom:1px solid #eee;padding-bottom:4px}
    .score{display:inline-block;padding:8px 16px;border-radius:8px;background:#111;color:#fff;font-size:24px;font-weight:700}
    table{width:100%;border-collapse:collapse;margin-top:8px;font-size:13px}th,td{border:1px solid #ddd;padding:6px 8px;text-align:left}
    ul{padding-left:20px}li{margin:6px 0}
    </style></head><body>
    <h1>Landing Page Audit</h1>
    <p style="color:#666">${audit.url}<br/>${new Date(audit.created_at).toLocaleString()}</p>
    <p><span class="score">${r.overall_score}/100</span></p>
    <h2>Page Speed</h2>
    <table><thead><tr><th>Device</th><th>Perf</th><th>LCP (ms)</th><th>FCP (ms)</th><th>CLS</th><th>TBT (ms)</th></tr></thead>
    <tbody>${speedRow("Mobile", m)}${speedRow("Desktop", d)}</tbody></table>
    <h2>Above the Fold</h2><p>${r.above_the_fold?.verdict ?? ""}</p>
    <ul><li>Value proposition: ${r.above_the_fold?.value_prop_present ? "✓" : "✗"}</li>
    <li>Hero CTA visible: ${r.above_the_fold?.hero_cta_visible ? "✓" : "✗"}</li></ul>
    <h2>CTA</h2><p>Primary: <b>"${r.cta?.primary_cta_text ?? "—"}"</b> — Placement ${r.cta?.placement_score ?? "—"}/100, Count ${r.cta?.count ?? 0}</p>
    <h2>Conversion Killers</h2><ul>${killers || "<li>None</li>"}</ul>
    <h2>Quick Wins</h2><ul>${wins || "<li>None</li>"}</ul>
    <script>window.onload=()=>window.print()<\/script>
    </body></html>`);
  w.document.close();
}

function scoreColor(score: number) {
  if (score >= 80) return "hsl(152 60% 40%)";
  if (score >= 50) return "hsl(38 92% 50%)";
  return "hsl(0 72% 51%)";
}

function fmtMs(v: number | null) {
  if (v == null) return "—";
  return v > 1000 ? `${(v / 1000).toFixed(2)}s` : `${Math.round(v)}ms`;
}

// Google Core Web Vitals thresholds
const THRESHOLDS = {
  lcp: { good: 2500, ni: 4000, max: 6000, unit: "ms" as const },
  fcp: { good: 1800, ni: 3000, max: 5000, unit: "ms" as const },
  cls: { good: 0.1, ni: 0.25, max: 0.5, unit: "" as const },
  tbt: { good: 200, ni: 600, max: 1200, unit: "ms" as const },
};

type MetricKey = keyof typeof THRESHOLDS;

function rateMetric(key: MetricKey, v: number | null) {
  if (v == null) return { label: "—", color: "hsl(var(--muted-foreground))", pct: 0 };
  const t = THRESHOLDS[key];
  const pct = Math.min(100, (v / t.max) * 100);
  if (v <= t.good) return { label: "Good", color: "hsl(152 60% 45%)", pct };
  if (v <= t.ni) return { label: "Needs work", color: "hsl(38 92% 50%)", pct };
  return { label: "Poor", color: "hsl(0 72% 51%)", pct };
}

function ScoreRing({ score, size = 140 }: { score: number; size?: number }) {
  const stroke = 12;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, score));
  const dash = (pct / 100) * c;
  const color = scoreColor(score);
  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} stroke="hsl(var(--muted))" fill="none" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        strokeWidth={stroke}
        stroke={color}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={`${dash} ${c}`}
        style={{ transition: "stroke-dasharray 800ms ease-out" }}
      />
      <text
        x="50%"
        y="50%"
        textAnchor="middle"
        dominantBaseline="central"
        className="rotate-90 origin-center"
        style={{ transform: "rotate(90deg)", transformOrigin: "center", fontSize: size * 0.28, fontWeight: 700, fill: color }}
      >
        {score}
      </text>
    </svg>
  );
}

function MetricBar({
  label,
  metricKey,
  value,
  hint,
}: {
  label: string;
  metricKey: MetricKey;
  value: number | null;
  hint: string;
}) {
  const t = THRESHOLDS[metricKey];
  const rating = rateMetric(metricKey, value);
  const goodPct = (t.good / t.max) * 100;
  const niPct = (t.ni / t.max) * 100;
  const displayVal = value == null ? "—" : t.unit === "ms" ? fmtMs(value) : value.toFixed(3);
  return (
    <div
      className="rounded-lg p-3 border-2"
      style={{
        backgroundColor: `${rating.color}26`,
        borderColor: `${rating.color}80`,
        boxShadow: `inset 0 0 0 1px ${rating.color}33`,
      }}
    >
      <div className="flex items-baseline justify-between mb-1.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold tracking-wide" style={{ color: rating.color }}>{label}</span>
          <span
            className="text-[10px] px-1.5 py-0.5 rounded font-semibold uppercase tracking-wide"
            style={{ backgroundColor: rating.color, color: "white" }}
          >
            {rating.label}
          </span>
        </div>
        <span className="text-lg font-extrabold tabular-nums leading-none" style={{ color: rating.color }}>
          {displayVal}
        </span>
      </div>
      <div className="relative h-2.5 rounded-full bg-background/60 overflow-hidden border border-border/40">
        <div className="absolute inset-y-0 left-0 bg-[hsl(152_60%_45%)]/60" style={{ width: `${goodPct}%` }} />
        <div className="absolute inset-y-0 bg-[hsl(38_92%_50%)]/60" style={{ left: `${goodPct}%`, width: `${niPct - goodPct}%` }} />
        <div className="absolute inset-y-0 bg-[hsl(0_72%_51%)]/60" style={{ left: `${niPct}%`, right: 0 }} />
        {value != null && (
          <div
            className="absolute top-1/2 -translate-y-1/2 h-5 w-1.5 rounded-sm shadow-md ring-2 ring-background"
            style={{ left: `calc(${rating.pct}% - 3px)`, backgroundColor: rating.color }}
          />
        )}
      </div>
      <p className="text-[10px] text-muted-foreground mt-1.5">{hint}</p>
    </div>
  );
}



export function LandingPageTab() {
  const { analyze, analyzing, current, setCurrent, history } = useLandingPageAnalyzer();
  const [url, setUrl] = useState("");
  const [language, setLanguage] = useState<"en" | "bn">(
    () => (localStorage.getItem(LP_LANG_KEY) as "en" | "bn") || "en",
  );

  const handleAnalyze = () => {
    localStorage.setItem(LP_LANG_KEY, language);
    analyze(url, language);
  };

  const audit: LandingAudit | null = current ?? history[0] ?? null;

  return (
    <div className="space-y-5">
      {/* URL form */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              type="url"
              placeholder="https://your-landing-page.com"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={analyzing}
              onKeyDown={(e) => e.key === "Enter" && !analyzing && handleAnalyze()}
            />
            <Select value={language} onValueChange={(v) => setLanguage(v as "en" | "bn")}>
              <SelectTrigger className="w-full sm:w-40">
                <Languages className="h-4 w-4 mr-1.5" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="bn">বাংলা (Bangla)</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={handleAnalyze} disabled={analyzing || !url}>
              {analyzing ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Gauge className="mr-1.5 h-4 w-4" />}
              {analyzing ? "Analyzing…" : "Analyze"}
            </Button>
          </div>
          {analyzing && (
            <p className="text-xs text-muted-foreground mt-3">
              Fetching page → Running PageSpeed → AI analyzing... ~15–25s
            </p>
          )}
        </CardContent>
      </Card>


      {history.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <History className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">Recent:</span>
          {history.map((h) => (
            <button
              key={h.id}
              onClick={() => setCurrent(h)}
              className={cn(
                "text-xs px-2 py-1 rounded-md border truncate max-w-[240px]",
                audit?.id === h.id ? "bg-primary text-primary-foreground border-primary" : "bg-card hover:bg-accent",
              )}
              title={h.url}
            >
              {new URL(h.url).hostname}
            </button>
          ))}
        </div>
      )}

      {!audit && !analyzing && (
        <div className="text-center py-16 text-muted-foreground">
          <Gauge className="h-10 w-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm font-medium">Enter a landing page URL to analyze</p>
          <p className="text-xs mt-1">AI will check speed, above-the-fold, CTAs, and conversion killers</p>
        </div>
      )}

      {audit && <ReportView audit={audit} />}
    </div>
  );
}

function ReportView({ audit }: { audit: LandingAudit }) {
  const r = audit.report;
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  const mobileMetrics = r.speed_metrics?.mobile ?? {
    performance_score: audit.performance_score ?? 0,
    lcp_ms: audit.lcp_ms,
    fcp_ms: audit.fcp_ms,
    cls: audit.cls,
    tbt_ms: audit.tbt_ms,
  };
  const desktopMetrics = r.speed_metrics?.desktop ?? null;
  const active = device === "mobile" ? mobileMetrics : desktopMetrics;
  return (
    <div className="space-y-4">
      {/* Overall */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-5 flex items-center gap-5">
          <div
            className="h-20 w-20 rounded-full flex items-center justify-center text-2xl font-bold text-white flex-shrink-0"
            style={{ backgroundColor: scoreColor(r.overall_score) }}
          >
            {r.overall_score}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Overall Score</p>
            <p className="text-sm font-medium truncate">{audit.url}</p>
            <p className="text-xs text-muted-foreground mt-1">
              Analyzed {new Date(audit.created_at).toLocaleString()}
            </p>
          </div>
          <div className="flex flex-col gap-1.5 flex-shrink-0">
            <Button size="sm" variant="outline" onClick={() => downloadCSV(audit)}>
              <FileDown className="mr-1.5 h-3.5 w-3.5" /> CSV
            </Button>
            <Button size="sm" variant="outline" onClick={() => downloadPDF(audit)}>
              <FileText className="mr-1.5 h-3.5 w-3.5" /> PDF
            </Button>
          </div>
        </CardContent>
      </Card>


      {/* Premium PageSpeed visualization */}
      {(() => {
        const displayScore = active?.performance_score ?? r.speed?.score ?? 0;
        const hasReal =
          (active?.lcp_ms ?? null) != null ||
          (active?.fcp_ms ?? null) != null ||
          (active?.cls ?? null) != null ||
          (active?.tbt_ms ?? null) != null;
        const desktopAvailable = desktopMetrics != null;
        return (
          <Card className="border-0 shadow-sm overflow-hidden">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <Zap className="h-4 w-4" style={{ color: scoreColor(displayScore) }} />
                <h3 className="text-sm font-semibold">Page Speed — Core Web Vitals</h3>
                <div className="ml-auto flex items-center gap-1 p-0.5 bg-muted rounded-md">
                  <button
                    onClick={() => setDevice("mobile")}
                    className={cn(
                      "text-[11px] px-2.5 py-1 rounded font-medium transition-colors",
                      device === "mobile" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    Mobile
                  </button>
                  <button
                    onClick={() => desktopAvailable && setDevice("desktop")}
                    disabled={!desktopAvailable}
                    className={cn(
                      "text-[11px] px-2.5 py-1 rounded font-medium transition-colors",
                      device === "desktop" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground",
                      !desktopAvailable && "opacity-40 cursor-not-allowed",
                    )}
                    title={desktopAvailable ? "Desktop" : "Desktop metrics not available"}
                  >
                    Desktop
                  </button>
                </div>
                {!hasReal && (
                  <span className="text-[10px] px-2 py-0.5 rounded bg-muted text-muted-foreground">
                    AI estimate
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-6 items-center">
                <div className="flex flex-col items-center gap-2 md:pr-4 md:border-r border-border">
                  <ScoreRing score={displayScore} />
                  <p className="text-xs text-muted-foreground capitalize">{device} performance</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <MetricBar label="LCP" metricKey="lcp" value={active?.lcp_ms ?? null} hint="Largest Contentful Paint — good < 2.5s" />
                  <MetricBar label="FCP" metricKey="fcp" value={active?.fcp_ms ?? null} hint="First Contentful Paint — good < 1.8s" />
                  <MetricBar label="CLS" metricKey="cls" value={active?.cls ?? null} hint="Cumulative Layout Shift — good < 0.1" />
                  <MetricBar label="TBT" metricKey="tbt" value={active?.tbt_ms ?? null} hint="Total Blocking Time — good < 200ms" />
                </div>
              </div>
              {(r.speed?.biggest_bottleneck || (r.speed?.suggestions?.length ?? 0) > 0) && (
                <div className="mt-5 pt-4 border-t border-border">
                  {r.speed?.biggest_bottleneck && (
                    <p className="text-xs text-foreground/80 leading-relaxed mb-2">
                      <span className="font-semibold text-foreground">Bottleneck:</span> {r.speed.biggest_bottleneck}
                    </p>
                  )}
                  {r.speed?.suggestions?.length > 0 && (
                    <ul className="text-xs text-foreground/80 list-disc pl-4 space-y-0.5">
                      {r.speed.suggestions.slice(0, 4).map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        );
      })()}

      {/* 2-card grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">


        {/* Above the fold */}
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Gauge className="h-4 w-4 text-primary" />
              <h4 className="text-sm font-semibold">Above the Fold</h4>
            </div>
            <p className="text-xs text-foreground/80 mb-2">{r.above_the_fold?.verdict}</p>
            <div className="text-xs space-y-1">
              <div className="flex items-center gap-1.5">
                {r.above_the_fold?.value_prop_present ? (
                  <CheckCircle className="h-3 w-3 text-[hsl(152_60%_40%)]" />
                ) : (
                  <AlertTriangle className="h-3 w-3 text-[hsl(0_72%_51%)]" />
                )}
                Value proposition
              </div>
              <div className="flex items-center gap-1.5">
                {r.above_the_fold?.hero_cta_visible ? (
                  <CheckCircle className="h-3 w-3 text-[hsl(152_60%_40%)]" />
                ) : (
                  <AlertTriangle className="h-3 w-3 text-[hsl(0_72%_51%)]" />
                )}
                Hero CTA visible
              </div>
            </div>
          </CardContent>
        </Card>

        {/* CTA */}
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <MousePointerClick className="h-4 w-4 text-primary" />
              <h4 className="text-sm font-semibold">CTA</h4>
              <span className="ml-auto text-sm font-semibold">{r.cta?.placement_score ?? "—"}/100</span>
            </div>
            <p className="text-xs mb-1">
              <span className="text-muted-foreground">Primary:</span>{" "}
              <span className="font-medium">"{r.cta?.primary_cta_text || "—"}"</span>
            </p>
            <p className="text-xs text-muted-foreground">Count on page: {r.cta?.count ?? 0}</p>
          </CardContent>
        </Card>
      </div>

      {/* Conversion Killers */}
      {r.conversion_killers?.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[hsl(0_72%_51%)]" />
            Conversion Killers ({r.conversion_killers.length})
          </h3>
          <div className="space-y-2">
            {r.conversion_killers.map((k, i) => (
              <Card
                key={i}
                className={cn(
                  "border-0 shadow-sm border-l-[3px]",
                  k.severity === "critical"
                    ? "border-l-[hsl(0_72%_51%)] bg-[hsl(0_70%_96%)] dark:bg-[hsl(0_40%_12%)]"
                    : "border-l-[hsl(38_92%_50%)] bg-[hsl(38_90%_96%)] dark:bg-[hsl(38_40%_12%)]",
                )}
              >
                <CardContent className="p-3">
                  <p className="text-sm font-semibold text-foreground">{k.title}</p>
                  <p className="text-xs text-foreground/70 mt-0.5">{k.why}</p>
                  <p className="text-xs mt-1.5 text-foreground/90">
                    <span className="font-medium">Fix:</span> {k.fix}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Quick wins */}
      {r.quick_wins?.length > 0 && (
        <Card className="border-0 shadow-sm bg-[hsl(152_60%_96%)] dark:bg-[hsl(152_40%_10%)] border-l-[3px] border-l-[hsl(152_60%_40%)]">
          <CardContent className="p-4">
            <h3 className="text-sm font-semibold mb-2 flex items-center gap-2 text-foreground">
              <CheckCircle className="h-4 w-4 text-[hsl(152_60%_40%)] dark:text-[hsl(152_55%_55%)]" />
              Quick Wins
            </h3>
            <ul className="text-xs space-y-1.5 list-disc pl-4 text-foreground/90">
              {r.quick_wins.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
