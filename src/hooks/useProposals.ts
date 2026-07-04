import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface ProposalPricing {
  model?: "one-time" | "monthly" | "retainer";
  amount?: number;
  currency?: string;
  duration?: string;
}

export interface ProposalContent {
  title?: string;
  executive_summary?: string;
  objectives?: string[];
  scope_of_work?: { phase: string; items: string[] }[];
  deliverables?: string[];
  timeline?: { week: string; milestone: string }[];
  pricing_note?: string;
  why_us?: string[];
  terms?: string[];
  next_steps?: string;
  template?: string;
  intensity?: string;
}

export interface Proposal {
  id: string;
  workspace_id: string;
  created_by: string;
  client_name: string;
  client_company: string | null;
  client_email: string | null;
  service_type: string;
  scope: string[];
  pricing: ProposalPricing;
  language: string;
  content: ProposalContent;
  status: "draft" | "sent" | "viewed" | "signed";
  share_token: string;
  signed_name: string | null;
  signature_data_url: string | null;
  signed_at: string | null;
  viewed_at: string | null;
  sent_at: string | null;
  created_at: string;
  updated_at: string;
}

export function useProposals() {
  const { user } = useAuth();
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [items, setItems] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("workspace_members")
        .select("workspace_id")
        .eq("user_id", user.id)
        .limit(1)
        .maybeSingle();
      if (data?.workspace_id) setWorkspaceId(data.workspace_id);
    })();
  }, [user]);

  const fetchAll = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("proposals")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    else setItems((data ?? []) as unknown as Proposal[]);
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const create = async (payload: Partial<Proposal>) => {
    if (!workspaceId || !user) { toast.error("Sign in first"); return null; }
    const { data, error } = await supabase.from("proposals").insert({
      workspace_id: workspaceId,
      created_by: user.id,
      client_name: payload.client_name || "Untitled Client",
      client_company: payload.client_company ?? null,
      client_email: payload.client_email ?? null,
      service_type: payload.service_type || "Marketing Services",
      scope: (payload.scope ?? []) as any,
      pricing: (payload.pricing ?? {}) as any,
      language: payload.language || "en",
      content: (payload.content ?? {}) as any,
      status: "draft",
    }).select("*").single();
    if (error) { toast.error(error.message); return null; }
    await fetchAll();
    return data as unknown as Proposal;
  };

  const update = async (id: string, patch: Partial<Proposal>) => {
    const { error } = await supabase.from("proposals").update(patch as any).eq("id", id);
    if (error) { toast.error(error.message); return false; }
    setItems((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } as Proposal : p)));
    return true;
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("proposals").delete().eq("id", id);
    if (error) toast.error(error.message);
    else setItems((prev) => prev.filter((p) => p.id !== id));
  };

  const generateAI = async (input: {
    client_name: string; client_company?: string; service_type: string;
    scope?: string[]; pricing?: ProposalPricing; language?: string; extra_notes?: string;
    template?: string;
  }) => {
    const { data, error } = await supabase.functions.invoke("generate-proposal", { body: input });
    if (error) { toast.error(error.message); return null; }
    if ((data as any)?.error) { toast.error((data as any).error); return null; }
    return (data as any).content as ProposalContent;
  };

  return { items, loading, workspaceId, create, update, remove, generateAI, refetch: fetchAll };
}
