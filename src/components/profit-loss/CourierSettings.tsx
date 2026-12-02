import { useMemo, useState } from "react";
import { CheckCircle2, KeyRound, Loader2, LockKeyhole, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCourierConnections, type CourierId } from "@/hooks/useCourierConnections";
import { supabase } from "@/integrations/supabase/client";

const providers: { id: CourierId; name: string; fields: { key: string; label: string }[] }[] = [
  { id: "steadfast", name: "Steadfast", fields: [{ key: "api_key", label: "API key" }, { key: "secret_key", label: "Secret key" }] },
  { id: "pathao", name: "Pathao", fields: [{ key: "client_id", label: "Client ID" }, { key: "client_secret", label: "Client secret" }, { key: "merchant_email", label: "Merchant email" }, { key: "merchant_password", label: "Merchant password" }, { key: "store_id", label: "Store ID" }] },
  { id: "redx", name: "RedX", fields: [{ key: "access_token", label: "API access token" }] },
  { id: "paperfly", name: "Paperfly", fields: [{ key: "merchant_username", label: "Merchant username" }, { key: "merchant_password", label: "Merchant password" }, { key: "paperfly_key", label: "Paperfly key" }] },
];

export function CourierSettings() {
  const { workspaceId, connections, loading, reload, save, remove } = useCourierConnections();
  const [selected, setSelected] = useState<CourierId | null>(null);
  const [credentials, setCredentials] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [syncingCourier, setSyncingCourier] = useState<CourierId | null>(null);
  const provider = useMemo(() => providers.find((item) => item.id === selected) ?? null, [selected]);

  const saveCredentials = async () => {
    if (!provider) return;
    if (provider.fields.some((field) => !credentials[field.key]?.trim())) return toast.error("Fill in every required credential");
    setSaving(true);
    const result = await save(provider.id, credentials);
    setSaving(false);
    if (result.error) return toast.error("Could not securely save courier credentials");
    toast.success(`${provider.name} credentials saved securely`);
    setSelected(null);
    setCredentials({});
  };

  const removeConnection = async (id: CourierId) => {
    const result = await remove(id);
    if (result.error) return toast.error("Could not remove courier credentials");
    toast.success("Courier credentials removed");
  };

  const syncCourier = async (id: CourierId) => {
    if (!workspaceId) return;
    setSyncingCourier(id);
    const { data, error } = await supabase.functions.invoke("courier-sync", {
      body: { workspace_id: workspaceId, courier: id },
    });
    setSyncingCourier(null);
    if (error) return toast.error("Courier sync failed");
    const first = Array.isArray(data?.results) ? data.results[0] : null;
    if (first?.error) return toast.error(first.error);
    toast.success(`Synced ${first?.synced ?? 0} orders from ${id}`);
    await reload();
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold">Courier integrations</h2>
        <p className="mt-1 text-sm text-muted-foreground">Courier keys stay encrypted and are used only by secure server functions.</p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {providers.map((item) => {
          const connection = connections.find((row) => row.courier === item.id);
          return (
            <Card key={item.id} className="space-y-4 rounded-md p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold">{item.name}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{connection ? "Credentials saved" : "Not connected"}</p>
                </div>
                {connection ? (
                  <Badge variant="secondary" className="gap-1"><CheckCircle2 className="h-3.5 w-3.5" /> Saved securely</Badge>
                ) : <Badge variant="outline">Not connected</Badge>}
              </div>
              {connection?.last_synced_at && <p className="text-xs text-muted-foreground">Last synced: {new Date(connection.last_synced_at).toLocaleString()}</p>}
              {connection?.last_sync_error && <p className="text-xs text-destructive">{connection.last_sync_error}</p>}
              {selected === item.id ? (
                <div className="space-y-3 border-t border-border pt-3">
                  {item.fields.map((field) => (
                    <div className="space-y-1.5" key={field.key}>
                      <Label htmlFor={`${item.id}-${field.key}`}>{field.label}</Label>
                      <Input
                        id={`${item.id}-${field.key}`}
                        type={field.key.includes("password") || field.key.includes("secret") || field.key.includes("key") || field.key.includes("token") ? "password" : "text"}
                        value={credentials[field.key] ?? ""}
                        onChange={(event) => setCredentials((current) => ({ ...current, [field.key]: event.target.value }))}
                        autoComplete="off"
                      />
                    </div>
                  ))}
                  <div className="flex justify-end gap-2 pt-1">
                    <Button variant="outline" onClick={() => { setSelected(null); setCredentials({}); }}>Cancel</Button>
                    <Button onClick={saveCredentials} disabled={saving}>
                      {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <LockKeyhole className="mr-2 h-4 w-4" />}
                      Save securely
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between border-t border-border pt-3">
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => { setSelected(item.id); setCredentials({}); }}>
                      <KeyRound className="mr-2 h-4 w-4" />{connection ? "Replace credentials" : "Connect"}
                    </Button>
                    {connection && (
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={syncingCourier === item.id}
                        onClick={() => void syncCourier(item.id)}
                      >
                        <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${syncingCourier === item.id ? "animate-spin" : ""}`} />
                        Sync Now
                      </Button>
                    )}
                  </div>
                  {connection && (
                    <Button variant="ghost" size="icon" aria-label={`Remove ${item.name} credentials`} onClick={() => void removeConnection(item.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>
      {!loading && connections.length > 0 && (
        <p className="rounded-md border border-violet-500/30 bg-violet-500/5 p-3 text-xs text-muted-foreground">
          Credentials are encrypted with AES-GCM and only decrypted inside secure Edge Functions. Orders sync automatically every 6 hours or when you click Sync Now.
        </p>
      )}
    </div>
  );
}