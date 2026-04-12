import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import type { AdMetricsInput } from "@/hooks/useAdOptimizerStore";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  metrics: AdMetricsInput;
  setMetrics: (m: AdMetricsInput) => void;
}

const FIELDS: { key: keyof AdMetricsInput; label: string; suffix: string }[] = [
  { key: "cpm", label: "CPM ($)", suffix: "" },
  { key: "hookRate", label: "Hook Rate", suffix: "%" },
  { key: "holdRate", label: "Hold Rate", suffix: "%" },
  { key: "ctrLink", label: "CTR (Link)", suffix: "%" },
  { key: "frequency", label: "Frequency", suffix: "" },
  { key: "roas", label: "ROAS", suffix: "×" },
];

export function EnterMetricsModal({ open, onOpenChange, metrics, setMetrics }: Props) {
  const handleChange = (key: keyof AdMetricsInput, val: string) => {
    setMetrics({ ...metrics, [key]: parseFloat(val) || 0 });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Enter Your Metrics</DialogTitle>
          <DialogDescription>Input your current ad account metrics to get personalized insights.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4 py-2">
          {FIELDS.map((f) => (
            <div key={f.key}>
              <Label className="text-xs mb-1.5">{f.label}</Label>
              <div className="flex items-center gap-1">
                <Input
                  type="number"
                  step="0.1"
                  value={metrics[f.key]}
                  onChange={(e) => handleChange(f.key, e.target.value)}
                  className="h-9"
                />
                {f.suffix && <span className="text-xs text-muted-foreground">{f.suffix}</span>}
              </div>
            </div>
          ))}
        </div>
        <Button onClick={() => onOpenChange(false)} className="w-full mt-2">Save & Close</Button>
      </DialogContent>
    </Dialog>
  );
}
