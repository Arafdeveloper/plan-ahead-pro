import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Calendar as CalIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { PersonalGoal } from "@/hooks/usePersonalGoals";

interface Item {
  id: string;
  scheduled_date: string;
  platform: string;
  content_type: string;
  topic: string;
  hook: string;
  status: string;
}

const platformColor: Record<string, string> = {
  linkedin: "#0077b5", facebook: "#1877f2", instagram: "#e1306c",
  youtube: "#ff0000", twitter: "#1da1f2",
};

export function ContentCalendarView({ goal }: { goal: PersonalGoal }) {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("content_calendar_items").select("*")
        .eq("goal_id", goal.id).order("scheduled_date");
      if (data) setItems(data as any);
    })();
  }, [goal.id]);

  return (
    <Card className="bg-card border-border p-5">
      <div className="flex items-center gap-2 mb-4">
        <CalIcon className="h-4 w-4 text-primary" />
        <h3 className="text-foreground font-semibold">30-Day Content Plan</h3>
        <span className="text-xs text-muted-foreground">({items.length} ideas)</span>
      </div>
      <div className="space-y-2 max-h-[480px] overflow-y-auto pr-2">
        {items.map(it => {
          const color = platformColor[it.platform] ?? "hsl(var(--primary))";
          return (
            <div key={it.id} className="p-3 rounded-lg bg-background border border-border">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] px-1.5 py-0.5 rounded uppercase font-medium"
                  style={{ background: `${color}20`, color }}>{it.platform}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded uppercase text-muted-foreground border border-border">{it.content_type}</span>
                <span className="text-xs text-muted-foreground ml-auto">{new Date(it.scheduled_date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
              </div>
              <div className="text-sm text-foreground font-medium">{it.topic}</div>
              {it.hook && <div className="text-xs text-muted-foreground mt-1 italic">"{it.hook}"</div>}
            </div>
          );
        })}
        {items.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">No content ideas yet.</p>}
      </div>
    </Card>
  );
}
