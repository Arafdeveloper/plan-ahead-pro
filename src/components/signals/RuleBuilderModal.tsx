import { useState, useEffect } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Plus, Trash2 } from "lucide-react";
import { RULE_METRICS, RULE_OPERATORS, CAMPAIGN_TYPES, type ConditionEntry, type RuleCondition, type SignalRule } from "@/lib/rule-engine";
import { SIGNAL_COLORS, type SignalLevel } from "@/lib/ad-signals";
import { cn } from "@/lib/utils";

interface RuleBuilderModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (rule: Omit<SignalRule, "id" | "workspace_id">) => Promise<void>;
  editingRule?: SignalRule | null;
}

const DEFAULT_CONDITION: RuleCondition = { metric: "spend", operator: ">", value: 0 };

function getMetricUnit(metric: string): string {
  for (const group of RULE_METRICS) {
    const item = group.items.find(i => i.value === metric);
    if (item?.unit) return item.unit;
  }
  return "";
}

export function RuleBuilderModal({ open, onClose, onSave, editingRule }: RuleBuilderModalProps) {
  const [name, setName] = useState("");
  const [campaignType, setCampaignType] = useState("all");
  const [conditions, setConditions] = useState<ConditionEntry[]>([{ ...DEFAULT_CONDITION }]);
  const [signalType, setSignalType] = useState<SignalLevel>("warning");
  const [badgeLabel, setBadgeLabel] = useState("Review");
  const [tooltipMessage, setTooltipMessage] = useState("");
  const [priority, setPriority] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingRule) {
      setName(editingRule.name);
      setCampaignType(editingRule.campaign_type);
      setConditions(editingRule.conditions.length > 0 ? [...editingRule.conditions] : [{ ...DEFAULT_CONDITION }]);
      setSignalType(editingRule.signal_type);
      setBadgeLabel(editingRule.badge_label);
      setTooltipMessage(editingRule.tooltip_message || "");
      setPriority(editingRule.priority);
    } else {
      setName("");
      setCampaignType("all");
      setConditions([{ ...DEFAULT_CONDITION }]);
      setSignalType("warning");
      setBadgeLabel("Review");
      setTooltipMessage("");
      setPriority(0);
    }
  }, [editingRule, open]);

  const metricConditions = conditions.filter((c): c is RuleCondition => !("logic" in c));

  const updateCondition = (idx: number, field: keyof RuleCondition, value: string | number) => {
    let metricIdx = 0;
    const newConditions = [...conditions];
    for (let i = 0; i < newConditions.length; i++) {
      if (!("logic" in newConditions[i])) {
        if (metricIdx === idx) {
          const cond = { ...(newConditions[i] as RuleCondition) };
          (cond as any)[field] = value;
          newConditions[i] = cond;
          break;
        }
        metricIdx++;
      }
    }
    setConditions(newConditions);
  };

  const addCondition = () => {
    if (metricConditions.length >= 3) return;
    setConditions([...conditions, { logic: "AND" as const }, { ...DEFAULT_CONDITION }]);
  };

  const removeCondition = (idx: number) => {
    if (metricConditions.length <= 1) return;
    let metricIdx = 0;
    const newConditions: ConditionEntry[] = [];
    for (let i = 0; i < conditions.length; i++) {
      if (!("logic" in conditions[i])) {
        if (metricIdx === idx) {
          // Also remove the preceding logic entry
          if (newConditions.length > 0 && "logic" in newConditions[newConditions.length - 1]) {
            newConditions.pop();
          }
          metricIdx++;
          continue;
        }
        metricIdx++;
      }
      newConditions.push(conditions[i]);
    }
    // Remove leading logic
    if (newConditions.length > 0 && "logic" in newConditions[0]) {
      newConditions.shift();
    }
    setConditions(newConditions);
  };

  const toggleLogic = (logicIdx: number) => {
    let lIdx = 0;
    const newConditions = [...conditions];
    for (let i = 0; i < newConditions.length; i++) {
      if ("logic" in newConditions[i]) {
        if (lIdx === logicIdx) {
          (newConditions[i] as any).logic = (newConditions[i] as any).logic === "AND" ? "OR" : "AND";
          break;
        }
        lIdx++;
      }
    }
    setConditions(newConditions);
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        campaign_type: campaignType,
        conditions,
        signal_type: signalType,
        badge_label: badgeLabel.trim() || "Review",
        tooltip_message: tooltipMessage.trim() || null,
        is_active: editingRule?.is_active ?? true,
        priority,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  let logicIndex = 0;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editingRule ? "Edit Rule" : "New Signal Rule"}</DialogTitle>
          <DialogDescription>Create an IF → THEN rule for campaign signals.</DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* Rule Name */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Rule Name</Label>
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. High CPL Alert" />
          </div>

          {/* Campaign Filter */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Apply to</Label>
            <Select value={campaignType} onValueChange={setCampaignType}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {CAMPAIGN_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {/* Conditions */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">IF (Conditions)</Label>
            <div className="space-y-2">
              {conditions.map((entry, i) => {
                if ("logic" in entry) {
                  const li = logicIndex++;
                  return (
                    <button
                      key={`logic-${i}`}
                      onClick={() => toggleLogic(li)}
                      className="block mx-auto text-xs font-semibold px-3 py-1 rounded-full bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                    >
                      {entry.logic}
                    </button>
                  );
                }

                const metricIdx = conditions.slice(0, i).filter(c => !("logic" in c)).length;
                const unit = getMetricUnit(entry.metric);

                return (
                  <div key={`cond-${i}`} className="flex items-center gap-1.5">
                    <Select value={entry.metric} onValueChange={v => updateCondition(metricIdx, "metric", v)}>
                      <SelectTrigger className="w-[160px] text-xs h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {RULE_METRICS.map(group => (
                          <SelectGroup key={group.group}>
                            <SelectLabel className="text-[10px] uppercase tracking-wide text-muted-foreground">{group.group}</SelectLabel>
                            {group.items.map(item => (
                              <SelectItem key={item.value} value={item.value} className="text-xs">{item.label}</SelectItem>
                            ))}
                          </SelectGroup>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={entry.operator} onValueChange={v => updateCondition(metricIdx, "operator", v)}>
                      <SelectTrigger className="w-[70px] text-xs h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {RULE_OPERATORS.map(op => (
                          <SelectItem key={op.value} value={op.value} className="text-xs">{op.value}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <div className="relative flex-1 min-w-[80px]">
                      <Input
                        type="number"
                        value={entry.value}
                        onChange={e => updateCondition(metricIdx, "value", Number(e.target.value))}
                        className="text-xs h-9 pr-8"
                      />
                      {unit && <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">{unit}</span>}
                    </div>
                    {metricConditions.length > 1 && (
                      <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => removeCondition(metricIdx)}>
                        <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
            {metricConditions.length < 3 && (
              <Button variant="ghost" size="sm" className="text-xs mt-1" onClick={addCondition}>
                <Plus className="h-3 w-3 mr-1" /> Add condition
              </Button>
            )}
          </div>

          {/* Signal Type */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">THEN show signal</Label>
            <RadioGroup value={signalType} onValueChange={v => setSignalType(v as SignalLevel)} className="flex gap-3">
              {(["critical", "warning", "positive"] as const).map(level => (
                <label
                  key={level}
                  className={cn(
                    "flex items-center gap-1.5 rounded-lg border px-3 py-2 cursor-pointer transition-colors",
                    signalType === level ? "border-primary bg-primary/5" : "border-border hover:bg-muted"
                  )}
                >
                  <RadioGroupItem value={level} className="sr-only" />
                  <span className="text-sm">{SIGNAL_COLORS[level].dot}</span>
                  <span className="text-xs font-medium capitalize">{level}</span>
                </label>
              ))}
            </RadioGroup>
          </div>

          {/* Badge Label */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Badge Label (max 12 chars)</Label>
            <div className="flex items-center gap-3">
              <Input
                value={badgeLabel}
                onChange={e => setBadgeLabel(e.target.value.slice(0, 12))}
                className="max-w-[200px] text-xs h-9"
                placeholder="e.g. High CPL"
              />
              <span
                className={cn("inline-flex items-center gap-0.5 rounded-full px-1.5 py-px shrink-0", SIGNAL_COLORS[signalType].bg, SIGNAL_COLORS[signalType].text)}
                style={{ fontSize: "10px", fontWeight: 600 }}
              >
                {SIGNAL_COLORS[signalType].dot} {badgeLabel || "Review"}
              </span>
            </div>
          </div>

          {/* Tooltip */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Tooltip Message (max 100 chars)</Label>
            <Textarea
              value={tooltipMessage}
              onChange={e => setTooltipMessage(e.target.value.slice(0, 100))}
              rows={2}
              className="text-xs resize-none"
              placeholder="e.g. Cost per lead is above your target of 500 BDT."
            />
          </div>

          {/* Priority */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Priority (higher wins)</Label>
            <Input type="number" value={priority} onChange={e => setPriority(Number(e.target.value))} className="max-w-[100px] text-xs h-9" />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" onClick={handleSave} disabled={saving || !name.trim()}>
            {saving ? "Saving..." : editingRule ? "Update Rule" : "Create Rule"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
