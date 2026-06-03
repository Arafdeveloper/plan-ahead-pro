import { useState, useEffect } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RULE_METRICS, CAMPAIGN_TYPES } from "@/lib/rule-engine";
import { SIGNAL_COLORS } from "@/lib/ad-signals";
import { cn } from "@/lib/utils";

export interface GroupedRuleData {
  name: string;
  campaign_type: string;
  metric: string;
  operator_excellent: string;
  value_excellent: number | "";
  operator_positive: string;
  value_positive: number | "";
  operator_warning: string;
  value_warning: number | "";
  operator_critical: string;
  value_critical: number | "";
}

interface RuleBuilderModalProps {
  open: boolean;
  onClose: () => void;
  onSaveGrouped: (data: GroupedRuleData) => Promise<void>;
  editingGroup?: GroupedRuleData | null;
}

function getMetricLabel(metric: string): string {
  for (const group of RULE_METRICS) {
    const item = group.items.find(i => i.value === metric);
    if (item) return item.label;
  }
  return metric;
}

function getMetricUnit(metric: string): string {
  for (const group of RULE_METRICS) {
    const item = group.items.find(i => i.value === metric);
    if (item?.unit) return item.unit;
  }
  return "";
}

export function RuleBuilderModal({ open, onClose, onSaveGrouped, editingGroup }: RuleBuilderModalProps) {
  const [name, setName] = useState("");
  const [campaignType, setCampaignType] = useState("all");
  const [metric, setMetric] = useState("roas");
  const [opExcellent, setOpExcellent] = useState(">");
  const [valExcellent, setValExcellent] = useState<number | "">("");
  const [opPositive, setOpPositive] = useState(">");
  const [valPositive, setValPositive] = useState<number | "">("");
  const [opWarning, setOpWarning] = useState(">");
  const [valWarning, setValWarning] = useState<number | "">("");
  const [opCritical, setOpCritical] = useState("<");
  const [valCritical, setValCritical] = useState<number | "">("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingGroup) {
      setName(editingGroup.name);
      setCampaignType(editingGroup.campaign_type);
      setMetric(editingGroup.metric);
      setOpExcellent(editingGroup.operator_excellent || ">");
      setValExcellent(editingGroup.value_excellent ?? "");
      setOpPositive(editingGroup.operator_positive);
      setValPositive(editingGroup.value_positive);
      setOpWarning(editingGroup.operator_warning);
      setValWarning(editingGroup.value_warning);
      setOpCritical(editingGroup.operator_critical);
      setValCritical(editingGroup.value_critical);
    } else {
      setName("");
      setCampaignType("all");
      setMetric("roas");
      setOpExcellent(">");
      setValExcellent("");
      setOpPositive(">");
      setValPositive("");
      setOpWarning(">");
      setValWarning("");
      setOpCritical("<");
      setValCritical("");
    }
  }, [editingGroup, open]);

  const unit = getMetricUnit(metric);

  const handleSave = async () => {
    if (!name.trim()) return;
    if (valExcellent === "" && valPositive === "" && valWarning === "" && valCritical === "") return;
    setSaving(true);
    try {
      await onSaveGrouped({
        name: name.trim(),
        campaign_type: campaignType,
        metric,
        operator_excellent: opExcellent,
        value_excellent: valExcellent,
        operator_positive: opPositive,
        value_positive: valPositive,
        operator_warning: opWarning,
        value_warning: valWarning,
        operator_critical: opCritical,
        value_critical: valCritical,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const hasValue = valExcellent !== "" || valPositive !== "" || valWarning !== "" || valCritical !== "";

  const OPERATORS = [
    { value: ">", label: ">" },
    { value: "<", label: "<" },
    { value: ">=", label: ">=" },
    { value: "<=", label: "<=" },
    { value: "=", label: "=" },
  ];

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editingGroup ? "Edit Rule" : "New Signal Rule"}</DialogTitle>
          <DialogDescription>Set thresholds for one metric — positive, warning & critical.</DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* Rule Name */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Rule Name</Label>
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. CPL Monitor" />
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

          {/* Metric */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Metric</Label>
            <Select value={metric} onValueChange={setMetric}>
              <SelectTrigger><SelectValue /></SelectTrigger>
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
          </div>

          {/* Thresholds */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Thresholds</Label>
            <p className="text-[11px] text-muted-foreground">Set value for each signal level (leave empty to skip)</p>
            <div className="space-y-2 mt-2">
              {/* Excellent */}
              <div className="flex items-center gap-2 p-2 rounded-lg border border-border bg-background">
                <span className={cn("inline-flex items-center gap-0.5 rounded-full px-1.5 py-px shrink-0", SIGNAL_COLORS.excellent.bg, SIGNAL_COLORS.excellent.text)} style={{ fontSize: "10px", fontWeight: 600 }}>
                  {SIGNAL_COLORS.excellent.dot} Excellent
                </span>
                <span className="text-xs text-muted-foreground">IF {getMetricLabel(metric)}</span>
                <Select value={opExcellent} onValueChange={setOpExcellent}>
                  <SelectTrigger className="w-[60px] text-xs h-8"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {OPERATORS.map(op => <SelectItem key={op.value} value={op.value} className="text-xs">{op.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                <div className="relative flex-1 min-w-[70px]">
                  <Input
                    type="number"
                    value={valExcellent}
                    onChange={e => setValExcellent(e.target.value === "" ? "" : Number(e.target.value))}
                    className="text-xs h-8 pr-6"
                    placeholder="—"
                  />
                  {unit && <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">{unit}</span>}
                </div>
              </div>

              {/* Positive */}
              <div className="flex items-center gap-2 p-2 rounded-lg border border-border bg-background">

                <span className={cn("inline-flex items-center gap-0.5 rounded-full px-1.5 py-px shrink-0", SIGNAL_COLORS.positive.bg, SIGNAL_COLORS.positive.text)} style={{ fontSize: "10px", fontWeight: 600 }}>
                  {SIGNAL_COLORS.positive.dot} Scale
                </span>
                <span className="text-xs text-muted-foreground">IF {getMetricLabel(metric)}</span>
                <Select value={opPositive} onValueChange={setOpPositive}>
                  <SelectTrigger className="w-[60px] text-xs h-8"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {OPERATORS.map(op => <SelectItem key={op.value} value={op.value} className="text-xs">{op.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                <div className="relative flex-1 min-w-[70px]">
                  <Input
                    type="number"
                    value={valPositive}
                    onChange={e => setValPositive(e.target.value === "" ? "" : Number(e.target.value))}
                    className="text-xs h-8 pr-6"
                    placeholder="—"
                  />
                  {unit && <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">{unit}</span>}
                </div>
              </div>

              {/* Warning */}
              <div className="flex items-center gap-2 p-2 rounded-lg border border-border bg-background">
                <span className={cn("inline-flex items-center gap-0.5 rounded-full px-1.5 py-px shrink-0", SIGNAL_COLORS.warning.bg, SIGNAL_COLORS.warning.text)} style={{ fontSize: "10px", fontWeight: 600 }}>
                  {SIGNAL_COLORS.warning.dot} Review
                </span>
                <span className="text-xs text-muted-foreground">IF {getMetricLabel(metric)}</span>
                <Select value={opWarning} onValueChange={setOpWarning}>
                  <SelectTrigger className="w-[60px] text-xs h-8"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {OPERATORS.map(op => <SelectItem key={op.value} value={op.value} className="text-xs">{op.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                <div className="relative flex-1 min-w-[70px]">
                  <Input
                    type="number"
                    value={valWarning}
                    onChange={e => setValWarning(e.target.value === "" ? "" : Number(e.target.value))}
                    className="text-xs h-8 pr-6"
                    placeholder="—"
                  />
                  {unit && <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">{unit}</span>}
                </div>
              </div>

              {/* Critical */}
              <div className="flex items-center gap-2 p-2 rounded-lg border border-border bg-background">
                <span className={cn("inline-flex items-center gap-0.5 rounded-full px-1.5 py-px shrink-0", SIGNAL_COLORS.critical.bg, SIGNAL_COLORS.critical.text)} style={{ fontSize: "10px", fontWeight: 600 }}>
                  {SIGNAL_COLORS.critical.dot} Pause
                </span>
                <span className="text-xs text-muted-foreground">IF {getMetricLabel(metric)}</span>
                <Select value={opCritical} onValueChange={setOpCritical}>
                  <SelectTrigger className="w-[60px] text-xs h-8"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {OPERATORS.map(op => <SelectItem key={op.value} value={op.value} className="text-xs">{op.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                <div className="relative flex-1 min-w-[70px]">
                  <Input
                    type="number"
                    value={valCritical}
                    onChange={e => setValCritical(e.target.value === "" ? "" : Number(e.target.value))}
                    className="text-xs h-8 pr-6"
                    placeholder="—"
                  />
                  {unit && <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">{unit}</span>}
                </div>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" onClick={handleSave} disabled={saving || !name.trim() || !hasValue}>
            {saving ? "Saving..." : editingGroup ? "Update Rule" : "Create Rule"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
