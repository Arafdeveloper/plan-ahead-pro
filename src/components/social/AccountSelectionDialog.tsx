import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Row {
  id: string;
  socialAccountId?: string;
  account_name: string | null;
  account_id: string | null;
  followers: number;
  is_connected: boolean;
}

interface ConnectedPageRow {
  id: string;
  page_id: string | null;
  page_name: string | null;
  fan_count: number | null;
  is_active: boolean | null;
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
  const [staleSocialAccountIds, setStaleSocialAccountIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !workspaceId) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      const [{ data: socialData, error: socialError }, { data: pageData, error: pageError }] = await Promise.all([
        supabase
          .from("social_accounts")
          .select("id,account_name,account_id,followers,is_connected")
          .eq("workspace_id", workspaceId)
          .eq("platform", platform)
          .order("followers", { ascending: false }),
        supabase
          .from("connected_pages")
          .select("id,page_id,page_name,fan_count,is_active")
          .eq("workspace_id", workspaceId)
          .order("page_name", { ascending: true }),
      ]);
      if (cancelled) return;
      if (socialError || pageError) {
        toast.error("Failed to load accounts");
        setLoading(false);
        return;
      }

      const socialRows = ((socialData ?? []) as Row[]).map((row) => ({
        ...row,
        socialAccountId: row.id,
      }));
      const socialByAccountId = new Map<string, Row>();
      const duplicateSocialIds: string[] = [];

      for (const row of socialRows) {
        if (!row.account_id) continue;
        if (socialByAccountId.has(row.account_id)) {
          duplicateSocialIds.push(row.id);
          continue;
        }
        socialByAccountId.set(row.account_id, row);
      }

      const pageRows = ((pageData ?? []) as ConnectedPageRow[]).filter((page) => page.page_id);
      const pageAccountIds = new Set(pageRows.map((page) => String(page.page_id)));
      const hasSocialSelection = socialRows.length > 0;
      const pageBackedRows: Row[] = pageRows.map((page) => {
        const accountId = String(page.page_id);
        const existing = socialByAccountId.get(accountId);
        return {
          id: existing?.id ?? `page-${platform}-${page.id}`,
          socialAccountId: existing?.socialAccountId,
          account_name: existing?.account_name ?? (platform === "instagram" ? `${page.page_name ?? "Facebook Page"} Instagram` : page.page_name ?? "Facebook Page"),
          account_id: accountId,
          followers: existing?.followers ?? page.fan_count ?? 0,
          is_connected: existing ? existing.is_connected : !hasSocialSelection && page.is_active !== false,
        };
      });

      const standaloneSocialRows = socialRows.filter((row) => !row.account_id || !pageAccountIds.has(row.account_id));
      const list = pageBackedRows.length > 0
        ? platform === "instagram"
          ? pageBackedRows
          : [...pageBackedRows, ...standaloneSocialRows]
        : socialRows;

      setStaleSocialAccountIds([
        ...duplicateSocialIds,
        ...(pageBackedRows.length > 0 && platform === "instagram" ? standaloneSocialRows.map((row) => row.id) : []),
      ]);
      setRows(list);
      setSelected(Object.fromEntries(list.map(r => [r.id, r.is_connected])));
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [open, platform, workspaceId]);

  const handleSave = async () => {
    setSaving(true);
    const toKeep = rows.filter(r => selected[r.id]);

    if (toKeep.length === 0) {
      toast.error("Select at least one account.");
      setSaving(false);
      return;
    }

    const updates = rows
      .filter((row) => row.socialAccountId)
      .map((row) => supabase
        .from("social_accounts")
        .update({
          is_connected: !!selected[row.id],
          ...(selected[row.id] ? { connected_at: new Date().toISOString() } : {}),
        })
        .eq("id", row.socialAccountId as string));

    const inserts = rows
      .filter((row) => !row.socialAccountId)
      .map((row) => supabase
        .from("social_accounts")
        .insert({
          workspace_id: workspaceId,
          platform,
          account_name: row.account_name,
          account_id: row.account_id,
          followers: row.followers,
          is_connected: !!selected[row.id],
          connected_at: new Date().toISOString(),
        }));

    const staleUpdates = staleSocialAccountIds.length > 0
      ? [supabase.from("social_accounts").update({ is_connected: false }).in("id", staleSocialAccountIds)]
      : [];

    const results = await Promise.all([...updates, ...inserts, ...staleUpdates]);
    const failed = results.find((result) => result.error);
    if (failed?.error) {
      toast.error("Failed to update selection");
      setSaving(false);
      return;
    }

    toast.success(`Selected ${toKeep.length} ${platform === "facebook" ? "Page" : "Instagram"} account${toKeep.length > 1 ? "s" : ""}.`);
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
            Choose which accounts should be active. Unselected accounts stay available here for later.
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
