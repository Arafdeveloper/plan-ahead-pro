import { useState, useMemo, useEffect } from "react";
import { X, Search, GripVertical, Lock, RotateCcw, Save, Trash2, Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ALL_COLUMNS, DEFAULT_COLUMN_KEYS, getAllColumns, type AdColumnDef } from "@/lib/ad-columns";
import { cn } from "@/lib/utils";
import type { SavedPreset } from "@/hooks/useColumnPresets";
import type { CustomMetric } from "@/hooks/useCustomMetrics";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ColumnCustomizerSidebarProps {
  open: boolean;
  onClose: () => void;
  selectedKeys: string[];
  onApply: (keys: string[]) => void;
  allPresets?: SavedPreset[];
  activePresetName?: string;
  onSelectPreset?: (preset: SavedPreset) => void;
  onSavePreset?: (name: string, keys: string[]) => void;
  onDeletePreset?: (presetId: string) => void;
  customMetrics?: CustomMetric[];
  onCreateCustomMetric?: (m: Omit<CustomMetric, "id">) => string;
  onDeleteCustomMetric?: (id: string) => void;
}

function SortableColumnItem({
  col,
  onRemove,
}: {
  col: AdColumnDef;
  onRemove: (key: string) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: col.key, disabled: !!col.locked });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-1.5 px-2 py-1.5 rounded-md bg-muted/50 group text-xs",
        isDragging && "shadow-md z-50"
      )}
    >
      <GripVertical
        className={cn("h-3 w-3 shrink-0", col.locked ? "text-muted-foreground/30" : "text-muted-foreground cursor-grab")}
        {...(col.locked ? {} : { ...attributes, ...listeners })}
      />
      <span className="flex-1 truncate">{col.label}</span>
      {col.locked ? (
        <Lock className="h-3 w-3 text-muted-foreground shrink-0" />
      ) : (
        <button
          onClick={() => onRemove(col.key)}
          className="p-0.5 hover:bg-destructive/10 rounded text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
          title="Remove"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}

export function ColumnCustomizerSidebar({
  open,
  onClose,
  selectedKeys,
  onApply,
  allPresets = [],
  activePresetName = "Default",
  onSelectPreset,
  onSavePreset,
  onDeletePreset,
  customMetrics = [],
  onCreateCustomMetric,
  onDeleteCustomMetric,
}: ColumnCustomizerSidebarProps) {
  const [localKeys, setLocalKeys] = useState<string[]>(selectedKeys);
  const [search, setSearch] = useState("");
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [savePresetName, setSavePresetName] = useState("");

  // Create custom metric dialog state
  const [showCreateCustom, setShowCreateCustom] = useState(false);
  const [cmName, setCmName] = useState("");
  const [cmA, setCmA] = useState<string>("spend");
  const [cmOp, setCmOp] = useState<"+" | "-" | "*" | "/">("/");
  const [cmB, setCmB] = useState<string>("clicks");
  const [cmFormat, setCmFormat] = useState<"number" | "currency" | "percent">("number");

  // Sync when opened
  useEffect(() => {
    if (open) setLocalKeys(selectedKeys);
  }, [open, selectedKeys]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const allCols = getAllColumns();
  const selectedColumns = localKeys.map(k => allCols.find(c => c.key === k)).filter(Boolean) as AdColumnDef[];
  const availableColumns = allCols.filter(c => c.category !== 'default' && !localKeys.includes(c.key));

  // Numeric columns eligible as operands for custom formulas
  const operandOptions = useMemo(
    () => allCols.filter(c =>
      !c.isCustom &&
      ['number', 'currency', 'percent', 'roas', 'action', 'action_value', 'cost_per_action'].includes(c.format)
    ),
    [allCols]
  );

  const filteredAvailable = useMemo(() => {
    if (!search) return availableColumns;
    const q = search.toLowerCase();
    return availableColumns.filter(c => c.label.toLowerCase().includes(q) || c.category.toLowerCase().includes(q));
  }, [availableColumns, search]);

  const groupedAvailable = useMemo(() => {
    // category -> subcategory -> columns
    const groups: Record<string, Record<string, AdColumnDef[]>> = {};
    for (const col of filteredAvailable) {
      const sub = col.subcategory || 'General';
      if (!groups[col.category]) groups[col.category] = {};
      if (!groups[col.category][sub]) groups[col.category][sub] = [];
      groups[col.category][sub].push(col);
    }
    return groups;
  }, [filteredAvailable]);

  const toggleColumn = (key: string) => {
    if (localKeys.includes(key)) {
      const col = allCols.find(c => c.key === key);
      if (col?.locked) return;
      setLocalKeys(prev => prev.filter(k => k !== key));
    } else {
      setLocalKeys(prev => [...prev, key]);
    }
  };

  const removeColumn = (key: string) => {
    const col = allCols.find(c => c.key === key);
    if (col?.locked) return;
    setLocalKeys(prev => prev.filter(k => k !== key));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = localKeys.indexOf(active.id as string);
    const newIndex = localKeys.indexOf(over.id as string);

    const activeCol = allCols.find(c => c.key === active.id);
    const overCol = allCols.find(c => c.key === over.id);
    if (activeCol?.locked || overCol?.locked) return;

    setLocalKeys(prev => arrayMove(prev, oldIndex, newIndex));
  };

  const handleReset = () => setLocalKeys([...DEFAULT_COLUMN_KEYS]);
  const handleApply = () => { onApply(localKeys); onClose(); };

  const handleSavePreset = () => {
    if (!savePresetName.trim()) return;
    onSavePreset?.(savePresetName.trim(), localKeys);
    setShowSaveDialog(false);
    setSavePresetName("");
  };

  const handleCreateCustom = () => {
    if (!cmName.trim() || !cmA || !cmB || !onCreateCustomMetric) return;
    const newKey = onCreateCustomMetric({
      name: cmName.trim(), a: cmA, op: cmOp, b: cmB, outputFormat: cmFormat,
    });
    // Auto-add to visible columns
    setLocalKeys(prev => prev.includes(newKey) ? prev : [...prev, newKey]);
    setShowCreateCustom(false);
    setCmName("");
  };

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-y-0 right-0 z-50 w-80 bg-card border-l border-border shadow-xl flex flex-col animate-in slide-in-from-right-full duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h3 className="font-semibold text-sm">Customize Columns</h3>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Presets */}
        {allPresets.length > 0 && (
          <div className="p-3 border-b border-border">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Presets</p>
            <div className="flex flex-wrap gap-1.5">
              {allPresets.map(preset => (
                <div key={preset.id} className="flex items-center gap-0.5">
                  <button
                    onClick={() => {
                      onSelectPreset?.(preset);
                      setLocalKeys(preset.columns);
                    }}
                    className={cn(
                      "text-xs px-2.5 py-1 rounded-full border transition-colors",
                      activePresetName === preset.name
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card text-muted-foreground border-border hover:bg-muted hover:text-foreground"
                    )}
                  >
                    {preset.name}
                  </button>
                  {!preset.isBuiltIn && (
                    <button
                      onClick={() => onDeletePreset?.(preset.id)}
                      className="p-0.5 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                      title="Delete preset"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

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
            {/* Selected columns with drag & drop */}
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
                Selected ({selectedColumns.length})
              </p>
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={localKeys} strategy={verticalListSortingStrategy}>
                  <div className="space-y-1">
                    {selectedColumns.map(col => (
                      <SortableColumnItem key={col.key} col={col} onRemove={removeColumn} />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            </div>

            {/* Custom Metrics */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                  <Sparkles className="h-3 w-3" /> Custom Metrics
                </p>
                {onCreateCustomMetric && (
                  <button
                    onClick={() => setShowCreateCustom(true)}
                    className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
                  >
                    <Plus className="h-3 w-3" /> Create
                  </button>
                )}
              </div>
              {customMetrics.length === 0 ? (
                <p className="text-[11px] text-muted-foreground pl-1 mb-2">
                  Build your own by combining two metrics (e.g. Revenue ÷ Purchases).
                </p>
              ) : (
                <div className="space-y-0.5 pl-1 mb-2">
                  {customMetrics.map(m => {
                    const key = `custom_${m.id}`;
                    return (
                      <div key={m.id} className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-muted/50 text-xs group">
                        <Checkbox
                          checked={localKeys.includes(key)}
                          onCheckedChange={() => toggleColumn(key)}
                          className="h-3.5 w-3.5"
                        />
                        <span className="flex-1 truncate">{m.name}</span>
                        <span className="text-[10px] text-muted-foreground">{m.a} {m.op} {m.b}</span>
                        {onDeleteCustomMetric && (
                          <button
                            onClick={() => {
                              onDeleteCustomMetric(m.id);
                              setLocalKeys(prev => prev.filter(k => k !== key));
                            }}
                            className="p-0.5 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity"
                            title="Delete custom metric"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Available metrics by category */}
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Available Metrics</p>
              {Object.entries(groupedAvailable).filter(([cat]) => cat !== 'Custom Metrics').map(([category, subs]) => (
                <div key={category} className="mb-3">
                  <p className="text-xs font-medium text-foreground mb-1.5 flex items-center gap-1">
                    <span className="text-muted-foreground">▼</span> {category}
                  </p>
                  {Object.entries(subs).map(([sub, cols]) => (
                    <div key={sub} className="mb-2 pl-2">
                      {sub !== 'General' && (
                        <p className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">{sub}</p>
                      )}
                      <div className="space-y-0.5 pl-1">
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
              ))}
            </div>
          </div>
        </ScrollArea>

        {/* Footer */}
        <div className="p-3 border-t border-border flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleReset} className="text-xs gap-1">
            <RotateCcw className="h-3 w-3" /> Reset
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => { setSavePresetName(""); setShowSaveDialog(true); }}
            className="text-xs gap-1"
          >
            <Save className="h-3 w-3" /> Save
          </Button>
          <Button size="sm" onClick={handleApply} className="flex-1 text-xs bg-primary">
            Apply
          </Button>
        </div>
      </div>

      {/* Save Preset Dialog */}
      <Dialog open={showSaveDialog} onOpenChange={setShowSaveDialog}>
        <DialogContent className="sm:max-w-sm z-[60]">
          <DialogHeader>
            <DialogTitle className="text-sm">Save Column Preset</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            <Input
              placeholder="Preset name (e.g. My Sales View)"
              value={savePresetName}
              onChange={e => setSavePresetName(e.target.value)}
              className="text-sm"
              onKeyDown={e => e.key === "Enter" && handleSavePreset()}
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowSaveDialog(false)}>Cancel</Button>
              <Button size="sm" onClick={handleSavePreset} disabled={!savePresetName.trim()}>Save Preset</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Create Custom Metric Dialog */}
      <Dialog open={showCreateCustom} onOpenChange={setShowCreateCustom}>
        <DialogContent className="sm:max-w-md z-[60]">
          <DialogHeader>
            <DialogTitle className="text-sm">Create Custom Metric</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            <div>
              <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">Name</label>
              <Input
                placeholder="e.g. Revenue per Purchase"
                value={cmName}
                onChange={e => setCmName(e.target.value)}
                className="text-sm mt-1"
                autoFocus
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">Formula</label>
              <div className="grid grid-cols-[1fr_auto_1fr] gap-2 mt-1">
                <Select value={cmA} onValueChange={setCmA}>
                  <SelectTrigger className="text-xs h-9"><SelectValue /></SelectTrigger>
                  <SelectContent className="max-h-64 z-[70]">
                    {operandOptions.map(c => (
                      <SelectItem key={c.key} value={c.key} className="text-xs">{c.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={cmOp} onValueChange={(v) => setCmOp(v as any)}>
                  <SelectTrigger className="text-xs h-9 w-16"><SelectValue /></SelectTrigger>
                  <SelectContent className="z-[70]">
                    <SelectItem value="+">+</SelectItem>
                    <SelectItem value="-">−</SelectItem>
                    <SelectItem value="*">×</SelectItem>
                    <SelectItem value="/">÷</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={cmB} onValueChange={setCmB}>
                  <SelectTrigger className="text-xs h-9"><SelectValue /></SelectTrigger>
                  <SelectContent className="max-h-64 z-[70]">
                    {operandOptions.map(c => (
                      <SelectItem key={c.key} value={c.key} className="text-xs">{c.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <label className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">Format</label>
              <Select value={cmFormat} onValueChange={(v) => setCmFormat(v as any)}>
                <SelectTrigger className="text-xs h-9 mt-1"><SelectValue /></SelectTrigger>
                <SelectContent className="z-[70]">
                  <SelectItem value="number">Number</SelectItem>
                  <SelectItem value="currency">Currency ($)</SelectItem>
                  <SelectItem value="percent">Percent (×100)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" size="sm" onClick={() => setShowCreateCustom(false)}>Cancel</Button>
              <Button size="sm" onClick={handleCreateCustom} disabled={!cmName.trim()}>Create</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
