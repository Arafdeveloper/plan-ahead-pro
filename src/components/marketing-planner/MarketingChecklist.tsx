import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown, Search, CheckSquare } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspaceId } from "@/hooks/useWorkspaceId";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { MARKETING_CHECKLIST, slug } from "@/lib/marketing-checklist";

type Filter = "all" | "incomplete" | "complete";

export function MarketingChecklist({ clientId }: { clientId: string | null }) {
  const { workspaceId } = useWorkspaceId();
  const { user } = useAuth();
  const [progress, setProgress] = useState<Record<string, boolean>>({});
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [celebrated, setCelebrated] = useState<Set<string>>(new Set());

  useEffect(() => {
    setProgress({});
    setCelebrated(new Set());
    if (!workspaceId || !clientId) return;
    (async () => {
      const { data } = await supabase
        .from("checklist_progress")
        .select("channel, item_key, is_completed")
        .eq("workspace_id", workspaceId)
        .eq("client_id", clientId);
      const map: Record<string, boolean> = {};
      (data ?? []).forEach((r: any) => { map[`${r.channel}:${r.item_key}`] = !!r.is_completed; });
      setProgress(map);
    })();
  }, [workspaceId, clientId]);

  const toggle = async (channel: string, item: string, next: boolean) => {
    if (!workspaceId || !clientId) return;
    const key = `${channel}:${slug(item)}`;
    setProgress(p => ({ ...p, [key]: next }));
    const { error } = await supabase.from("checklist_progress").upsert({
      workspace_id: workspaceId,
      client_id: clientId,
      user_id: user?.id ?? null,
      channel,
      item_key: slug(item),
      is_completed: next,
      completed_at: next ? new Date().toISOString() : null,
    }, { onConflict: "workspace_id,client_id,channel,item_key" });
    if (error) { toast.error(error.message); setProgress(p => ({ ...p, [key]: !next })); }
  };

  const markSectionComplete = async (section: typeof MARKETING_CHECKLIST[number]) => {
    if (!workspaceId || !clientId) return;
    const rows = section.items.map(item => ({
      workspace_id: workspaceId, client_id: clientId, user_id: user?.id ?? null,
      channel: section.key, item_key: slug(item),
      is_completed: true, completed_at: new Date().toISOString(),
    }));
    const { error } = await supabase.from("checklist_progress").upsert(rows, { onConflict: "workspace_id,client_id,channel,item_key" });
    if (error) return toast.error(error.message);
    setProgress(p => {
      const next = { ...p };
      section.items.forEach(i => { next[`${section.key}:${slug(i)}`] = true; });
      return next;
    });
    toast.success(`${section.title} complete`);
  };

  const stats = useMemo(() => {
    let total = 0, done = 0;
    MARKETING_CHECKLIST.forEach(s => {
      s.items.forEach(i => {
        total++;
        if (progress[`${s.key}:${slug(i)}`]) done++;
      });
    });
    return { total, done, pct: total ? Math.round((done / total) * 100) : 0 };
  }, [progress]);

  // celebrate at 100% section
  useEffect(() => {
    MARKETING_CHECKLIST.forEach(s => {
      const done = s.items.filter(i => progress[`${s.key}:${slug(i)}`]).length;
      if (done === s.items.length && s.items.length > 0 && !celebrated.has(s.key)) {
        setCelebrated(c => new Set(c).add(s.key));
        toast.success(`🎉 ${s.title}: 100% complete!`);
      }
    });
  }, [progress]); // eslint-disable-line

  const q = search.toLowerCase();

  return (
    <div className="space-y-4">
      <Card className="bg-card border-border p-5">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <CheckSquare className="h-5 w-5 text-primary" />
            <h2 className="font-semibold text-foreground">Marketing Readiness</h2>
          </div>
          <div className="text-2xl font-bold text-primary">{stats.pct}%</div>
        </div>
        <Progress value={stats.pct} className="h-2" />
        <div className="text-xs text-muted-foreground mt-2">{stats.done} / {stats.total} items complete</div>
      </Card>

      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="h-4 w-4 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search checklist..." className="pl-8" />
        </div>
        {(["all", "incomplete", "complete"] as Filter[]).map(f => (
          <Button key={f} size="sm" variant={filter === f ? "default" : "outline"} onClick={() => setFilter(f)} className="capitalize">{f}</Button>
        ))}
      </div>

      <div className="space-y-3">
        {MARKETING_CHECKLIST.map(section => {
          const filteredItems = section.items.filter(i => {
            if (q && !i.toLowerCase().includes(q)) return false;
            const done = progress[`${section.key}:${slug(i)}`];
            if (filter === "complete" && !done) return false;
            if (filter === "incomplete" && done) return false;
            return true;
          });
          if (filteredItems.length === 0) return null;
          const doneCount = section.items.filter(i => progress[`${section.key}:${slug(i)}`]).length;
          const pct = Math.round((doneCount / section.items.length) * 100);

          return (
            <Collapsible key={section.key} defaultOpen>
              <Card className="bg-card border-border overflow-hidden">
                <CollapsibleTrigger className="w-full flex items-center gap-3 p-4 hover:bg-accent/30 transition-colors">
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  <div className="flex-1 text-left">
                    <div className="font-semibold text-foreground">{section.title}</div>
                    <div className="text-xs text-muted-foreground">{doneCount} / {section.items.length} ({pct}%)</div>
                  </div>
                  <div className="w-32"><Progress value={pct} className="h-1.5" /></div>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="p-4 pt-0 space-y-2">
                    {filteredItems.map(item => {
                      const key = `${section.key}:${slug(item)}`;
                      const done = !!progress[key];
                      return (
                        <label key={key} className="flex items-center gap-3 p-2 rounded hover:bg-accent/20 cursor-pointer">
                          <Checkbox checked={done} onCheckedChange={v => toggle(section.key, item, !!v)} />
                          <span className={`text-sm ${done ? "text-muted-foreground line-through" : "text-foreground"}`}>{item}</span>
                        </label>
                      );
                    })}
                    <Button size="sm" variant="outline" onClick={() => markSectionComplete(section)} className="mt-2">
                      Mark All Complete
                    </Button>
                  </div>
                </CollapsibleContent>
              </Card>
            </Collapsible>
          );
        })}
      </div>
    </div>
  );
}
