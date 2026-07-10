import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  ExternalLink, Loader2, Save, Eye, RefreshCw, MousePointerClick,
  Clock, TrendingDown, Users, Activity, AlertTriangle, Bug,
} from "lucide-react";
import { useClarityProjectId } from "@/hooks/useClarityProjectId";
import { useClarityMetrics, summarize, type BreakdownRow, type UrlRow } from "@/hooks/useClarityMetrics";
import { ClarityDiagnose } from "./ClarityDiagnose";
import { ClarityCsvImport } from "./ClarityCsvImport";
import { toast } from "sonner";

export function ClarityTab() {
  const { projectId, apiToken, loading, saving, save, saveToken } = useClarityProjectId();
  const [pidValue, setPidValue] = useState("");
  const [tokValue, setTokValue] = useState("");
  const [days, setDays] = useState(1);
  const { data, loading: metricsLoading, error, fetchMetrics } = useClarityMetrics();

  useEffect(() => { setPidValue(projectId ?? ""); }, [projectId]);
  useEffect(() => { setTokValue(apiToken ?? ""); }, [apiToken]);
  useEffect(() => { if (apiToken) fetchMetrics(days); /* eslint-disable-next-line */ }, [apiToken]);

  const handleSavePid = async () => {
    const { error } = await save(pidValue);
    if (error) toast.error("Failed: " + error.message);
    else toast.success(pidValue.trim() ? "Project ID saved" : "Disconnected");
  };
  const handleSaveToken = async () => {
    const { error } = await saveToken(tokValue);
    if (error) toast.error("Failed: " + error.message);
    else toast.success(tokValue.trim() ? "API token saved" : "Token cleared");
  };
  const handleRefresh = () => {
    if (!apiToken) { toast.error("Save your API token first"); return; }
    fetchMetrics(days);
  };

  const summary = summarize(data);
  const dashboardBase = projectId ? `https://clarity.microsoft.com/projects/view/${projectId}` : null;

  const rageRate = summary && summary.totalSessions > 0
    ? (summary.rageClicks / summary.totalSessions) * 100 : 0;
  const deadRate = summary && summary.totalSessions > 0
    ? (summary.deadClicks / summary.totalSessions) * 100 : 0;

  return (
    <div className="space-y-4 max-w-5xl">
      <Card>
        <CardContent className="pt-6 space-y-4">
          <div>
            <h3 className="font-semibold">Microsoft Clarity</h3>
            <p className="text-sm text-muted-foreground">
              Connect a Clarity project + API token to view sessions, engagement time, and click quality inside the CRO tab.
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="clarity-id">Project ID</Label>
              <div className="flex gap-2">
                <Input id="clarity-id" placeholder="e.g. abc123xyz" value={pidValue}
                  onChange={(e) => setPidValue(e.target.value)} disabled={loading || saving} />
                <Button onClick={handleSavePid} disabled={loading || saving} size="sm">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">clarity.microsoft.com → Settings → Setup</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="clarity-token">API Token</Label>
              <div className="flex gap-2">
                <Input id="clarity-token" type="password" placeholder="Bearer token" value={tokValue}
                  onChange={(e) => setTokValue(e.target.value)} disabled={loading || saving} />
                <Button onClick={handleSaveToken} disabled={loading || saving} size="sm">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Settings → Data Export → Generate new API token</p>
            </div>
          </div>

          {dashboardBase && (
            <div className="flex flex-wrap gap-2 pt-2 border-t">
              <Button asChild variant="outline" size="sm">
                <a href={`${dashboardBase}/dashboard`} target="_blank" rel="noreferrer">
                  <Eye className="h-3.5 w-3.5 mr-1.5" /> Dashboard <ExternalLink className="h-3 w-3 ml-1.5" />
                </a>
              </Button>
              <Button asChild variant="outline" size="sm">
                <a href={`${dashboardBase}/heatmaps`} target="_blank" rel="noreferrer">
                  Heatmaps <ExternalLink className="h-3 w-3 ml-1.5" />
                </a>
              </Button>
              <Button asChild variant="outline" size="sm">
                <a href={`${dashboardBase}/impressions`} target="_blank" rel="noreferrer">
                  Recordings <ExternalLink className="h-3 w-3 ml-1.5" />
                </a>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <ClarityCsvImport />

      {apiToken && (
        <Card>
          <CardContent className="pt-6 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="font-semibold">Live Metrics</h3>
              <div className="flex items-center gap-2">
                <select value={days} onChange={(e) => setDays(Number(e.target.value))}
                  className="text-xs rounded-md border bg-background px-2 py-1">
                  <option value={1}>Last 1 day</option>
                  <option value={2}>Last 2 days</option>
                  <option value={3}>Last 3 days</option>
                </select>
                <Button onClick={handleRefresh} disabled={metricsLoading} size="sm" variant="outline">
                  {metricsLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                  <span className="ml-1.5">Refresh</span>
                </Button>
              </div>
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            {summary && (
              <>
                <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
                  <Metric icon={<Users className="h-4 w-4" />} label="Sessions" value={summary.totalSessions.toLocaleString()} />
                  <Metric icon={<Users className="h-4 w-4" />} label="Users" value={summary.totalUsers.toLocaleString()} />
                  <Metric icon={<Clock className="h-4 w-4" />} label="Avg Time" value={`${Math.round(summary.avgEngagementSec)}s`} />
                  <Metric icon={<Activity className="h-4 w-4" />} label="Scroll Depth" value={`${Math.round(summary.scrollDepth)}%`}
                    tone={summary.scrollDepth >= 60 ? "good" : summary.scrollDepth < 40 ? "bad" : "warn"} />
                  <Metric icon={<MousePointerClick className="h-4 w-4" />} label="Rage Clicks"
                    value={summary.rageClicks.toLocaleString()}
                    tone={rageRate > 5 ? "bad" : rageRate > 2 ? "warn" : "good"} />
                  <Metric icon={<MousePointerClick className="h-4 w-4" />} label="Dead Clicks"
                    value={summary.deadClicks.toLocaleString()}
                    tone={deadRate > 10 ? "bad" : deadRate > 5 ? "warn" : "good"} />
                  <Metric icon={<TrendingDown className="h-4 w-4" />} label="Quickbacks" value={summary.quickbacks.toLocaleString()} />
                  <Metric icon={<Activity className="h-4 w-4" />} label="Engaged" value={summary.engagedSessions.toLocaleString()} />
                  <Metric icon={<Bug className="h-4 w-4" />} label="JS Errors" value={summary.jsErrors.toLocaleString()}
                    tone={summary.jsErrors > 50 ? "bad" : summary.jsErrors > 10 ? "warn" : "good"} />
                  <Metric icon={<Users className="h-4 w-4" />} label="Bot Sessions" value={summary.botSessions.toLocaleString()} />
                </div>

                {/* Scroll depth visual */}
                <div className="rounded-lg border p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Average scroll depth</span>
                    <span className="font-medium">{Math.round(summary.scrollDepth)}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-primary transition-all"
                      style={{ width: `${Math.min(100, Math.max(0, summary.scrollDepth))}%` }} />
                  </div>
                  {summary.scrollDepth > 0 && summary.scrollDepth < 50 && (
                    <p className="text-xs text-warning flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3" />
                      {Math.round(100 - summary.scrollDepth)}% of visitors may never reach content below the fold.
                    </p>
                  )}
                </div>

                {/* Breakdowns */}
                <Tabs defaultValue="device">
                  <TabsList>
                    <TabsTrigger value="device">Device</TabsTrigger>
                    <TabsTrigger value="os">OS</TabsTrigger>
                    <TabsTrigger value="country">Country</TabsTrigger>
                  </TabsList>
                  <TabsContent value="device"><BreakdownTable rows={summary.byDevice} label="Device" /></TabsContent>
                  <TabsContent value="os"><BreakdownTable rows={summary.byOS} label="OS" /></TabsContent>
                  <TabsContent value="country"><BreakdownTable rows={summary.byCountry} label="Country" /></TabsContent>
                </Tabs>

                {/* Top URLs */}
                {(summary.topRageUrls.length > 0 || summary.topDeadUrls.length > 0 || summary.topPages.length > 0) && (
                  <div className="grid gap-3 md:grid-cols-2">
                    {summary.topPages.length > 0 && <UrlList title="Top Pages" rows={summary.topPages} unit="sessions" />}
                    {summary.topRageUrls.length > 0 && <UrlList title="Rage-Click Hotspots" rows={summary.topRageUrls} unit="rage clicks" tone="bad" />}
                    {summary.topDeadUrls.length > 0 && <UrlList title="Dead-Click Hotspots" rows={summary.topDeadUrls} unit="dead clicks" tone="warn" />}
                  </div>
                )}

                {/* AI diagnose */}
                <div className="pt-3 border-t">
                  <ClarityDiagnose summary={summary} />
                </div>
              </>
            )}

            {!summary && !metricsLoading && !error && (
              <p className="text-sm text-muted-foreground">Click Refresh to load metrics.</p>
            )}

            <p className="text-xs text-muted-foreground pt-2 border-t">
              Clarity API is limited to the last 1-3 days and 10 requests per project per day.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Metric({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: string; tone?: "good" | "warn" | "bad" }) {
  const toneClass = tone === "good" ? "text-success" : tone === "warn" ? "text-warning" : tone === "bad" ? "text-destructive" : "";
  return (
    <div className="rounded-lg border bg-card p-3">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">{icon}{label}</div>
      <p className={`mt-1 text-xl font-semibold ${toneClass}`}>{value}</p>
    </div>
  );
}

function BreakdownTable({ rows, label }: { rows: BreakdownRow[]; label: string }) {
  if (!rows.length) return <p className="text-sm text-muted-foreground py-3">No breakdown data available.</p>;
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

function UrlList({ title, rows, unit, tone }: { title: string; rows: UrlRow[]; unit: string; tone?: "warn" | "bad" }) {
  const toneClass = tone === "bad" ? "text-destructive" : tone === "warn" ? "text-warning" : "text-muted-foreground";
  return (
    <div className="rounded-lg border p-3 space-y-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</p>
      <ul className="space-y-1.5">
        {rows.map((r) => (
          <li key={r.url} className="flex items-center justify-between gap-2 text-sm">
            <span className="truncate" title={r.url}>{r.url}</span>
            <span className={`text-xs font-medium whitespace-nowrap ${toneClass}`}>{r.count.toLocaleString()} {unit}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
