import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspaceId } from "@/hooks/useWorkspaceId";

export interface LineItem {
  service: string;
  quantity: number;
  rate: number;
}

export interface Invoice {
  id: string;
  workspace_id: string;
  client_id: string;
  invoice_number: string;
  line_items: LineItem[];
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  currency: string;
  issue_date: string;
  due_date: string | null;
  status: string;
  paid_at: string | null;
  notes: string | null;
  is_recurring: boolean;
  recurring_frequency: string | null;
  created_at: string;
}

export type InvoiceInput = {
  client_id: string;
  line_items: LineItem[];
  tax: number;
  discount: number;
  currency: string;
  issue_date: string;
  due_date: string;
  notes: string | null;
  is_recurring: boolean;
  recurring_frequency: string | null;
};

export function lineTotal(i: LineItem) {
  return Number(i.quantity || 0) * Number(i.rate || 0);
}

export function invoiceTotals(items: LineItem[], tax: number, discount: number) {
  const subtotal = items.reduce((a, i) => a + lineTotal(i), 0);
  const total = Math.max(0, subtotal - Number(discount || 0) + Number(tax || 0));
  return { subtotal, total };
}

/** Marks unpaid invoices whose due date has passed as overdue (display-level derivation). */
export function effectiveStatus(inv: Invoice) {
  if (inv.status === "paid") return "paid";
  if (inv.due_date && new Date(inv.due_date) < new Date(new Date().toDateString()))
    return "overdue";
  return "pending";
}

export function useInvoices() {
  const { workspaceId, loading: wsLoading } = useWorkspaceId();
  const { user } = useAuth();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!workspaceId) return;
    const { data } = await supabase
      .from("invoices")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("issue_date", { ascending: false });
    setInvoices(
      ((data ?? []) as unknown[]).map((r) => {
        const row = r as Invoice;
        return { ...row, line_items: Array.isArray(row.line_items) ? row.line_items : [] };
      })
    );
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => {
    if (wsLoading) return;
    if (!workspaceId) {
      setLoading(false);
      return;
    }
    load();
  }, [workspaceId, wsLoading, load]);

  const nextInvoiceNumber = useCallback(() => {
    const year = new Date().getFullYear();
    const seq = invoices.filter((i) => i.invoice_number.includes(`${year}`)).length + 1;
    return `INV-${year}-${String(seq).padStart(4, "0")}`;
  }, [invoices]);

  const createInvoice = useCallback(
    async (input: InvoiceInput) => {
      if (!workspaceId) return { error: new Error("No workspace") };
      const { subtotal, total } = invoiceTotals(input.line_items, input.tax, input.discount);
      const { error } = await supabase.from("invoices").insert({
        workspace_id: workspaceId,
        client_id: input.client_id,
        invoice_number: nextInvoiceNumber(),
        line_items: input.line_items as never,
        subtotal,
        tax: input.tax,
        discount: input.discount,
        total,
        currency: input.currency,
        issue_date: input.issue_date,
        due_date: input.due_date,
        notes: input.notes,
        is_recurring: input.is_recurring,
        recurring_frequency: input.is_recurring ? input.recurring_frequency : null,
        created_by: user?.id ?? null,
      });
      if (!error) await load();
      return { error };
    },
    [workspaceId, user, nextInvoiceNumber, load]
  );

  const markPaid = useCallback(
    async (id: string) => {
      const { error } = await supabase
        .from("invoices")
        .update({ status: "paid", paid_at: new Date().toISOString() })
        .eq("id", id);
      if (!error) await load();
      return { error };
    },
    [load]
  );

  const removeInvoice = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("invoices").delete().eq("id", id);
      if (!error) await load();
      return { error };
    },
    [load]
  );

  const stats = useMemo(() => {
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const paidThisMonth = invoices
      .filter((i) => i.paid_at && new Date(i.paid_at) >= monthStart)
      .reduce((a, i) => a + Number(i.total), 0);

    const pending = invoices
      .filter((i) => effectiveStatus(i) === "pending")
      .reduce((a, i) => a + Number(i.total), 0);

    const overdue = invoices
      .filter((i) => effectiveStatus(i) === "overdue")
      .reduce((a, i) => a + Number(i.total), 0);

    const settled = invoices.filter((i) => i.paid_at);
    const avgDays = settled.length
      ? Math.round(
          settled.reduce(
            (a, i) =>
              a +
              (new Date(i.paid_at as string).getTime() - new Date(i.issue_date).getTime()) /
                86_400_000,
            0
          ) / settled.length
        )
      : 0;

    return { paidThisMonth, pending, overdue, avgDays };
  }, [invoices]);

  return { workspaceId, invoices, loading, stats, reload: load, createInvoice, markPaid, removeInvoice };
}
