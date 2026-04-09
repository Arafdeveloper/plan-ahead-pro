import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const PRESET_COLORS = [
  "#16a34a", "#dc2626", "#d97706", "#7c3aed", "#0891b2",
  "#e11d48", "#059669", "#2563eb", "#9333ea", "#ea580c",
  "#0d9488", "#6366f1",
];

const PRESET_ICONS = ["🏷", "✓", "✗", "★", "↻", "⏳", "🔥", "💬", "📌", "🎯", "⚡", "❤️"];

interface CreateLabelModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (name: string, color: string, icon: string) => void;
}

export function CreateLabelModal({ open, onOpenChange, onSave }: CreateLabelModalProps) {
  const [name, setName] = useState("");
  const [color, setColor] = useState("#7c3aed");
  const [icon, setIcon] = useState("🏷");

  const handleSave = () => {
    if (!name.trim()) return;
    onSave(name.trim(), color, icon);
    setName("");
    setColor("#7c3aed");
    setIcon("🏷");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[380px]">
        <DialogHeader>
          <DialogTitle className="text-base">Create New Label</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Label Name</label>
            <Input
              placeholder="e.g. VIP Customer"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-9"
              onKeyDown={(e) => e.key === "Enter" && handleSave()}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Color</label>
            <div className="flex flex-wrap gap-2">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`h-7 w-7 rounded-full border-2 transition-all ${
                    color === c ? "border-foreground scale-110" : "border-transparent"
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Icon</label>
            <div className="flex flex-wrap gap-2">
              {PRESET_ICONS.map((i) => (
                <button
                  key={i}
                  onClick={() => setIcon(i)}
                  className={`h-7 w-7 rounded-md border text-sm flex items-center justify-center transition-all ${
                    icon === i ? "border-primary bg-primary/10" : "border-border hover:bg-accent"
                  }`}
                >
                  {i}
                </button>
              ))}
            </div>
          </div>

          {/* Preview */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Preview</label>
            <div className="flex items-center gap-2 p-2 rounded-md bg-muted/50">
              <span
                className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium"
                style={{
                  backgroundColor: `${color}15`,
                  borderColor: `${color}40`,
                  color: color,
                }}
              >
                <span>{icon}</span>
                <span>{name || "Label"}</span>
              </span>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleSave} disabled={!name.trim()}>
            Create Label
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
