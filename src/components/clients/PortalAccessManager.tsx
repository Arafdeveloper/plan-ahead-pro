import { useEffect, useMemo, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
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

export function PortalAccessManager({ clients }: { clients: ClientRecord[] }) {
  const { workspaceId, rows, loading, grantAccess, updateAccess, revokeAccess } = usePortalAccess();
  const [clientId, setClientId] = useState("");
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [campaigns, setCampaigns] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    if (!workspaceId) return;
    (async () => {
      const { data } = await supabase
        .from("ad_metrics")
        .select("campaign_id, campaign_name")
        .eq("workspace_id", workspaceId)
        .eq("level", "campaign")
        .limit(2000);
      const map = new Map<string, string>();
      (data ?? []).forEach((r: any) => {
        if (r.campaign_id) map.set(r.campaign_id, r.campaign_name ?? r.campaign_id);
      });
      setCampaigns([...map].map(([id, name]) => ({ id, name })));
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
    const { error } = await grantAccess({
      client_id: clientId,
      portal_email: email.trim().toLowerCase(),
      visible_sections: ["ads"],
      permissions: { ads: "view" },
    });
    setSaving(false);
    if (error) toast({ title: "Could not grant access", description: error.message, variant: "destructive" });
    else {
      setEmail("");
      setClientId("");
      toast({ title: "Portal access granted", description: "Ask the client to sign up with this email." });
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
          The client signs up with this exact email — they then only see what you enable below.
        </p>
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
            clientName={clientName(row.client_id)}
            onUpdate={updateAccess}
            onRevoke={revokeAccess}
          />
        ))
      )}
    </div>
  );
}

function AccessRow({
  row, campaigns, clientName, onUpdate, onRevoke,
}: {
  row: PortalAccess;
  campaigns: { id: string; name: string }[];
  clientName: string;
  onUpdate: (id: string, patch: Partial<PortalAccess>) => Promise<{ error: any }>;
  onRevoke: (id: string) => Promise<{ error: any }>;
}) {
  const perms = row.permissions ?? {};
  const selectedCampaigns = row.campaign_ids ?? [];

  const setLevel = (section: string, level: PortalLevel) => {
    const next = { ...perms };
    if (level === "none") delete next[section];
    else next[section] = level;
    onUpdate(row.id, { permissions: next, visible_sections: Object.keys(next) });
  };

  const toggleCampaign = (id: string) => {
    const next = selectedCampaigns.includes(id)
      ? selectedCampaigns.filter((c) => c !== id)
      : [...selectedCampaigns, id];
    onUpdate(row.id, { campaign_ids: next });
  };

  return (
    <Card className="space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-medium text-foreground">{clientName}</p>
          <p className="text-xs text-muted-foreground">{row.portal_email}</p>
        </div>
        <div className="flex items-center gap-3">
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
        <p className="text-sm font-medium">Campaigns this client can see</p>
        <p className="mb-2 text-xs text-muted-foreground">
          {selectedCampaigns.length === 0 ? "Nothing selected — all campaigns are visible." : `${selectedCampaigns.length} selected`}
        </p>
        <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
          {campaigns.length === 0 && <span className="text-xs text-muted-foreground">No synced campaigns yet.</span>}
          {campaigns.map((c) => {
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
