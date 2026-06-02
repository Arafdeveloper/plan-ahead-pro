import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SALES_METRICS, DEFAULT_SALES_METRIC_KEYS } from "@/lib/sales-metrics";
import { useLanguage } from "@/contexts/LanguageContext";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  selectedKeys: string[];
  onSave: (keys: string[]) => void;
}

export function SalesMetricsEditor({ open, onOpenChange, selectedKeys, onSave }: Props) {
  const { t } = useLanguage();
  const [local, setLocal] = useState<string[]>(selectedKeys);

  useEffect(() => { if (open) setLocal(selectedKeys); }, [open, selectedKeys]);

  const toggle = (key: string) => {
    setLocal(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]);
  };

  const handleSave = () => {
    const ordered = SALES_METRICS.map(m => m.key).filter(k => local.includes(k));
    onSave(ordered.length > 0 ? ordered : DEFAULT_SALES_METRIC_KEYS);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Customize Metrics</DialogTitle>
          <DialogDescription>Select which metrics to display on the Sales tab.</DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh] pr-3">
          <div className="space-y-2">
            {SALES_METRICS.map(m => (
              <label
                key={m.key}
                className="flex items-center gap-3 rounded-lg border border-border p-3 cursor-pointer hover:bg-muted/50 transition-colors"
              >
                <Checkbox
                  checked={local.includes(m.key)}
                  onCheckedChange={() => toggle(m.key)}
                />
                <m.icon className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">{m.labelOverride ?? t(m.labelKey as any)}</span>
              </label>
            ))}
          </div>
        </ScrollArea>
        <DialogFooter>
          <Button variant="outline" onClick={() => setLocal(DEFAULT_SALES_METRIC_KEYS)}>Reset</Button>
          <Button onClick={handleSave} disabled={local.length === 0}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
