import { useState } from "react";
import { useProposals, type Proposal } from "@/hooks/useProposals";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileSignature, Plus, Trash2, ExternalLink } from "lucide-react";
import { ProposalEditor } from "@/components/proposals/ProposalEditor";
import { format } from "date-fns";
import { toast } from "sonner";

const STATUS_COLOR: Record<string, string> = {
  draft: "bg-slate-500/15 text-slate-700 dark:text-slate-300",
  sent: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  viewed: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  signed: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
};

export default function Proposals() {
  const { items, loading, create, update, remove } = useProposals();
  const [editing, setEditing] = useState<Proposal | null>(null);

  const handleNew = async () => {
    const p = await create({
      client_name: "New Client",
      service_type: "Meta Ads Management",
      scope: [],
      pricing: { model: "monthly", amount: 0, currency: "$" },
    });
    if (p) setEditing(p);
  };

  const copyLink = (token: string) => {
    const url = `${window.location.origin}/proposal/sign/${token}`;
    navigator.clipboard.writeText(url);
    toast.success("Sign link copied");
  };

  if (editing) {
    return (
      <ProposalEditor
        proposal={editing}
        onBack={() => setEditing(null)}
        onSave={async (patch) => {
          await update(editing.id, patch);
          setEditing({ ...editing, ...patch } as Proposal);
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FileSignature className="h-6 w-6 text-primary" /> Proposal Generator
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Draft AI-written proposals, export to PDF, and collect e-signatures.
          </p>
        </div>
        <Button onClick={handleNew}>
          <Plus className="h-4 w-4 mr-1" /> New Proposal
        </Button>
      </div>

      <Card className="overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/40">
            <tr className="text-left">
              <th className="p-3">Client</th>
              <th className="p-3">Service</th>
              <th className="p-3">Value</th>
              <th className="p-3">Status</th>
              <th className="p-3">Created</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">Loading…</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">
                No proposals yet. Click <b>New Proposal</b> to get started.
              </td></tr>
            ) : (
              items.map((p) => (
                <tr key={p.id} className="border-t hover:bg-muted/30">
                  <td className="p-3">
                    <div className="font-medium">{p.client_name}</div>
                    {p.client_company && <div className="text-xs text-muted-foreground">{p.client_company}</div>}
                  </td>
                  <td className="p-3">{p.service_type}</td>
                  <td className="p-3">
                    {p.pricing?.currency || "$"}{Number(p.pricing?.amount || 0).toLocaleString()}
                    {p.pricing?.model === "monthly" ? "/mo" : ""}
                  </td>
                  <td className="p-3">
                    <Badge variant="secondary" className={STATUS_COLOR[p.status] ?? ""}>{p.status}</Badge>
                  </td>
                  <td className="p-3 text-muted-foreground">{format(new Date(p.created_at), "MMM d, yyyy")}</td>
                  <td className="p-3">
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="ghost" onClick={() => copyLink(p.share_token)} title="Copy sign link">
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setEditing(p)}>Open</Button>
                      <Button size="sm" variant="ghost" onClick={() => confirm("Delete this proposal?") && remove(p.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
