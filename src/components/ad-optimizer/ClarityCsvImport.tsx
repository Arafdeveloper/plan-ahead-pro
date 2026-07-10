import { useCallback, useState } from "react";
import Papa from "papaparse";
import { Card, CardContent } from "@/components/ui/card";
import { Upload, FileText, X, TrendingUp, Users, Clock, MousePointer, AlertOctagon, Gauge, Bot, Globe, Chrome, Monitor, Link as LinkIcon } from "lucide-react";
import { toast } from "sonner";
import { ClarityDiagnose } from "./ClarityDiagnose";
import type { ClaritySummary, BreakdownRow, UrlRow } from "@/hooks/useClarityMetrics";

const norm = (s: string) => String(s ?? "").toLowerCase().trim();

function num(v: unknown): number {
  if (v == null) return 0;
  const s = String(v).replace(/[%,\s]/g, "").replace(/null.*/i, "");
  const n = parseFloat(s);
  return isFinite(n) ? n : 0;
}

function parseClarityDashboard(rows: string[][]): ClaritySummary {
  const sections = new Map<string, string[][]>();
  let current: string | null = null;
  let projectName = "";
  let dateRange = "";

  for (const r of rows) {
    const first = norm(r[0]);
    if (first === "project name") { projectName = String(r[1] ?? "").trim(); continue; }
    if (first === "date range") { dateRange = String(r[1] ?? "").trim(); continue; }
    if (first === "metric") {
      current = norm(r[1]);
      sections.set(current, []);
    } else if (current && r.some((c) => String(c ?? "").trim() !== "")) {
      sections.get(current)!.push(r);
    } else {
      current = null;
    }
  }

  const findRow = (section: string, labelSubstr: string) =>
    (sections.get(section) ?? []).find((r) => norm(r[1]).includes(labelSubstr));

  const totalSessions = num(findRow("sessions", "total sessions")?.[2]);
  const botSessions = num(findRow("sessions", "bot sessions")?.[2]);
  const totalUsers = num(findRow("users overview", "unique users")?.[2]);
  const newUserSessions = num(findRow("users overview", "new users")?.[2]);
  const returningUserSessions = num(findRow("users overview", "returning users")?.[2]);
  const scrollDepth = num(findRow("scroll depth", "average")?.[2]);
  const avgEngagementSec = num(findRow("active time spent", "active time")?.[2]);
  const pagesPerSession = num(findRow("pages per session", "average")?.[2]);

  const insightVal = (label: string) => num(findRow("insights", label)?.[2]);
  const rageClicks = insightVal("rage");
  const deadClicks = insightVal("dead");
  const excessiveScroll = insightVal("excessive");
  const quickbacks = insightVal("quick back");

  const jsErrors = num(findRow("javascript errors", "total javascript")?.[2]);

  const perf = sections.get("performance overview") ?? [];
  const perfVal = (label: string) => String(perf.find((r) => norm(r[1]).includes(label))?.[2] ?? "").trim();
  const performance = {
    score: num(perfVal("score")),
    lcp: perfVal("lcp"),
    inp: perfVal("inp"),
    cls: perfVal("cls"),
  };

  const listToBreakdown = (section: string): BreakdownRow[] =>
    (sections.get(section) ?? [])
      .map((r) => ({ key: String(r[1] ?? "").trim(), sessions: num(r[2]), users: 0, botSessions: 0 }))
      .filter((r) => r.key && r.sessions > 0)
      .sort((a, b) => b.sessions - a.sessions);

  const listToUrls = (section: string): UrlRow[] =>
    (sections.get(section) ?? [])
      .map((r) => ({ url: String(r[1] ?? "").trim(), count: num(r[2]) }))
      .filter((r) => r.url && r.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

  // Bot traffic uses first column as the label (no "" prefix)
  const botBreakdown: BreakdownRow[] = (sections.get("bot traffic") ?? [])
    .filter((r) => !norm(r[0]).includes("typename"))
    .map((r) => ({
      key: String(r[0] ?? "").replace(/BotSessions?$/i, "").replace(/([A-Z])/g, " $1").trim(),
      sessions: num(r[1]),
      users: 0,
      botSessions: 0,
    }))
    .filter((r) => r.key && r.sessions > 0);

  return {
    totalSessions,
    totalUsers,
    botSessions,
    engagedSessions: 0,
    scrollDepth,
    avgEngagementSec,
    rageClicks,
    deadClicks,
    quickbacks,
    excessiveScroll,
    jsErrors,
    byDevice: listToBreakdown("devices"),
    byOS: listToBreakdown("operating systems"),
    byCountry: listToBreakdown("countries")
      .concat(listToBreakdown("country/region"))
      .concat(listToBreakdown("locations")),
    byBrowser: listToBreakdown("browsers"),
    byReferrer: listToBreakdown("referrer").concat(listToBreakdown("referrers")),
    topPages: listToUrls("top pages"),
    topRageUrls: [],
    topDeadUrls: [],
    pagesPerSession,
    newUserSessions,
    returningUserSessions,
    performance,
    botBreakdown,
    dateRange,
    projectName,
  };
}

export function ClarityCsvImport() {
  const [summary, setSummary] = useState<ClaritySummary | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [rowCount, setRowCount] = useState(0);
  const [dragging, setDragging] = useState(false);

  const handleFile = useCallback((file: File) => {
    if (!file.name.match(/\.csv$/i)) { toast.error("Please upload a .csv file"); return; }
    Papa.parse<string[]>(file, {
      header: false,
      skipEmptyLines: false,
      complete: (res) => {
        const rows = res.data as string[][];
        if (!rows.length) { toast.error("No rows found in CSV"); return; }
        try {
          const s = parseClarityDashboard(rows);
          setSummary(s);
          setFileName(file.name);
          setRowCount(rows.length);
          toast.success(`Parsed ${file.name}`);
        } catch (e) {
          toast.error("Failed to parse CSV: " + (e as Error).message);
        }
      },
      error: (err) => toast.error("Parse error: " + err.message),
    });
  }, []);

  const openPicker = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".csv";
    input.onchange = (e) => {
      const f = (e.target as HTMLInputElement).files?.[0];
      if (f) handleFile(f);
    };
    input.click();
  };

  const clear = () => { setSummary(null); setFileName(null); setRowCount(0); };

  const rageRate = summary && summary.totalSessions > 0 ? (summary.rageClicks / summary.totalSessions) * 100 : 0;
  const deadRate = summary && summary.totalSessions > 0 ? (summary.deadClicks / summary.totalSessions) * 100 : 0;
  const botRate = summary && summary.totalSessions > 0 ? (summary.botSessions / summary.totalSessions) * 100 : 0;
  const newUserPct = summary && summary.totalSessions > 0 ? (summary.newUserSessions / summary.totalSessions) * 100 : 0;

  return (
    <Card>
      <CardContent className="pt-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold">Import Clarity CSV</h3>
            <p className="text-sm text-muted-foreground">
              Export any dashboard from clarity.microsoft.com and drop the CSV here for a full analysis.
            </p>
          </div>
          {fileName && (
            <button onClick={clear} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
              <X className="h-3 w-3" /> Clear
            </button>
          )}
        </div>

        {!summary && (
          <div
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
            onClick={openPicker}
            className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-10 cursor-pointer transition-colors ${
              dragging ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"
            }`}
          >
            <Upload className="h-10 w-10 text-muted-foreground" />
            <p className="mt-3 text-sm font-medium">Drop Clarity CSV here or click to browse</p>
            <p className="mt-1 text-xs text-muted-foreground">Sessions, Users, Scroll, Rage/Dead clicks, Browser, Referrer, Performance, Bot traffic…</p>
          </div>
        )}

        {summary && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-sm rounded-md border bg-muted/30 px-3 py-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium truncate">{summary.projectName || fileName}</span>
              {summary.dateRange && <span className="text-xs text-muted-foreground">· {summary.dateRange}</span>}
              <span className="text-xs text-muted-foreground ml-auto">{rowCount} rows</span>
            </div>

            {/* Hero KPIs */}
            <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
              <Kpi icon={<TrendingUp className="h-4 w-4" />} label="Sessions" value={summary.totalSessions.toLocaleString()} sub={`${summary.pagesPerSession.toFixed(1)} pages/session`} />
              <Kpi icon={<Users className="h-4 w-4" />} label="Unique Users" value={summary.totalUsers.toLocaleString()} sub={`${newUserPct.toFixed(0)}% new`} />
              <Kpi icon={<Clock className="h-4 w-4" />} label="Active Time" value={`${Math.round(summary.avgEngagementSec)}s`} sub="avg per session" />
              <Kpi
                icon={<Gauge className="h-4 w-4" />}
                label="Scroll Depth"
                value={`${Math.round(summary.scrollDepth)}%`}
                sub={summary.scrollDepth >= 60 ? "healthy" : summary.scrollDepth >= 40 ? "average" : "low"}
                tone={summary.scrollDepth >= 60 ? "good" : summary.scrollDepth >= 40 ? "warn" : "bad"}
              />
            </div>

            {/* Friction KPIs */}
            <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
              <Kpi icon={<MousePointer className="h-4 w-4" />} label="Rage Clicks" value={summary.rageClicks.toLocaleString()} sub={`${rageRate.toFixed(1)}% of sessions`} tone={rageRate > 5 ? "bad" : rageRate > 2 ? "warn" : "good"} />
              <Kpi icon={<MousePointer className="h-4 w-4" />} label="Dead Clicks" value={summary.deadClicks.toLocaleString()} sub={`${deadRate.toFixed(1)}% of sessions`} tone={deadRate > 10 ? "bad" : deadRate > 5 ? "warn" : "good"} />
              <Kpi icon={<AlertOctagon className="h-4 w-4" />} label="Quickbacks" value={summary.quickbacks.toLocaleString()} sub={`Excessive scroll: ${summary.excessiveScroll}`} />
              <Kpi icon={<AlertOctagon className="h-4 w-4" />} label="JS Errors" value={summary.jsErrors.toLocaleString()} sub={summary.jsErrors > 0 ? "needs review" : "clean"} tone={summary.jsErrors > 0 ? "bad" : "good"} />
            </div>

            {/* Users split + Bot */}
            <div className="grid gap-3 md:grid-cols-2">
              <SplitBar
                title="New vs Returning Sessions"
                left={{ label: "New", value: summary.newUserSessions, color: "hsl(var(--primary))" }}
                right={{ label: "Returning", value: summary.returningUserSessions, color: "hsl(var(--muted-foreground))" }}
              />
              <SplitBar
                title="Human vs Bot Traffic"
                left={{ label: "Human", value: Math.max(summary.totalSessions - summary.botSessions, 0), color: "hsl(var(--primary))" }}
                right={{ label: `Bots (${botRate.toFixed(1)}%)`, value: summary.botSessions, color: "hsl(0 72% 51%)" }}
              />
            </div>

            {/* Scroll depth bar */}
            <div className="rounded-lg border p-3 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">Avg Scroll Depth</span>
                <span className="text-muted-foreground">{Math.round(summary.scrollDepth)}% of page</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.min(summary.scrollDepth, 100)}%`,
                    backgroundColor: summary.scrollDepth >= 60 ? "hsl(152 60% 40%)" : summary.scrollDepth >= 40 ? "hsl(38 92% 50%)" : "hsl(0 72% 51%)",
                  }}
                />
              </div>
              {summary.scrollDepth < 50 && (
                <p className="text-xs text-destructive">⚠ Visitors may never reach your CTA below the fold.</p>
              )}
            </div>

            {/* Performance */}
            {(summary.performance.lcp || summary.performance.inp || summary.performance.cls) && (
              <div className="rounded-lg border p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2 flex items-center gap-1.5">
                  <Gauge className="h-3 w-3" /> Core Web Vitals
                </p>
                <div className="grid grid-cols-4 gap-3 text-sm">
                  <PerfCell label="Score" value={summary.performance.score ? `${summary.performance.score}` : "—"} />
                  <PerfCell label="LCP" value={summary.performance.lcp || "—"} />
                  <PerfCell label="INP" value={summary.performance.inp || "—"} />
                  <PerfCell label="CLS" value={summary.performance.cls || "—"} />
                </div>
              </div>
            )}

            {/* Top pages */}
            {summary.topPages.length > 0 && (
              <UrlList title="Top Pages" icon={<LinkIcon className="h-3 w-3" />} rows={summary.topPages} unit="sessions" />
            )}

            {/* Breakdowns grid */}
            <div className="grid gap-3 md:grid-cols-2">
              {summary.byBrowser.length > 0 && <Breakdown icon={<Chrome className="h-3 w-3" />} label="Browser" rows={summary.byBrowser} />}
              {summary.byDevice.length > 0 && <Breakdown icon={<Monitor className="h-3 w-3" />} label="Device" rows={summary.byDevice} />}
              {summary.byOS.length > 0 && <Breakdown icon={<Monitor className="h-3 w-3" />} label="OS" rows={summary.byOS} />}
              {summary.byCountry.length > 0 && <Breakdown icon={<Globe className="h-3 w-3" />} label="Country" rows={summary.byCountry} />}
              {summary.byReferrer.length > 0 && <Breakdown icon={<LinkIcon className="h-3 w-3" />} label="Referrer" rows={summary.byReferrer} />}
              {summary.botBreakdown.length > 0 && <Breakdown icon={<Bot className="h-3 w-3" />} label="Bot Type" rows={summary.botBreakdown} />}
            </div>

            <div className="pt-3 border-t">
              <ClarityDiagnose summary={summary} />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Kpi({ icon, label, value, sub, tone }: { icon?: React.ReactNode; label: string; value: string; sub?: string; tone?: "good" | "warn" | "bad" }) {
  const toneCls = tone === "good" ? "text-[hsl(152,60%,40%)]" : tone === "warn" ? "text-[hsl(38,92%,50%)]" : tone === "bad" ? "text-destructive" : "text-muted-foreground";
  return (
    <div className="rounded-lg border bg-card p-3">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {icon}<span>{label}</span>
      </div>
      <p className="mt-1 text-xl font-semibold">{value}</p>
      {sub && <p className={`text-[11px] mt-0.5 ${toneCls}`}>{sub}</p>}
    </div>
  );
}

function PerfCell({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="text-sm font-semibold">{value}</p>
    </div>
  );
}

function SplitBar({ title, left, right }: { title: string; left: { label: string; value: number; color: string }; right: { label: string; value: number; color: string } }) {
  const total = left.value + right.value || 1;
  const leftPct = (left.value / total) * 100;
  return (
    <div className="rounded-lg border p-3 space-y-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</p>
      <div className="flex h-2 rounded-full overflow-hidden bg-muted">
        <div style={{ width: `${leftPct}%`, backgroundColor: left.color }} />
        <div style={{ width: `${100 - leftPct}%`, backgroundColor: right.color }} />
      </div>
      <div className="flex justify-between text-xs">
        <span><span className="inline-block h-2 w-2 rounded-full mr-1 align-middle" style={{ backgroundColor: left.color }} />{left.label}: <b>{left.value.toLocaleString()}</b></span>
        <span><span className="inline-block h-2 w-2 rounded-full mr-1 align-middle" style={{ backgroundColor: right.color }} />{right.label}: <b>{right.value.toLocaleString()}</b></span>
      </div>
    </div>
  );
}

function UrlList({ title, icon, rows, unit }: { title: string; icon?: React.ReactNode; rows: UrlRow[]; unit: string }) {
  return (
    <div className="rounded-lg border p-3 space-y-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">{icon}{title}</p>
      <ul className="space-y-1.5">
        {rows.map((r) => (
          <li key={r.url} className="flex items-center justify-between gap-2 text-sm">
            <span className="truncate" title={r.url}>{r.url}</span>
            <span className="text-xs font-medium whitespace-nowrap text-muted-foreground">
              {r.count.toLocaleString()} {unit}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Breakdown({ label, icon, rows }: { label: string; icon?: React.ReactNode; rows: BreakdownRow[] }) {
  const total = rows.reduce((s, r) => s + r.sessions, 0) || 1;
  return (
    <div className="rounded-lg border overflow-hidden">
      <div className="px-3 py-2 bg-muted/40 text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
        {icon}{label}
      </div>
      <table className="w-full text-sm">
        <tbody>
          {rows.slice(0, 8).map((r) => {
            const pct = (r.sessions / total) * 100;
            return (
              <tr key={r.key} className="border-t">
                <td className="px-3 py-2 w-1/3 truncate" title={r.key}>{r.key}</td>
                <td className="px-3 py-2">
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </td>
                <td className="px-3 py-2 text-right text-xs text-muted-foreground whitespace-nowrap w-20">
                  {r.sessions.toLocaleString()} · {pct.toFixed(0)}%
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
