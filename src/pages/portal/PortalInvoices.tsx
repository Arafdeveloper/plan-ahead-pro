import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { usePortalSession } from "@/hooks/usePortalSession";
import { effectiveStatus, type Invoice } from "@/hooks/useInvoices";

const statusTone: Record<string, string> = {
  paid: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600",
  overdue: "border-red-500/30 bg-red-500/10 text-red-600",
};

export default function PortalInvoices() {
  const { access, loading: sessionLoading } = usePortalSession();
  const [rows, setRows] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (sessionLoading) return;
    if (!access) {
      setLoading(false);
      return;
    }
    (async () => {
      const { data } = await supabase
        .from("invoices")
        .select("*")
        .eq("client_id", access.client_id)
        .order("issue_date", { ascending: false });
      setRows((data ?? []) as unknown as Invoice[]);
      setLoading(false);
    })();
  }, [access, sessionLoading]);

  if (loading) return <Skeleton className="h-64 rounded-xl" />;

  if (rows.length === 0)
    return (
      <Card className="p-12 text-center text-sm text-muted-foreground">No invoices yet.</Card>
    );

  return (
    <Card className="divide-y">
      {rows.map((inv) => {
        const st = effectiveStatus(inv);
        return (
          <div key={inv.id} className="flex items-center justify-between gap-4 p-4">
            <div>
              <p className="font-medium text-foreground">{inv.invoice_number}</p>
              <p className="text-xs text-muted-foreground">
                Issued {inv.issue_date}
                {inv.due_date ? ` · Due ${inv.due_date}` : ""}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold">
                {inv.currency === "USD" ? "$" : `${inv.currency} `}
                {Number(inv.total).toLocaleString()}
              </span>
              <Badge variant="outline" className={statusTone[st] ?? ""}>
                {st}
              </Badge>
            </div>
          </div>
        );
      })}
    </Card>
  );
}
