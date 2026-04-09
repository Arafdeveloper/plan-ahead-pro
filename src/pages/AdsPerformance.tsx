import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useDateRange } from "@/contexts/DateRangeContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Facebook, Link2, Loader2, CheckCircle2, AlertCircle, RefreshCw, ArrowLeftRight } from "lucide-react";
import { CampaignTable } from "@/components/dashboard/CampaignTable";
import { format } from "date-fns";
import type { ParsedCampaign } from "@/lib/csv-parser";

interface FbAdAccount {
  id: string;
  name: string;
  status: number;
}

export default function AdsPerformance() {
  const { user } = useAuth();
  const { from, to } = useDateRange();
  const [searchParams] = useSearchParams();
  const [fbConnection, setFbConnection] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<any[]>([]);

  const [showAccountPicker, setShowAccountPicker] = useState(false);
  const [adAccounts, setAdAccounts] = useState<FbAdAccount[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState(false);
  const [selectingAccount, setSelectingAccount] = useState<string | null>(null);

  const fromStr = format(from, "yyyy-MM-dd");
  const toStr = format(to, "yyyy-MM-dd");

  useEffect(() => {
    if (searchParams.get("fb_connected") === "true") {
      toast({ title: "Facebook Ads connected!", description: "Your account has been linked successfully." });
    }
    if (searchParams.get("fb_error")) {
      toast({ title: "Connection failed", description: `Error: ${searchParams.get("fb_error")}`, variant: "destructive" });
    }
  }, [searchParams]);

  // Load workspace, connection, and metrics
  useEffect(() => {
    if (!user) return;
    (async () => {
      setLoading(true);
      const { data: members } = await supabase
        .from("workspace_members")
        .select("workspace_id")
        .eq("user_id", user.id)
        .limit(1);

      const wsId = members?.[0]?.workspace_id;
      if (!wsId) { setLoading(false); return; }
      setWorkspaceId(wsId);

      const { data: conn } = await supabase
        .from("ad_connections")
        .select("*")
        .eq("workspace_id", wsId)
        .eq("platform", "facebook")
        .maybeSingle();

      setFbConnection(conn);

      const { data: metricsData } = await supabase
        .from("ad_metrics")
        .select("*")
        .eq("workspace_id", wsId)
        .eq("platform", "facebook")
        .gte("date", fromStr)
        .lte("date", toStr)
        .order("date", { ascending: false })
        .limit(500);

      setMetrics(metricsData || []);
      setLoading(false);
    })();
  }, [user, searchParams, fromStr, toStr]);

  const handleConnectFacebook = async () => {
    if (!workspaceId) return;
    setConnecting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(
        `https://vwcrqqwbxgpazfpdidfp.supabase.co/functions/v1/facebook-oauth`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session?.access_token}`,
            apikey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ3Y3JxcXdieGdwYXpmcGRpZGZwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU2Njk0OTksImV4cCI6MjA5MTI0NTQ5OX0._lvRKIN-tA-VgAHucklyKaVQT1hqczctZSiTeT6z-z0",
          },
          body: JSON.stringify({ workspace_id: workspaceId }),
        }
      );
      const { url, error } = await res.json();
      if (error) throw new Error(error);
      window.location.href = url;
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
      setConnecting(false);
    }
  };

  const handleSyncMetrics = async () => {
    if (!workspaceId || !fbConnection) return;
    setSyncing(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(
        `https://vwcrqqwbxgpazfpdidfp.supabase.co/functions/v1/facebook-sync-metrics`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session?.access_token}`,
            apikey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ3Y3JxcXdieGdwYXpmcGRpZGZwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU2Njk0OTksImV4cCI6MjA5MTI0NTQ5OX0._lvRKIN-tA-VgAHucklyKaVQT1hqczctZSiTeT6z-z0",
          },
          body: JSON.stringify({ workspace_id: workspaceId }),
        }
      );
      const result = await res.json();
      if (result.error) throw new Error(result.error);
      toast({ title: "Sync complete", description: `${result.rows_synced || 0} campaign rows synced.` });

      const { data: metricsData } = await supabase
        .from("ad_metrics")
        .select("*")
        .eq("workspace_id", workspaceId)
        .eq("platform", "facebook")
        .gte("date", fromStr)
        .lte("date", toStr)
        .order("date", { ascending: false })
        .limit(500);
      setMetrics(metricsData || []);
    } catch (e: any) {
      toast({ title: "Sync failed", description: e.message, variant: "destructive" });
    } finally {
      setSyncing(false);
    }
  };

  const handleDisconnect = async () => {
    if (!fbConnection) return;
    await supabase.from("ad_connections").delete().eq("id", fbConnection.id);
    setFbConnection(null);
    setMetrics([]);
    toast({ title: "Disconnected", description: "Facebook Ads account removed." });
  };

  const handleOpenAccountPicker = async () => {
    if (!workspaceId) return;
    setShowAccountPicker(true);
    setLoadingAccounts(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(
        `https://vwcrqqwbxgpazfpdidfp.supabase.co/functions/v1/facebook-list-accounts`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session?.access_token}`,
            apikey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ3Y3JxcXdieGdwYXpmcGRpZGZwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU2Njk0OTksImV4cCI6MjA5MTI0NTQ5OX0._lvRKIN-tA-VgAHucklyKaVQT1hqczctZSiTeT6z-z0",
          },
          body: JSON.stringify({ workspace_id: workspaceId }),
        }
      );
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setAdAccounts(data.accounts || []);
    } catch (e: any) {
      toast({ title: "Error loading accounts", description: e.message, variant: "destructive" });
      setShowAccountPicker(false);
    } finally {
      setLoadingAccounts(false);
    }
  };

  const handleSelectAccount = async (account: FbAdAccount) => {
    if (!fbConnection) return;
    setSelectingAccount(account.id);
    try {
      const { error } = await supabase
        .from("ad_connections")
        .update({ account_id: account.id, account_name: account.name })
        .eq("id", fbConnection.id);
      if (error) throw error;
      setFbConnection({ ...fbConnection, account_id: account.id, account_name: account.name });
      setShowAccountPicker(false);
      toast({ title: "Account changed", description: `Now using "${account.name}".` });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setSelectingAccount(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Ads Performance</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Showing data from {format(from, "MMM d")} to {format(to, "MMM d, yyyy")}
          </p>
        </div>
        {fbConnection && (
          <Button onClick={handleSyncMetrics} disabled={syncing} variant="outline" size="sm">
            {syncing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
            Sync Now
          </Button>
        )}
      </div>

      {/* Connection Card */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Link2 className="h-4 w-4" /> Ad Platform Connections
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-3 rounded-lg border">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-blue-600 flex items-center justify-center">
                <Facebook className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="font-medium text-sm">Facebook Ads</p>
                {fbConnection ? (
                  <div className="flex items-center gap-2 mt-0.5">
                    <Badge variant="outline" className="text-xs text-green-600 border-green-200 bg-green-50">
                      <CheckCircle2 className="h-3 w-3 mr-1" /> Connected
                    </Badge>
                    <span className="text-xs text-muted-foreground">{fbConnection.account_name}</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 mt-0.5">
                    <AlertCircle className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">Not connected</span>
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {fbConnection ? (
                <>
                  <Button variant="outline" size="sm" onClick={handleOpenAccountPicker}>
                    <ArrowLeftRight className="mr-2 h-4 w-4" />
                    Change Account
                  </Button>
                  <Button variant="ghost" size="sm" onClick={handleDisconnect} className="text-destructive hover:text-destructive">
                    Disconnect
                  </Button>
                </>
              ) : (
                <Button onClick={handleConnectFacebook} disabled={connecting} size="sm">
                  {connecting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Facebook className="mr-2 h-4 w-4" />}
                  Connect
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Metrics Table */}
      {metrics.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Campaign Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <CampaignTable data={metrics.map((m): ParsedCampaign => ({
              campaign: m.campaign_name || "Unknown",
              platform: "Facebook",
              spend: Number(m.spend),
              impressions: Number(m.impressions),
              clicks: Number(m.clicks),
              conversions: Number(m.conversions),
              revenue: Number(m.revenue),
              ctr: Number(m.ctr || 0),
              cpa: Number(m.cpa || 0),
              roas: Number(m.roas || 0),
              signal: (m.signal as "scale" | "watch" | "pause") || "watch",
            }))} />
          </CardContent>
        </Card>
      )}

      {!fbConnection && metrics.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Facebook className="h-12 w-12 text-muted-foreground/40 mb-4" />
            <h3 className="font-medium mb-1">No ad accounts connected</h3>
            <p className="text-sm text-muted-foreground max-w-sm">
              Connect your Facebook Ads account to automatically sync campaign data and track performance.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Account Picker Dialog */}
      <Dialog open={showAccountPicker} onOpenChange={setShowAccountPicker}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Select Ad Account</DialogTitle>
            <DialogDescription>Choose which Facebook ad account to use for syncing metrics.</DialogDescription>
          </DialogHeader>
          {loadingAccounts ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : adAccounts.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No ad accounts found on this Facebook account.</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {adAccounts.map((account) => {
                const isCurrentAccount = fbConnection?.account_id === account.id;
                return (
                  <button
                    key={account.id}
                    onClick={() => !isCurrentAccount && handleSelectAccount(account)}
                    disabled={selectingAccount !== null}
                    className={`w-full flex items-center justify-between p-3 rounded-lg border text-left transition-colors ${
                      isCurrentAccount
                        ? "border-primary/50 bg-primary/5"
                        : "hover:bg-accent hover:border-accent-foreground/20 cursor-pointer"
                    }`}
                  >
                    <div>
                      <p className="font-medium text-sm">{account.name}</p>
                      <p className="text-xs text-muted-foreground">ID: {account.id}</p>
                    </div>
                    {isCurrentAccount && (
                      <Badge variant="outline" className="text-xs">Current</Badge>
                    )}
                    {selectingAccount === account.id && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
