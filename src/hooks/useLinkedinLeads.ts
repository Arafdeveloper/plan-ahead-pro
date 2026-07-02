import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export type LinkedinStatus =
  | "To reach out"
  | "Request Sent"
  | "Connected"
  | "Follow-up Sent"
  | "In Conversation"
  | "Won";

export type Temperature = "Hot" | "Warm" | "Cold";

export interface LinkedinLead {
  id: string;
  workspace_id: string;
  full_name: string;
  avatar_url: string | null;
  linkedin_url: string | null;
  company: string | null;
  position: string | null;
  location: string | null;
  email: string | null;
  notes: string | null;
  status: LinkedinStatus;
  temperature: Temperature;
  follow_up_date: string | null;
  days_in_stage: number;
  created_at: string;
  updated_at: string;
}

export type LeadInput = Partial<Omit<LinkedinLead, "id" | "workspace_id" | "created_at" | "updated_at">> & {
  full_name: string;
};

export function useLinkedinLeads() {
  const { user } = useAuth();
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [leads, setLeads] = useState<LinkedinLead[]>([]);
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
      .from("linkedin_leads")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("updated_at", { ascending: false });
    if (error) toast.error(error.message);
    else setLeads((data ?? []) as LinkedinLead[]);
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const addLead = async (input: LeadInput) => {
    if (!workspaceId) return;
    const { error } = await supabase.from("linkedin_leads").insert({
      workspace_id: workspaceId,
      full_name: input.full_name,
      avatar_url: input.avatar_url ?? null,
      linkedin_url: input.linkedin_url ?? null,
      company: input.company ?? null,
      position: input.position ?? null,
      location: input.location ?? null,
      email: input.email ?? null,
      notes: input.notes ?? null,
      status: (input.status ?? "To reach out") as string,
      temperature: (input.temperature ?? "Warm") as string,
      follow_up_date: input.follow_up_date ?? null,
    });
    if (error) toast.error(error.message);
    else {
      toast.success("Contact added");
      fetchAll();
    }
  };

  const updateLead = async (id: string, patch: Partial<LinkedinLead>) => {
    // Optimistic
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    const { error } = await supabase.from("linkedin_leads").update(patch).eq("id", id);
    if (error) {
      toast.error(error.message);
      fetchAll();
    }
  };

  const deleteLead = async (id: string) => {
    const { error } = await supabase.from("linkedin_leads").delete().eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success("Deleted");
      fetchAll();
    }
  };

  return { workspaceId, leads, loading, addLead, updateLead, deleteLead, refetch: fetchAll };
}
