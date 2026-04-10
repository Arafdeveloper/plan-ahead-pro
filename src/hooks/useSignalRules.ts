import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { SignalRule, ConditionEntry } from "@/lib/rule-engine";

export function useSignalRules(workspaceId: string | null) {
  const [rules, setRules] = useState<SignalRule[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRules = useCallback(async () => {
    if (!workspaceId) { setRules([]); setLoading(false); return; }
    setLoading(true);
    const { data } = await supabase
      .from("signal_rules")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("priority", { ascending: false });

    setRules((data || []).map(r => ({
      ...r,
      conditions: (r.conditions as any) || [],
      signal_type: r.signal_type as any,
    })));
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => { fetchRules(); }, [fetchRules]);

  const createRule = async (rule: Omit<SignalRule, "id" | "workspace_id">) => {
    if (!workspaceId) return;
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from("signal_rules").insert({
      workspace_id: workspaceId,
      name: rule.name,
      campaign_type: rule.campaign_type,
      conditions: rule.conditions as any,
      signal_type: rule.signal_type,
      badge_label: rule.badge_label,
      tooltip_message: rule.tooltip_message,
      is_active: rule.is_active,
      priority: rule.priority,
      created_by: user?.id,
    });
    await fetchRules();
  };

  const updateRule = async (id: string, updates: Partial<SignalRule>) => {
    const payload: any = { ...updates };
    if (updates.conditions) payload.conditions = updates.conditions as any;
    delete payload.id;
    delete payload.workspace_id;
    await supabase.from("signal_rules").update(payload).eq("id", id);
    await fetchRules();
  };

  const deleteRule = async (id: string) => {
    await supabase.from("signal_rules").delete().eq("id", id);
    await fetchRules();
  };

  const toggleRule = async (id: string, is_active: boolean) => {
    await supabase.from("signal_rules").update({ is_active }).eq("id", id);
    setRules(prev => prev.map(r => r.id === id ? { ...r, is_active } : r));
  };

  return { rules, loading, fetchRules, createRule, updateRule, deleteRule, toggleRule };
}
