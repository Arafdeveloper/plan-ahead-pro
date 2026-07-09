import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { ExternalLink, Loader2, Save, Eye, RefreshCw, MousePointerClick, Clock, TrendingDown, Users, Activity } from "lucide-react";
import { useClarityProjectId } from "@/hooks/useClarityProjectId";
import { useClarityMetrics, summarize } from "@/hooks/useClarityMetrics";
import { toast } from "sonner";

export function ClarityTab() {
  const { projectId, apiToken, loading, saving, save, saveToken } = useClarityProjectId();
  const [pidValue, setPidValue] = useState("");
  const [tokValue, setTokValue] = useState("");
  const [days, setDays] = useState(1);
  const { data, loading: metricsLoading, error, fetchMetrics } = useClarityMetrics();

  useEffect(() => { setPidValue(projectId ?? ""); }, [projectId]);
  useEffect(() => { setTokValue(apiToken ?? ""); }, [apiToken]);

  // Auto-load on mount when token is present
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
              <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
                <Metric icon={<Users className="h-4 w-4" />} label="Sessions" value={summary.totalSessions.toLocaleString()} />
                <Metric icon={<Users className="h-4 w-4" />} label="Users" value={summary.totalUsers.toLocaleString()} />
                <Metric icon={<Clock className="h-4 w-4" />} label="Avg Time" value={`${Math.round(summary.avgEngagementSec)}s`} />
                <Metric icon={<Activity className="h-4 w-4" />} label="Scroll Depth" value={`${Math.round(summary.scrollDepth)}%`} />
                <Metric icon={<MousePointerClick className="h-4 w-4 text-destructive" />} label="Rage Clicks" value={summary.rageClicks.toLocaleString()} />
                <Metric icon={<MousePointerClick className="h-4 w-4 text-warning" />} label="Dead Clicks" value={summary.deadClicks.toLocaleString()} />
                <Metric icon={<TrendingDown className="h-4 w-4" />} label="Quickbacks" value={summary.quickbacks.toLocaleString()} />
                <Metric icon={<Activity className="h-4 w-4" />} label="Engaged Sessions" value={summary.engagedSessions.toLocaleString()} />
              </div>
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

function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-card p-3">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">{icon}{label}</div>
      <p className="mt-1 text-xl font-semibold">{value}</p>
    </div>
  );
}
