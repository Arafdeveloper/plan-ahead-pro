import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, Gauge, AlertTriangle, CheckCircle, Zap, MousePointerClick, History } from "lucide-react";
import { useLandingPageAnalyzer, type LandingAudit } from "@/hooks/useLandingPageAnalyzer";
import { cn } from "@/lib/utils";

function scoreColor(score: number) {
  if (score >= 80) return "hsl(152 60% 40%)";
  if (score >= 50) return "hsl(38 92% 50%)";
  return "hsl(0 72% 51%)";
}

function fmtMs(v: number | null) {
  if (v == null) return "—";
  return v > 1000 ? `${(v / 1000).toFixed(1)}s` : `${Math.round(v)}ms`;
}

export function LandingPageTab() {
  const { analyze, analyzing, current, setCurrent, history } = useLandingPageAnalyzer();
  const [url, setUrl] = useState("");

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
              onKeyDown={(e) => e.key === "Enter" && !analyzing && analyze(url)}
            />
            <Button onClick={() => analyze(url)} disabled={analyzing || !url}>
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
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Overall Score</p>
            <p className="text-sm font-medium truncate">{audit.url}</p>
            <p className="text-xs text-muted-foreground mt-1">
              Analyzed {new Date(audit.created_at).toLocaleString()}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* 3-card grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Speed */}
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            {(() => {
              const displayScore = audit.performance_score ?? r.speed?.score ?? null;
              const hasMetrics = audit.lcp_ms != null || audit.fcp_ms != null || audit.cls != null || audit.tbt_ms != null;
              return (
                <>
                  <div className="flex items-center gap-2 mb-2">
                    <Zap className="h-4 w-4" style={{ color: scoreColor(displayScore ?? 0) }} />
                    <h4 className="text-sm font-semibold">Page Speed</h4>
                    <span className="ml-auto text-sm font-semibold">{displayScore ?? "—"}/100</span>
                  </div>
                  {hasMetrics ? (
                    <div className="grid grid-cols-2 gap-2 text-xs mb-3">
                      <div><span className="text-muted-foreground">LCP:</span> {fmtMs(audit.lcp_ms)}</div>
                      <div><span className="text-muted-foreground">FCP:</span> {fmtMs(audit.fcp_ms)}</div>
                      <div><span className="text-muted-foreground">CLS:</span> {audit.cls?.toFixed(3) ?? "—"}</div>
                      <div><span className="text-muted-foreground">TBT:</span> {fmtMs(audit.tbt_ms)}</div>
                    </div>
                  ) : (
                    <div className="text-xs text-foreground/70 space-y-1 mb-3">
                      <div><span className="text-muted-foreground">LCP:</span> {r.speed?.lcp_verdict ?? "—"}</div>
                      <div><span className="text-muted-foreground">CLS:</span> {r.speed?.cls_verdict ?? "—"}</div>
                    </div>
                  )}
                  <p className="text-xs text-foreground/80 leading-relaxed">
                    <span className="font-medium text-foreground">Bottleneck:</span> {r.speed?.biggest_bottleneck ?? "—"}
                  </p>
                  {r.speed?.suggestions?.length > 0 && (
                    <ul className="text-xs text-foreground/80 mt-2 list-disc pl-4 space-y-0.5">
                      {r.speed.suggestions.slice(0, 3).map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                  )}
                </>
              );
            })()}
          </CardContent>
        </Card>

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
