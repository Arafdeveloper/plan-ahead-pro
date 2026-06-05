import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useSignalRules } from "@/hooks/useSignalRules";
import { RuleBuilderModal, type GroupedRuleData } from "@/components/signals/RuleBuilderModal";
import { SIGNAL_COLORS, type SignalLevel } from "@/lib/ad-signals";
import { CAMPAIGN_TYPES, RULE_METRICS, type SignalRule } from "@/lib/rule-engine";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Plus, Pencil, Trash2, Zap, Calculator, Palette } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { ProfitCalculator } from "@/components/dashboard/ProfitCalculator";
import { useLanguage } from "@/contexts/LanguageContext";

interface RuleGroup {
  groupId: string;
  name: string;
  campaign_type: string;
  metric: string;
  rules: SignalRule[];
  is_active: boolean;
}

function getMetricLabel(metric: string): string {
  for (const group of RULE_METRICS) {
    const item = group.items.find(i => i.value === metric);
    if (item) return item.label;
  }
  return metric;
}

function groupRules(rules: SignalRule[]): RuleGroup[] {
  const grouped = new Map<string, SignalRule[]>();
  const ungrouped: SignalRule[] = [];

  for (const rule of rules) {
    const rg = (rule as any).rule_group;
    if (rg) {
      if (!grouped.has(rg)) grouped.set(rg, []);
      grouped.get(rg)!.push(rule);
    } else {
      ungrouped.push(rule);
    }
  }

  const result: RuleGroup[] = [];

  for (const [groupId, groupRules] of grouped) {
    const first = groupRules[0];
    const conds = (first.conditions as any[]).filter((c: any) => !c.logic);
    const metric = conds[0]?.metric || "spend";
    result.push({
      groupId,
      name: first.name,
      campaign_type: first.campaign_type,
      metric,
      rules: groupRules,
      is_active: groupRules.some(r => r.is_active),
    });
  }

  for (const rule of ungrouped) {
    const conds = (rule.conditions as any[]).filter((c: any) => !c.logic);
    result.push({
      groupId: rule.id,
      name: rule.name,
      campaign_type: rule.campaign_type,
      metric: conds[0]?.metric || "spend",
      rules: [rule],
      is_active: rule.is_active,
    });
  }

  return result;
}

export default function SignalRules() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [loadingWs, setLoadingWs] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("workspace_members")
        .select("workspace_id")
        .eq("user_id", user.id)
        .limit(1);
      setWorkspaceId(data?.[0]?.workspace_id || null);
      setLoadingWs(false);
    })();
  }, [user]);

  const { rules, loading, createGroupedRule, createCellColorRule, updateGroupedRule, deleteRule, toggleRule, fetchRules } = useSignalRules(workspaceId);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<{ data: GroupedRuleData; groupId: string } | null>(null);
  const [colorModalOpen, setColorModalOpen] = useState(false);
  const [editingColorGroup, setEditingColorGroup] = useState<{ data: GroupedRuleData; groupId: string } | null>(null);

  // Split rules: badge vs cell-color
  const badgeRulesList = rules.filter(r => !((r as any).rule_group || "").startsWith("cellcolor:"));
  const cellColorRulesList = rules.filter(r => ((r as any).rule_group || "").startsWith("cellcolor:"));

  const ruleGroups = groupRules(badgeRulesList);
  const colorGroups = groupRules(cellColorRulesList);

  const handleNew = () => { setEditingGroup(null); setModalOpen(true); };
  const handleNewColor = () => { setEditingColorGroup(null); setColorModalOpen(true); };

  const buildEditData = (group: RuleGroup) => {
    const findRule = (type: string) => group.rules.find(r => r.signal_type === type);
    const getCondition = (rule?: SignalRule) => {
      if (!rule) return { operator: ">", value: "" as "" | number };
      const conds = (rule.conditions as any[]).filter((c: any) => !c.logic);
      return { operator: conds[0]?.operator || ">", value: conds[0]?.value ?? "" };
    };
    const excC = getCondition(findRule("excellent"));
    const posC = getCondition(findRule("positive"));
    const warnC = getCondition(findRule("warning"));
    const critC = getCondition(findRule("critical"));
    return {
      name: group.name,
      campaign_type: group.campaign_type,
      metric: group.metric,
      operator_excellent: excC.operator,
      value_excellent: excC.value,
      operator_positive: posC.operator,
      value_positive: posC.value,
      operator_warning: warnC.operator,
      value_warning: warnC.value,
      operator_critical: critC.operator,
      value_critical: critC.value,
    };
  };

  const handleEdit = (group: RuleGroup) => {
    setEditingGroup({ groupId: group.groupId, data: buildEditData(group) });
    setModalOpen(true);
  };

  const handleEditColor = (group: RuleGroup) => {
    setEditingColorGroup({ groupId: group.groupId, data: buildEditData(group) });
    setColorModalOpen(true);
  };


  const handleSaveGrouped = async (data: GroupedRuleData) => {
    if (editingGroup) {
      for (const rule of rules.filter(r => (r as any).rule_group === editingGroup.groupId || r.id === editingGroup.groupId)) {
        await deleteRule(rule.id);
      }
    }
    await createGroupedRule(data);
    toast({ title: editingGroup ? "Rule updated" : "Rule created" });
  };

  const handleSaveColor = async (data: GroupedRuleData) => {
    if (editingColorGroup) {
      for (const rule of rules.filter(r => (r as any).rule_group === editingColorGroup.groupId || r.id === editingColorGroup.groupId)) {
        await deleteRule(rule.id);
      }
    }
    await createCellColorRule(data);
    toast({ title: editingColorGroup ? "Cell color rule updated" : "Cell color rule created" });
  };

  const handleDeleteGroup = async (group: RuleGroup) => {
    for (const rule of group.rules) {
      await deleteRule(rule.id);
    }
    await fetchRules();
    toast({ title: "Rule deleted" });
  };

  const handleToggleGroup = async (group: RuleGroup, active: boolean) => {
    for (const rule of group.rules) {
      await toggleRule(rule.id, active);
    }
  };


  if (loadingWs || loading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  }

  const getCampaignLabel = (type: string) => CAMPAIGN_TYPES.find(t => t.value === type)?.label || type;

  return (
    <div className="space-y-6 max-w-4xl">
      <Tabs defaultValue="rules" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="rules" className="gap-1.5">
            <Zap className="h-4 w-4" /> {t("signalRules") || "Signal Rules"}
          </TabsTrigger>
          <TabsTrigger value="colors" className="gap-1.5">
            <Palette className="h-4 w-4" /> Cell Colors
          </TabsTrigger>
          <TabsTrigger value="profit" className="gap-1.5">
            <Calculator className="h-4 w-4" /> {t("profitCalculator")}
          </TabsTrigger>
        </TabsList>


        <TabsContent value="rules">
          <div className="space-y-6 max-w-3xl">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold flex items-center gap-2">
                  <Zap className="h-5 w-5 text-primary" /> Signal Rules
                </h1>
                <p className="text-sm text-muted-foreground mt-1">
                  Create rules with multiple signal thresholds per metric.
                </p>
              </div>
              <Button size="sm" onClick={handleNew}>
                <Plus className="h-4 w-4 mr-1" /> New Rule
              </Button>
            </div>

            {ruleGroups.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                  <Zap className="h-12 w-12 text-muted-foreground/40 mb-4" />
                  <h3 className="font-medium mb-1">No signal rules yet</h3>
                  <p className="text-sm text-muted-foreground max-w-sm">
                    Create rules to automatically flag campaigns based on performance metrics.
                  </p>
                  <Button size="sm" className="mt-4" onClick={handleNew}>
                    <Plus className="h-4 w-4 mr-1" /> Create First Rule
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2">
                {ruleGroups.map(group => (
                  <Card key={group.groupId} className={cn("transition-opacity", !group.is_active && "opacity-50")}>
                    <CardContent className="py-3 px-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <Switch
                            checked={group.is_active}
                            onCheckedChange={v => handleToggleGroup(group, v)}
                            className="shrink-0 data-[state=checked]:bg-primary"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-sm truncate">{group.name}</span>
                              <span className="text-[10px] text-muted-foreground">• {getCampaignLabel(group.campaign_type)}</span>
                            </div>
                            <div className="text-xs text-muted-foreground mt-0.5">
                              Metric: <span className="font-mono">{getMetricLabel(group.metric)}</span>
                            </div>
                            <div className="flex items-center gap-1.5 mt-1.5">
                              {(["positive", "warning", "critical"] as const).map(level => {
                                const rule = group.rules.find(r => r.signal_type === level);
                                if (!rule) return null;
                                const conds = (rule.conditions as any[]).filter((c: any) => !c.logic);
                                const cond = conds[0];
                                if (!cond) return null;
                                const colors = SIGNAL_COLORS[level];
                                return (
                                  <span
                                    key={level}
                                    className={cn("inline-flex items-center gap-0.5 rounded-full px-1.5 py-px", colors.bg, colors.text)}
                                    style={{ fontSize: "10px", fontWeight: 600 }}
                                  >
                                    {colors.dot} {cond.operator} {cond.value}
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0 ml-2">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(group)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDeleteGroup(group)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="colors">
          <div className="space-y-6 max-w-3xl">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold flex items-center gap-2">
                  <Palette className="h-5 w-5 text-primary" /> Cell Color Rules
                </h1>
                <p className="text-sm text-muted-foreground mt-1">
                  Per-metric thresholds that color individual table cells (Excellent / Scale / Review / Pause).
                </p>
              </div>
              <Button size="sm" onClick={handleNewColor}>
                <Plus className="h-4 w-4 mr-1" /> New Cell Rule
              </Button>
            </div>

            {colorGroups.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                  <Palette className="h-12 w-12 text-muted-foreground/40 mb-4" />
                  <h3 className="font-medium mb-1">No cell color rules yet</h3>
                  <p className="text-sm text-muted-foreground max-w-sm">
                    Add a rule per metric (CPL, ROAS, CTR…) to highlight each cell by performance.
                  </p>
                  <Button size="sm" className="mt-4" onClick={handleNewColor}>
                    <Plus className="h-4 w-4 mr-1" /> Create First Cell Rule
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2">
                {colorGroups.map(group => (
                  <Card key={group.groupId} className={cn("transition-opacity", !group.is_active && "opacity-50")}>
                    <CardContent className="py-3 px-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <Switch
                            checked={group.is_active}
                            onCheckedChange={v => handleToggleGroup(group, v)}
                            className="shrink-0 data-[state=checked]:bg-primary"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-sm truncate">{group.name}</span>
                              <span className="text-[10px] text-muted-foreground">• {getCampaignLabel(group.campaign_type)}</span>
                            </div>
                            <div className="text-xs text-muted-foreground mt-0.5">
                              Metric: <span className="font-mono">{getMetricLabel(group.metric)}</span>
                            </div>
                            <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                              {(["excellent", "positive", "warning", "critical"] as const).map(level => {
                                const rule = group.rules.find(r => r.signal_type === level);
                                if (!rule) return null;
                                const conds = (rule.conditions as any[]).filter((c: any) => !c.logic);
                                const cond = conds[0];
                                if (!cond) return null;
                                const colors = SIGNAL_COLORS[level];
                                return (
                                  <span
                                    key={level}
                                    className={cn("inline-flex items-center gap-0.5 rounded-full px-1.5 py-px", colors.bg, colors.text)}
                                    style={{ fontSize: "10px", fontWeight: 600 }}
                                  >
                                    {colors.dot} {cond.operator} {cond.value}
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0 ml-2">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEditColor(group)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDeleteGroup(group)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="profit">
          <div className="space-y-4">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <Calculator className="h-5 w-5 text-primary" /> {t("profitCalculator")}
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Auto-calculated from orders & ad spend data. Adjust rates below.
              </p>
            </div>
            <ProfitCalculator />
          </div>
        </TabsContent>
      </Tabs>

      <RuleBuilderModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaveGrouped={handleSaveGrouped}
        editingGroup={editingGroup?.data || null}
      />
      <RuleBuilderModal
        open={colorModalOpen}
        onClose={() => setColorModalOpen(false)}
        onSaveGrouped={handleSaveColor}
        editingGroup={editingColorGroup?.data || null}
      />
    </div>
  );
}

