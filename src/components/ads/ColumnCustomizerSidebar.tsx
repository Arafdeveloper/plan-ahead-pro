import { useState, useMemo } from "react";
import { X, Search, GripVertical, Lock, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ALL_COLUMNS, DEFAULT_COLUMN_KEYS, getCategories, type AdColumnDef } from "@/lib/ad-columns";
import { cn } from "@/lib/utils";

interface ColumnCustomizerSidebarProps {
  open: boolean;
  onClose: () => void;
  selectedKeys: string[];
  onApply: (keys: string[]) => void;
}

export function ColumnCustomizerSidebar({ open, onClose, selectedKeys, onApply }: ColumnCustomizerSidebarProps) {
  const [localKeys, setLocalKeys] = useState<string[]>(selectedKeys);
  const [search, setSearch] = useState("");

  // Reset local state when opened
  useState(() => {
    setLocalKeys(selectedKeys);
  });

  const categories = getCategories();
  const selectedColumns = localKeys.map(k => ALL_COLUMNS.find(c => c.key === k)).filter(Boolean) as AdColumnDef[];
  const availableColumns = ALL_COLUMNS.filter(c => c.category !== 'default' && !localKeys.includes(c.key));

  const filteredAvailable = useMemo(() => {
    if (!search) return availableColumns;
    const q = search.toLowerCase();
    return availableColumns.filter(c => c.label.toLowerCase().includes(q) || c.category.toLowerCase().includes(q));
  }, [availableColumns, search]);

  const groupedAvailable = useMemo(() => {
    const groups: Record<string, AdColumnDef[]> = {};
    for (const col of filteredAvailable) {
      if (!groups[col.category]) groups[col.category] = [];
      groups[col.category].push(col);
    }
    return groups;
  }, [filteredAvailable]);

  const toggleColumn = (key: string) => {
    if (localKeys.includes(key)) {
      const col = ALL_COLUMNS.find(c => c.key === key);
      if (col?.locked) return;
      setLocalKeys(prev => prev.filter(k => k !== key));
    } else {
      setLocalKeys(prev => [...prev, key]);
    }
  };

  const removeColumn = (key: string) => {
    const col = ALL_COLUMNS.find(c => c.key === key);
    if (col?.locked) return;
    setLocalKeys(prev => prev.filter(k => k !== key));
  };

  const moveColumn = (fromIdx: number, direction: 'up' | 'down') => {
    const newKeys = [...localKeys];
    const toIdx = direction === 'up' ? fromIdx - 1 : fromIdx + 1;
    if (toIdx < 0 || toIdx >= newKeys.length) return;
    // Don't move past locked columns
    const fromCol = ALL_COLUMNS.find(c => c.key === newKeys[fromIdx]);
    const toCol = ALL_COLUMNS.find(c => c.key === newKeys[toIdx]);
    if (fromCol?.locked || toCol?.locked) return;
    [newKeys[fromIdx], newKeys[toIdx]] = [newKeys[toIdx], newKeys[fromIdx]];
    setLocalKeys(newKeys);
  };

  const handleReset = () => setLocalKeys([...DEFAULT_COLUMN_KEYS]);
  const handleApply = () => { onApply(localKeys); onClose(); };

  if (!open) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-80 bg-card border-l border-border shadow-xl flex flex-col animate-in slide-in-from-right-full duration-200">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <h3 className="font-semibold text-sm">Customize Columns</h3>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Search */}
      <div className="p-3 border-b border-border">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Search metrics..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-8 h-8 text-xs"
          />
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-3 space-y-4">
          {/* Selected columns */}
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
              Selected ({selectedColumns.length})
            </p>
            <div className="space-y-1">
              {selectedColumns.map((col, idx) => (
                <div key={col.key} className="flex items-center gap-1.5 px-2 py-1.5 rounded-md bg-muted/50 group text-xs">
                  <GripVertical className="h-3 w-3 text-muted-foreground shrink-0 cursor-grab" />
                  <span className="flex-1 truncate">{col.label}</span>
                  {col.locked ? (
                    <Lock className="h-3 w-3 text-muted-foreground shrink-0" />
                  ) : (
                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => moveColumn(idx, 'up')} className="p-0.5 hover:bg-muted rounded text-muted-foreground hover:text-foreground" title="Move up">↑</button>
                      <button onClick={() => moveColumn(idx, 'down')} className="p-0.5 hover:bg-muted rounded text-muted-foreground hover:text-foreground" title="Move down">↓</button>
                      <button onClick={() => removeColumn(col.key)} className="p-0.5 hover:bg-destructive/10 rounded text-muted-foreground hover:text-destructive" title="Remove">
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Available metrics by category */}
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Available Metrics</p>
            {Object.entries(groupedAvailable).map(([category, cols]) => (
              <div key={category} className="mb-3">
                <p className="text-xs font-medium text-foreground mb-1.5 flex items-center gap-1">
                  <span className="text-muted-foreground">▼</span> {category}
                </p>
                <div className="space-y-0.5 pl-2">
                  {cols.map(col => (
                    <label
                      key={col.key}
                      className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-muted/50 cursor-pointer text-xs"
                    >
                      <Checkbox
                        checked={localKeys.includes(col.key)}
                        onCheckedChange={() => toggleColumn(col.key)}
                        className="h-3.5 w-3.5"
                      />
                      <span>{col.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </ScrollArea>

      {/* Footer */}
      <div className="p-3 border-t border-border flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={handleReset} className="text-xs gap-1">
          <RotateCcw className="h-3 w-3" /> Reset
        </Button>
        <Button size="sm" onClick={handleApply} className="flex-1 text-xs bg-primary">
          Apply
        </Button>
      </div>
    </div>
  );
}
