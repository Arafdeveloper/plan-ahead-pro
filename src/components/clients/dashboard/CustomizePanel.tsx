import { DndContext, closestCenter, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import type { WidgetPref } from "@/hooks/useDashboardPrefs";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  layout: WidgetPref[];
  labels: Record<string, string>;
  onChange: (next: WidgetPref[]) => void;
  onReset: () => void;
}

function Row({ item, label, onToggle }: { item: WidgetPref; label: string; onToggle: (v: boolean) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: item.id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className="flex items-center gap-3 rounded-md border border-border bg-card px-3 py-2.5"
    >
      <button {...attributes} {...listeners} className="cursor-grab text-muted-foreground" aria-label="Drag to reorder">
        <GripVertical className="h-4 w-4" />
      </button>
      <span className="flex-1 text-sm text-foreground">{label}</span>
      <Switch checked={item.visible} onCheckedChange={onToggle} />
    </div>
  );
}

export function CustomizePanel({ open, onOpenChange, layout, labels, onChange, onReset }: Props) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = layout.findIndex((l) => l.id === e.active.id);
    const to = layout.findIndex((l) => l.id === e.over!.id);
    onChange(arrayMove(layout, from, to));
  };
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col sm:max-w-sm">
        <SheetHeader>
          <SheetTitle>Customize dashboard</SheetTitle>
          <SheetDescription>Drag to reorder, switch off what you don't need. Saved to your account.</SheetDescription>
        </SheetHeader>
        <p className="mt-6 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Widgets</p>
        <div className="mt-2 flex-1 space-y-2 overflow-y-auto">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={layout.map((l) => l.id)} strategy={verticalListSortingStrategy}>
              {layout.map((item) => (
                <Row
                  key={item.id}
                  item={item}
                  label={labels[item.id] ?? item.id}
                  onToggle={(v) => onChange(layout.map((l) => (l.id === item.id ? { ...l, visible: v } : l)))}
                />
              ))}
            </SortableContext>
          </DndContext>
        </div>
        <Button variant="ghost" className="mt-4 justify-start gap-2" onClick={onReset}>
          <RotateCcw className="h-4 w-4" /> Reset to default
        </Button>
      </SheetContent>
    </Sheet>
  );
}
