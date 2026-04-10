import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useSignalRules } from "@/hooks/useSignalRules";
import { RuleBuilderModal } from "@/components/signals/RuleBuilderModal";
import { SIGNAL_COLORS, type SignalLevel } from "@/lib/ad-signals";
import { CAMPAIGN_TYPES, type SignalRule } from "@/lib/rule-engine";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Loader2, Plus, Pencil, Trash2, Zap } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export default function SignalRules() {
  const { user } = useAuth();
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

  const { rules, loading, createRule, updateRule, deleteRule, toggleRule } = useSignalRules(workspaceId);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<SignalRule | null>(null);

  const handleNew = () => { setEditingRule(null); setModalOpen(true); };
  const handleEdit = (rule: SignalRule) => { setEditingRule(rule); setModalOpen(true); };

  const handleSave = async (rule: Omit<SignalRule, "id" | "workspace_id">) => {
    if (editingRule) {
      await updateRule(editingRule.id, rule);
      toast({ title: "Rule updated" });
    } else {
      await createRule(rule);
      toast({ title: "Rule created" });
    }
  };

  const handleDelete = async (id: string) => {
    await deleteRule(id);
    toast({ title: "Rule deleted" });
  };

  if (loadingWs || loading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  }

  const getCampaignLabel = (type: string) => CAMPAIGN_TYPES.find(t => t.value === type)?.label || type;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Zap className="h-5 w-5 text-primary" /> Signal Rules
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Create custom IF → THEN rules for campaign signals.
          </p>
        </div>
        <Button size="sm" onClick={handleNew}>
          <Plus className="h-4 w-4 mr-1" /> New Rule
        </Button>
      </div>

      {rules.length === 0 ? (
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
          {rules.map(rule => {
            const colors = SIGNAL_COLORS[rule.signal_type as SignalLevel] || SIGNAL_COLORS.none;
            const conditions = (rule.conditions as any[]).filter(c => !c.logic);
            const conditionText = conditions.map(c => `${c.metric} ${c.operator} ${c.value}`).join(" & ");

            return (
              <Card key={rule.id} className={cn("transition-opacity", !rule.is_active && "opacity-50")}>
                <CardContent className="flex items-center justify-between py-3 px-4">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <Switch
                      checked={rule.is_active}
                      onCheckedChange={v => toggleRule(rule.id, v)}
                      className="shrink-0 data-[state=checked]:bg-primary"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm truncate">{rule.name}</span>
                        <span
                          className={cn("inline-flex items-center gap-0.5 rounded-full px-1.5 py-px shrink-0", colors.bg, colors.text)}
                          style={{ fontSize: "10px", fontWeight: 600 }}
                        >
                          {colors.dot} {rule.badge_label}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-muted-foreground font-mono">IF {conditionText}</span>
                        <span className="text-[10px] text-muted-foreground">• {getCampaignLabel(rule.campaign_type)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0 ml-2">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(rule)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDelete(rule.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <RuleBuilderModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        editingRule={editingRule}
      />
    </div>
  );
}
