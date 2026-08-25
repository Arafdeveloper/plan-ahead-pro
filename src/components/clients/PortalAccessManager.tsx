import { useEffect, useMemo, useState } from "react";
import { Copy, KeyRound, Loader2, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { usePortalAccess, type PortalAccess } from "@/hooks/usePortalAccess";
import { PORTAL_SECTIONS, levelOf, type PortalLevel } from "@/lib/portal-sections";
import type { ClientRecord } from "@/hooks/useClients";

interface AdAccountOption {
  id: string;
  name: string;
  platform: string;
}

interface CampaignOption {
  id: string;
  name: string;
  account_id: string | null;
}

export function PortalAccessManager({ clients }: { clients: ClientRecord[] }) {
  const { workspaceId, rows, loading, grantAccess, updateAccess, revokeAccess, provisionLogin } = usePortalAccess();
  const [clientId, setClientId] = useState("");
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [creds, setCreds] = useState<{ email: string; password: string | null } | null>(null);
  const [campaigns, setCampaigns] = useState<CampaignOption[]>([]);
  const [accounts, setAccounts] = useState<AdAccountOption[]>([]);


  useEffect(() => {
    if (!workspaceId) return;
    (async () => {
      const [{ data: metrics }, { data: fbConns }, { data: gConns }] = await Promise.all([
        supabase
          .from("ad_metrics")
          .select("campaign_id, campaign_name, account_id")
          .eq("workspace_id", workspaceId)
          .eq("level", "campaign")
          .limit(5000),
        supabase
          .from("ad_connections")
          .select("account_id, account_name, platform")
          .eq("workspace_id", workspaceId),
        supabase
          .from("google_ads_connections")
          .select("customer_id, customer_name")
          .eq("workspace_id", workspaceId),
      ]);

      const campMap = new Map<string, CampaignOption>();
      (metrics ?? []).forEach((r: any) => {
        if (r.campaign_id && !campMap.has(r.campaign_id)) {
          campMap.set(r.campaign_id, {
            id: r.campaign_id,
            name: r.campaign_name ?? r.campaign_id,
            account_id: r.account_id ?? null,
          });
        }
      });
      setCampaigns([...campMap.values()]);

      const accMap = new Map<string, AdAccountOption>();
      (fbConns ?? []).forEach((c: any) => {
        if (c.account_id) {
          accMap.set(c.account_id, {
            id: c.account_id,
            name: c.account_name ?? c.account_id,
            platform: c.platform ?? "facebook",
          });
        }
      });
      (gConns ?? []).forEach((c: any) => {
        if (c.customer_id) {
          const id = String(c.customer_id);
          accMap.set(id, { id, name: c.customer_name ?? id, platform: "google" });
        }
      });
      // Include any account id seen in metrics but not in connections
      (metrics ?? []).forEach((r: any) => {
        if (r.account_id && !accMap.has(r.account_id)) {
          accMap.set(r.account_id, { id: r.account_id, name: r.account_id, platform: "unknown" });
        }
      });
      setAccounts([...accMap.values()]);
    })();
  }, [workspaceId]);

  const clientName = useMemo(
    () => (id: string) => clients.find((c) => c.id === id)?.name ?? "Unknown client",
    [clients]
  );

  const handleGrant = async () => {
    if (!clientId || !email.trim()) {
      toast({ title: "Pick a client and enter their email", variant: "destructive" });
      return;
    }
    setSaving(true);
    setCreds(null);
    const { error, credentials } = await grantAccess({
      client_id: clientId,
      portal_email: email.trim().toLowerCase(),
      visible_sections: ["ads"],
      permissions: { ads: "view" },
    });
    setSaving(false);
    if (error) toast({ title: "Could not grant access", description: (error as any).message, variant: "destructive" });
    else {
      setEmail("");
      setClientId("");
      if (credentials) setCreds(credentials);
      toast({ title: "Portal access granted", description: "Login created — share the credentials below." });
    }
  };

  return (
    <div className="space-y-4">
      <Card className="space-y-3 p-4">
        <p className="text-sm font-medium">Invite a client</p>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[200px] flex-1">
            <Label className="text-xs">Client</Label>
            <Select value={clientId} onValueChange={setClientId}>
              <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
              <SelectContent>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-[220px] flex-1">
            <Label className="text-xs">Portal email</Label>
            <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="client@company.com" />
          </div>
          <Button onClick={handleGrant} disabled={saving} className="gap-1.5">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Grant access
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          The login is created automatically — password is the part of the email before “@”.
        </p>
        {creds && <CredentialsCard email={creds.email} password={creds.password} />}
      </Card>


      {loading ? (
        <Card className="p-8 text-center text-sm text-muted-foreground">Loading…</Card>
      ) : rows.length === 0 ? (
        <Card className="p-8 text-center text-sm text-muted-foreground">No portal users yet.</Card>
      ) : (
        rows.map((row) => (
          <AccessRow
            key={row.id}
            row={row}
            campaigns={campaigns}
            accounts={accounts}
            clientName={clientName(row.client_id)}
            onUpdate={updateAccess}
            onRevoke={revokeAccess}
            onResetLogin={provisionLogin}
          />
        ))
      )}
    </div>
  );
}

function CredentialsCard({ email, password }: { email: string; password: string | null }) {
  const text = password ? `Email: ${email}\nPassword: ${password}` : `Email: ${email}`;
  return (
    <div className="rounded-lg border border-primary/30 bg-primary/5 p-3">
      <p className="text-sm font-medium">Client login</p>
      <div className="mt-1 space-y-0.5 text-sm">
        <p><span className="text-muted-foreground">Email:</span> {email}</p>
        <p>
          <span className="text-muted-foreground">Password:</span>{" "}
          {password ?? <span className="text-muted-foreground">unchanged (account already existed)</span>}
        </p>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          className="gap-1.5"
          onClick={() => {
            navigator.clipboard.writeText(text);
            toast({ title: "Copied" });
          }}
        >
          <Copy className="h-3.5 w-3.5" /> Copy
        </Button>
        <span className="text-xs text-muted-foreground">Ask the client to change this password after first login.</span>
      </div>
    </div>
  );
}

function AccessRow({
  row, campaigns, accounts, clientName, onUpdate, onRevoke, onResetLogin,
}: {
  row: PortalAccess;
  campaigns: CampaignOption[];
  accounts: AdAccountOption[];
  clientName: string;
  onUpdate: (id: string, patch: Partial<PortalAccess>) => Promise<{ error: any }>;
  onRevoke: (id: string) => Promise<{ error: any }>;
  onResetLogin: (id: string, reset?: boolean) => Promise<{ error: any; credentials: { email: string; password: string | null } | null }>;
}) {
  const [resetting, setResetting] = useState(false);
  const [rowCreds, setRowCreds] = useState<{ email: string; password: string | null } | null>(null);

  const handleReset = async () => {
    setResetting(true);
    const { error, credentials } = await onResetLogin(row.id, true);
    setResetting(false);
    if (error) toast({ title: "Could not reset login", description: (error as any).message, variant: "destructive" });
    else if (credentials) setRowCreds(credentials);
  };

  const perms = row.permissions ?? {};
  const selectedCampaigns = row.campaign_ids ?? [];
  const selectedAccounts = row.ad_account_ids ?? [];

  const setLevel = (section: string, level: PortalLevel) => {
    const next = { ...perms };
    if (level === "none") delete next[section];
    else next[section] = level;
    onUpdate(row.id, { permissions: next, visible_sections: Object.keys(next) });
  };

  const toggleAccount = (id: string) => {
    const next = selectedAccounts.includes(id)
      ? selectedAccounts.filter((a) => a !== id)
      : [...selectedAccounts, id];
    // Drop campaign selections that no longer belong to a visible account
    const allowedCampaigns =
      next.length === 0
        ? selectedCampaigns
        : selectedCampaigns.filter((cid) => {
            const camp = campaigns.find((c) => c.id === cid);
            return !camp?.account_id || next.includes(camp.account_id);
          });
    onUpdate(row.id, { ad_account_ids: next, campaign_ids: allowedCampaigns });
  };

  const toggleCampaign = (id: string) => {
    const next = selectedCampaigns.includes(id)
      ? selectedCampaigns.filter((c) => c !== id)
      : [...selectedCampaigns, id];
    onUpdate(row.id, { campaign_ids: next });
  };

  const visibleCampaigns =
    selectedAccounts.length === 0
      ? campaigns
      : campaigns.filter((c) => !c.account_id || selectedAccounts.includes(c.account_id));

  return (
    <Card className="space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-medium text-foreground">{clientName}</p>
          <p className="text-xs text-muted-foreground">{row.portal_email}</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" className="gap-1.5" onClick={handleReset} disabled={resetting}>
            {resetting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <KeyRound className="h-3.5 w-3.5" />}
            Reset login
          </Button>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Active</span>
            <Switch
              checked={row.is_active}
              onCheckedChange={(v) => onUpdate(row.id, { is_active: v })}
            />
          </div>
          <Button variant="ghost" size="sm" className="text-destructive" onClick={() => onRevoke(row.id)}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {rowCreds && <CredentialsCard email={rowCreds.email} password={rowCreds.password} />}


      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {PORTAL_SECTIONS.map((s) => (
          <div key={s.key} className="rounded-lg border p-3">
            <p className="text-sm font-medium">{s.label}</p>
            <p className="mb-2 text-xs text-muted-foreground">{s.description}</p>
            <Select value={levelOf(perms, s.key)} onValueChange={(v) => setLevel(s.key, v as PortalLevel)}>
              <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No access</SelectItem>
                <SelectItem value="view">View only</SelectItem>
                {s.manageable && <SelectItem value="manage">Manage (can edit)</SelectItem>}
              </SelectContent>
            </Select>
          </div>
        ))}
      </div>

      <div>
        <p className="text-sm font-medium">Ad accounts this client can see</p>
        <p className="mb-2 text-xs text-muted-foreground">
          {selectedAccounts.length === 0
            ? "Nothing selected — all connected ad accounts are visible."
            : `${selectedAccounts.length} account${selectedAccounts.length > 1 ? "s" : ""} assigned`}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {accounts.length === 0 && (
            <span className="text-xs text-muted-foreground">No ad accounts connected yet.</span>
          )}
          {accounts.map((a) => {
            const on = selectedAccounts.includes(a.id);
            return (
              <Badge
                key={a.id}
                variant={on ? "default" : "outline"}
                className="cursor-pointer gap-1.5"
                onClick={() => toggleAccount(a.id)}
              >
                <span className="capitalize opacity-70">{a.platform}</span>
                {a.name}
              </Badge>
            );
          })}
        </div>
      </div>

      <div>
        <p className="text-sm font-medium">Campaigns this client can see</p>
        <p className="mb-2 text-xs text-muted-foreground">
          {selectedCampaigns.length === 0
            ? "Nothing selected — all campaigns of the assigned accounts are visible."
            : `${selectedCampaigns.length} selected`}
        </p>
        <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
          {visibleCampaigns.length === 0 && <span className="text-xs text-muted-foreground">No synced campaigns yet.</span>}
          {visibleCampaigns.map((c) => {
            const on = selectedCampaigns.includes(c.id);
            return (
              <Badge
                key={c.id}
                variant={on ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => toggleCampaign(c.id)}
              >
                {c.name}
              </Badge>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
