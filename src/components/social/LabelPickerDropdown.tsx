import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Check, Plus, Search, Tag } from "lucide-react";

export interface Label {
  id: string;
  name: string;
  color: string;
  icon: string;
}

interface LabelPickerDropdownProps {
  labels: Label[];
  appliedLabelIds: string[];
  onToggle: (labelId: string) => void;
  onCreateNew: () => void;
  children?: React.ReactNode;
}

export function LabelPickerDropdown({
  labels,
  appliedLabelIds,
  onToggle,
  onCreateNew,
  children,
}: LabelPickerDropdownProps) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);

  const filtered = labels.filter((l) =>
    l.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {children || (
          <button className="inline-flex items-center gap-0.5 text-[9px] text-muted-foreground hover:text-foreground transition-colors px-1.5 py-0.5 rounded-full border border-dashed border-muted-foreground/30 hover:border-muted-foreground/60">
            <Tag className="h-2.5 w-2.5" />
            <span>Label</span>
          </button>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-52 p-0" align="start">
        <div className="p-2">
          <div className="relative">
            <Search className="absolute left-2 top-2 h-3 w-3 text-muted-foreground" />
            <Input
              placeholder="Search labels…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-7 text-xs pl-7"
            />
          </div>
        </div>
        <div className="max-h-[200px] overflow-y-auto px-1 pb-1">
          {filtered.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-3">No labels found</p>
          ) : (
            filtered.map((label) => {
              const applied = appliedLabelIds.includes(label.id);
              return (
                <button
                  key={label.id}
                  onClick={() => onToggle(label.id)}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-xs hover:bg-accent transition-colors"
                >
                  <span
                    className="h-3 w-3 rounded-full border shrink-0 flex items-center justify-center text-[8px]"
                    style={{ backgroundColor: `${label.color}20`, borderColor: label.color, color: label.color }}
                  >
                    {applied && <Check className="h-2 w-2" />}
                  </span>
                  <span className="flex items-center gap-1 flex-1 text-left">
                    <span>{label.icon}</span>
                    <span className="text-foreground">{label.name}</span>
                  </span>
                </button>
              );
            })
          )}
        </div>
        <div className="border-t border-border p-1">
          <Button
            variant="ghost"
            size="sm"
            className="w-full h-7 text-xs gap-1 justify-start text-muted-foreground"
            onClick={() => {
              setOpen(false);
              onCreateNew();
            }}
          >
            <Plus className="h-3 w-3" /> Create new label
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
