import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { SignalRule } from "@/lib/rule-engine";
import type { GroupedRuleData } from "@/components/signals/RuleBuilderModal";

const SIGNAL_DEFAULTS: Record<string, { badge: string; priority: number; tooltip: (metric: string, op: string, val: number) => string }> = {
  excellent: { badge: "Excellent", priority: 15, tooltip: (m, op, v) => `${m} is ${op} ${v} — excellent performance.` },
  positive:  { badge: "Scale",     priority: 25, tooltip: (m, op, v) => `${m} is ${op} ${v} — strong performance. Consider scaling.` },
  warning:   { badge: "Review",    priority: 50, tooltip: (m, op, v) => `${m} is ${op} ${v} — needs attention. Review and optimize.` },
  critical:  { badge: "Pause",     priority: 100,tooltip: (m, op, v) => `${m} is ${op} ${v} — critical threshold. Consider pausing.` },
};

const CELLCOLOR_DEFAULTS: Record<string, { badge: string; priority: number; tooltip: (metric: string, op: string, val: number) => string }> = {
  excellent: { badge: "Excellent", priority: 15, tooltip: (m, op, v) => `${m} ${op} ${v} — Excellent` },
  positive:  { badge: "Good",      priority: 25, tooltip: (m, op, v) => `${m} ${op} ${v} — Good` },
  warning:   { badge: "Average",   priority: 50, tooltip: (m, op, v) => `${m} ${op} ${v} — Average` },
  critical:  { badge: "Bad",       priority: 100,tooltip: (m, op, v) => `${m} ${op} ${v} — Bad` },
};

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

  const createGroupedRule = async (data: GroupedRuleData, kind: "badge" | "cellcolor" = "badge") => {
    if (!workspaceId) return;
    const { data: { user } } = await supabase.auth.getUser();
    const groupId = crypto.randomUUID();

    const levels = [
      { type: "excellent", op: data.operator_excellent, val: data.value_excellent },
      { type: "positive", op: data.operator_positive, val: data.value_positive },
      { type: "warning", op: data.operator_warning, val: data.value_warning },
      { type: "critical", op: data.operator_critical, val: data.value_critical },
    ].filter(l => l.val !== "" && l.val !== undefined);

    for (const level of levels) {
      const defaults = (kind === "cellcolor" ? CELLCOLOR_DEFAULTS : SIGNAL_DEFAULTS)[level.type];
      const { error } = await supabase.from("signal_rules").insert({
        workspace_id: workspaceId,
        name: data.name,
        campaign_type: data.campaign_type,
        conditions: [{ metric: data.metric, operator: level.op, value: level.val }] as any,
        signal_type: level.type,
        badge_label: defaults.badge,
        tooltip_message: defaults.tooltip(data.metric, level.op, Number(level.val)),
        is_active: true,
        priority: defaults.priority,
        created_by: user?.id,
        rule_group: groupId,
        kind,
      } as any);
      if (error) console.error("signal_rules insert error", error);
    }

    await fetchRules();
  };

  const createCellColorRule = (data: GroupedRuleData) => createGroupedRule(data, "cellcolor");

  const updateGroupedRule = async (groupId: string, data: GroupedRuleData) => {
    const existing = rules.filter(r => (r as any).rule_group === groupId);
    const kind: "badge" | "cellcolor" = (existing[0] as any)?.kind === "cellcolor" ? "cellcolor" : "badge";
    for (const rule of existing) {
      await supabase.from("signal_rules").delete().eq("id", rule.id);
    }
    await createGroupedRule(data, kind);
  };

  const deleteRule = async (id: string) => {
    await supabase.from("signal_rules").delete().eq("id", id);
  };

  const toggleRule = async (id: string, is_active: boolean) => {
    await supabase.from("signal_rules").update({ is_active }).eq("id", id);
    setRules(prev => prev.map(r => r.id === id ? { ...r, is_active } : r));
  };

  return { rules, loading, fetchRules, createGroupedRule, createCellColorRule, updateGroupedRule, deleteRule, toggleRule };
}
