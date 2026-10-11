import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspaceId } from "@/hooks/useWorkspaceId";

export interface ClientRecord {
  id: string;
  workspace_id: string;
  name: string;
  is_pinned?: boolean;
  color: string;
  business_type: string | null;
  industry: string | null;
  logo_url: string | null;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  website_url: string | null;
  services: string[];
  monthly_value: number;
  contract_start: string | null;
  contract_end: string | null;
  assigned_members: string[];
  status: string;
  health_score: number;
  currency: string;
  notes: string | null;
  source?: string | null;
  source_detail?: string | null;
  platforms?: string[];
  onboarding_started_at?: string | null;
  last_activity_at: string;
  created_at: string;
}

export type ClientInput = Partial<Omit<ClientRecord, "id" | "workspace_id" | "created_at">> & {
  name: string;
};

const PALETTE = ["#7c6ff7", "#22c55e", "#f59e0b", "#ef4444", "#06b6d4", "#ec4899"];

export function useClients() {
  const { workspaceId, loading: wsLoading } = useWorkspaceId();
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!workspaceId) return;
    const { data } = await supabase
      .from("clients")
      .select("*")
      .eq("workspace_id", workspaceId)
      .is("deleted_at", null)
      .order("is_pinned", { ascending: false })
      .order("position", { ascending: true });
    setClients((data ?? []) as unknown as ClientRecord[]);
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

  const addClient = useCallback(
    async (input: ClientInput) => {
      if (!workspaceId) return { error: new Error("No workspace") };
      const { data: auth } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from("clients")
        .insert({
          ...input,
          workspace_id: workspaceId,
          color: input.color ?? PALETTE[clients.length % PALETTE.length],
          position: clients.length,
          onboarding_started_at: input.status === "onboarding" ? new Date().toISOString() : null,
          created_by: auth.user?.id ?? null,
        } as never)
        .select()
        .single();
      if (!error) await load();
      return { error, data: data as unknown as ClientRecord | null };
    },
    [workspaceId, clients.length, load]
  );

  const updateClient = useCallback(
    async (id: string, patch: Partial<ClientRecord>) => {
      const { error } = await supabase.from("clients").update(patch as never).eq("id", id);
      if (!error) await load();
      return { error };
    },
    [load]
  );

  const removeClient = useCallback(
    async (id: string) => {
      const { error } = await supabase
        .from("clients")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", id);
      if (!error) await load();
      return { error };
    },
    [load]
  );

  return { workspaceId, clients, loading, reload: load, addClient, updateClient, removeClient };
}

export function useClient(id?: string) {
  const { workspaceId } = useWorkspaceId();
  const [client, setClient] = useState<ClientRecord | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!id) return;
    const { data } = await supabase.from("clients").select("*").eq("id", id).maybeSingle();
    setClient((data as unknown as ClientRecord) ?? null);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const update = useCallback(
    async (patch: Partial<ClientRecord>) => {
      if (!id) return { error: new Error("No client") };
      const { error } = await supabase.from("clients").update(patch as never).eq("id", id);
      if (!error) await load();
      return { error };
    },
    [id, load]
  );

  return { workspaceId, client, loading, reload: load, update };
}
