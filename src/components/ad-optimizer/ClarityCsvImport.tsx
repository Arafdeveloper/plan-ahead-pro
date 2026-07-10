import { useCallback, useState } from "react";
import Papa from "papaparse";
import { Card, CardContent } from "@/components/ui/card";
import { Upload, FileText, X } from "lucide-react";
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

/**
 * Parse Clarity dashboard CSV export. Format is sectioned:
 *   "Metric","<Section>"[,"col1","col2"...]
 *   "","<Label>","<value>"[,"<value>"...]
 * Blank row ends section.
 */
function parseClarityDashboard(rows: string[][]): ClaritySummary {
  const sections = new Map<string, string[][]>();
  let current: string | null = null;

  for (const r of rows) {
    const first = norm(r[0]);
    if (first === "metric") {
      current = norm(r[1]);
      sections.set(current, []);
    } else if (current && r.some((c) => String(c ?? "").trim() !== "")) {
      sections.get(current)!.push(r);
    } else {
      current = null;
    }
  }

  const findRow = (section: string, labelSubstr: string): string[] | undefined => {
    const rows = sections.get(section);
    if (!rows) return;
    return rows.find((r) => norm(r[1]).includes(labelSubstr));
  };

  const totalSessions = num(findRow("sessions", "total sessions")?.[2]);
  const botSessions = num(findRow("sessions", "bot sessions")?.[2]);
  const totalUsers = num(findRow("users overview", "unique users")?.[2]);
  const scrollDepth = num(findRow("scroll depth", "average")?.[2]);
  const avgEngagementSec = num(findRow("active time spent", "active time")?.[2]);

  const insightVal = (label: string) => num(findRow("insights", label)?.[2]);
  const rageClicks = insightVal("rage");
  const deadClicks = insightVal("dead");
  const excessiveScroll = insightVal("excessive");
  const quickbacks = insightVal("quick back");

  const jsErrors = num(findRow("javascript errors", "total javascript")?.[2]);

  const listToBreakdown = (section: string): BreakdownRow[] =>
    (sections.get(section) ?? [])
      .map((r) => ({
        key: String(r[1] ?? "").trim(),
        sessions: num(r[2]),
        users: 0,
        botSessions: 0,
      }))
      .filter((r) => r.key && r.sessions > 0)
      .sort((a, b) => b.sessions - a.sessions);

  const listToUrls = (section: string): UrlRow[] =>
    (sections.get(section) ?? [])
      .map((r) => ({ url: String(r[1] ?? "").trim(), count: num(r[2]) }))
      .filter((r) => r.url && r.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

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
    byCountry: listToBreakdown("countries") .concat(listToBreakdown("country/region"))
      .concat(listToBreakdown("locations")),
    topPages: listToUrls("top pages"),
    topRageUrls: [],
    topDeadUrls: [],
  };
}


export function ClarityCsvImport() {
  const [summary, setSummary] = useState<ClaritySummary | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [rowCount, setRowCount] = useState(0);
  const [dragging, setDragging] = useState(false);

  const handleFile = useCallback((file: File) => {
    if (!file.name.match(/\.csv$/i)) { toast.error("Please upload a .csv file"); return; }
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        const rows = (res.data as Record<string, unknown>[]).filter((r) => Object.keys(r).length > 0);
        if (!rows.length) { toast.error("No rows found in CSV"); return; }
        try {
          const s = summarizeRows(rows);
          setSummary(s);
          setFileName(file.name);
          setRowCount(rows.length);
          toast.success(`Loaded ${rows.length} rows from ${file.name}`);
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

  return (
    <Card>
      <CardContent className="pt-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold">Import Clarity CSV</h3>
            <p className="text-sm text-muted-foreground">
              Export any dashboard from clarity.microsoft.com (Pages, Devices, Countries, etc.) and drop the CSV here to analyze it.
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
            <p className="mt-1 text-xs text-muted-foreground">Auto-detects columns: Sessions, Users, Scroll depth, Rage/Dead clicks, Device, OS, Country, URL…</p>
          </div>
        )}

        {summary && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm rounded-md border bg-muted/30 px-3 py-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium truncate">{fileName}</span>
              <span className="text-xs text-muted-foreground">· {rowCount} rows</span>
            </div>

            <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
              <Kpi label="Sessions" value={summary.totalSessions.toLocaleString()} />
              <Kpi label="Users" value={summary.totalUsers.toLocaleString()} />
              <Kpi label="Avg Time" value={`${Math.round(summary.avgEngagementSec)}s`} />
              <Kpi label="Scroll Depth" value={`${Math.round(summary.scrollDepth)}%`} />
              <Kpi label="Rage Clicks" value={summary.rageClicks.toLocaleString()} />
              <Kpi label="Dead Clicks" value={summary.deadClicks.toLocaleString()} />
              <Kpi label="Quickbacks" value={summary.quickbacks.toLocaleString()} />
              <Kpi label="JS Errors" value={summary.jsErrors.toLocaleString()} />
            </div>

            {summary.topPages.length > 0 && (
              <UrlList title="Top Pages" rows={summary.topPages} unit="sessions" />
            )}
            {summary.topRageUrls.length > 0 && (
              <UrlList title="Rage-Click Hotspots" rows={summary.topRageUrls} unit="rage clicks" />
            )}
            {summary.topDeadUrls.length > 0 && (
              <UrlList title="Dead-Click Hotspots" rows={summary.topDeadUrls} unit="dead clicks" />
            )}

            {summary.byDevice.length > 0 && <Breakdown label="Device" rows={summary.byDevice} />}
            {summary.byOS.length > 0 && <Breakdown label="OS" rows={summary.byOS} />}
            {summary.byCountry.length > 0 && <Breakdown label="Country" rows={summary.byCountry} />}

            <div className="pt-3 border-t">
              <ClarityDiagnose summary={summary} />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-card p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-semibold">{value}</p>
    </div>
  );
}

function UrlList({ title, rows, unit }: { title: string; rows: UrlRow[]; unit: string }) {
  return (
    <div className="rounded-lg border p-3 space-y-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</p>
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

function Breakdown({ label, rows }: { label: string; rows: BreakdownRow[] }) {
  const total = rows.reduce((s, r) => s + r.sessions, 0) || 1;
  return (
    <div className="rounded-lg border overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-muted/40 text-xs uppercase text-muted-foreground">
          <tr>
            <th className="text-left px-3 py-2">{label}</th>
            <th className="text-right px-3 py-2">Sessions</th>
            <th className="text-right px-3 py-2">Users</th>
            <th className="text-right px-3 py-2">Share</th>
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, 8).map((r) => (
            <tr key={r.key} className="border-t">
              <td className="px-3 py-2">{r.key}</td>
              <td className="text-right px-3 py-2">{r.sessions.toLocaleString()}</td>
              <td className="text-right px-3 py-2">{r.users.toLocaleString()}</td>
              <td className="text-right px-3 py-2 text-muted-foreground">{((r.sessions / total) * 100).toFixed(1)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
