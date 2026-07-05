import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Row {
  id: string;
  account_name: string | null;
  account_id: string | null;
  followers: number;
  is_connected: boolean;
}

interface Props {
  open: boolean;
  platform: "facebook" | "instagram";
  workspaceId: string;
  onClose: () => void;
  onSaved?: () => void;
}

function fmt(n: number) {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return `${n}`;
}

export function AccountSelectionDialog({ open, platform, workspaceId, onClose, onSaved }: Props) {
  const [rows, setRows] = useState<Row[]>([]);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !workspaceId) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("social_accounts")
        .select("id,account_name,account_id,followers,is_connected")
        .eq("workspace_id", workspaceId)
        .eq("platform", platform)
        .order("followers", { ascending: false });
      if (cancelled) return;
      if (error) {
        toast.error("Failed to load accounts");
        setLoading(false);
        return;
      }
      const list = (data ?? []) as Row[];
      setRows(list);
      setSelected(Object.fromEntries(list.map(r => [r.id, r.is_connected])));
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [open, platform, workspaceId]);

  const handleSave = async () => {
    setSaving(true);
    const toKeep = rows.filter(r => selected[r.id]);
    const toRemove = rows.filter(r => !selected[r.id]);

    if (toKeep.length === 0) {
      toast.error("Select at least one account.");
      setSaving(false);
      return;
    }

    if (toRemove.length > 0) {
      const { error } = await supabase
        .from("social_accounts")
        .delete()
        .in("id", toRemove.map(r => r.id));
      if (error) {
        toast.error("Failed to update selection");
        setSaving(false);
        return;
      }
    }

    toast.success(`Kept ${toKeep.length} ${platform === "facebook" ? "Page" : "Instagram"} account${toKeep.length > 1 ? "s" : ""}.`);
    setSaving(false);
    onSaved?.();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            Select {platform === "facebook" ? "Facebook Pages" : "Instagram Accounts"}
          </DialogTitle>
          <DialogDescription>
            Choose which accounts you want to keep connected. Unselected ones will be removed.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-80 space-y-2 overflow-y-auto py-2">
          {loading ? (
            <div className="text-sm text-muted-foreground">Loading…</div>
          ) : rows.length === 0 ? (
            <div className="text-sm text-muted-foreground">No accounts found.</div>
          ) : (
            rows.map(r => (
              <label
                key={r.id}
                className="flex cursor-pointer items-center gap-3 rounded-lg border border-border bg-card p-3 hover:bg-accent"
              >
                <Checkbox
                  checked={!!selected[r.id]}
                  onCheckedChange={(v) => setSelected(s => ({ ...s, [r.id]: !!v }))}
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{r.account_name ?? "Untitled"}</div>
                  <div className="text-xs text-muted-foreground">{fmt(r.followers)} followers</div>
                </div>
              </label>
            ))
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving || loading}>
            {saving ? "Saving…" : "Save selection"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
