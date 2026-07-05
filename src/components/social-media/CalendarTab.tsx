import { useMemo, useState } from "react";
import { addMonths, endOfMonth, format, isSameDay, isSameMonth, isToday, startOfMonth, startOfWeek, endOfWeek, addDays } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { ScheduledPost } from "@/hooks/useScheduledPosts";

const PLATFORM_DOT: Record<string, string> = {
  facebook: "bg-brand-fb",
  instagram: "bg-gradient-to-br from-[hsl(var(--brand-ig-from))] to-[hsl(var(--brand-ig-to))]",
  linkedin: "bg-brand-li",
};

interface Props {
  posts: ScheduledPost[];
  onReschedule: (id: string, iso: string) => Promise<void>;
}

export function CalendarTab({ posts, onReschedule }: Props) {
  const [cursor, setCursor] = useState(new Date());
  const [selected, setSelected] = useState<Date | null>(null);

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor), { weekStartsOn: 0 });
    const end = endOfWeek(endOfMonth(cursor), { weekStartsOn: 0 });
    const arr: Date[] = [];
    for (let d = start; d <= end; d = addDays(d, 1)) arr.push(d);
    return arr;
  }, [cursor]);

  const postsFor = (d: Date) => posts.filter(p => p.scheduled_at && isSameDay(new Date(p.scheduled_at), d));

  const onDropDay = (e: React.DragEvent, d: Date) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain");
    if (!id) return;
    const src = posts.find(p => p.id === id);
    if (!src?.scheduled_at) return;
    const orig = new Date(src.scheduled_at);
    const next = new Date(d);
    next.setHours(orig.getHours(), orig.getMinutes(), 0, 0);
    onReschedule(id, next.toISOString());
  };

  const selectedPosts = selected ? postsFor(selected) : [];

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-display text-lg font-bold text-foreground">{format(cursor, "MMMM yyyy")}</h3>
        <div className="flex items-center gap-1">
          <Button size="icon" variant="ghost" onClick={() => setCursor(addMonths(cursor, -1))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button size="sm" variant="outline" onClick={() => setCursor(new Date())}>Today</Button>
          <Button size="icon" variant="ghost" onClick={() => setCursor(addMonths(cursor, 1))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-border bg-border">
        {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d => (
          <div key={d} className="bg-muted px-2 py-1 text-center text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{d}</div>
        ))}
        {days.map(d => {
          const dayPosts = postsFor(d);
          const inMonth = isSameMonth(d, cursor);
          const today = isToday(d);
          return (
            <div
              key={d.toISOString()}
              onDragOver={e => e.preventDefault()}
              onDrop={e => onDropDay(e, d)}
              onClick={() => setSelected(d)}
              className={cn(
                "relative min-h-[92px] cursor-pointer bg-card p-1.5 text-xs transition-colors hover:bg-accent",
                !inMonth && "opacity-40",
                today && "ring-2 ring-brand-purple ring-inset"
              )}
            >
              <div className={cn("mb-1 inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-medium",
                today ? "bg-brand-purple text-white" : "text-foreground"
              )}>
                {format(d, "d")}
              </div>
              <div className="space-y-1">
                {dayPosts.slice(0, 3).map(p => (
                  <div
                    key={p.id}
                    draggable
                    onDragStart={e => e.dataTransfer.setData("text/plain", p.id)}
                    className="flex items-center gap-1 truncate rounded bg-muted px-1 py-0.5"
                  >
                    {p.platforms.slice(0, 3).map(pl => (
                      <span key={pl} className={cn("h-2 w-2 shrink-0 rounded-full", PLATFORM_DOT[pl])} />
                    ))}
                    <span className="truncate text-[10px] text-foreground">{p.content || "(no content)"}</span>
                  </div>
                ))}
                {dayPosts.length > 3 && (
                  <div className="text-[10px] text-muted-foreground">+{dayPosts.length - 3} more</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Sheet open={!!selected} onOpenChange={o => !o && setSelected(null)}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{selected && format(selected, "PPPP")}</SheetTitle>
          </SheetHeader>
          <div className="mt-4 space-y-3">
            {selectedPosts.length === 0 && <div className="text-sm text-muted-foreground">No posts scheduled.</div>}
            {selectedPosts.map(p => (
              <div key={p.id} className="rounded-lg border border-border bg-muted/40 p-3">
                <div className="mb-1 flex items-center gap-2 text-xs text-muted-foreground">
                  {p.scheduled_at && format(new Date(p.scheduled_at), "p")}
                  <div className="ml-auto flex gap-1">
                    {p.platforms.map(pl => (
                      <span key={pl} className={cn("h-2 w-2 rounded-full", PLATFORM_DOT[pl])} />
                    ))}
                  </div>
                </div>
                <div className="whitespace-pre-wrap text-sm text-foreground">{p.content}</div>
              </div>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
