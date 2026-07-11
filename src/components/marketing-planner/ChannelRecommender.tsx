import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sparkles, Plus, Check } from "lucide-react";

interface Props {
  channels: any[];
  loading: boolean;
  onGenerate: () => void;
  selected: string[];
  onToggleSelect: (name: string) => void;
}

export function ChannelRecommender({ channels, loading, onGenerate, selected, onToggleSelect }: Props) {
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("priority");

  const list = useMemo(() => {
    let l = [...channels];
    if (filter === "high") l = l.filter(c => c.fitScore >= 80);
    if (filter === "easy") l = l.filter(c => c.difficulty === "Easy");
    if (filter === "quick") l = l.filter(c => /week|day/i.test(c.timeToResults || ""));
    if (sort === "roas") l.sort((a,b) => parseFloat(String(b.expectedROAS)) - parseFloat(String(a.expectedROAS)));
    else if (sort === "difficulty") {
      const rank: any = { Easy: 1, Medium: 2, Hard: 3 };
      l.sort((a,b) => rank[a.difficulty] - rank[b.difficulty]);
    } else l.sort((a,b) => a.priority - b.priority);
    return l;
  }, [channels, filter, sort]);

  if (!channels.length && !loading) {
    return (
      <Card className="p-8 bg-card border-border text-center">
        <Sparkles className="h-10 w-10 mx-auto text-primary mb-3" />
        <h3 className="text-lg font-semibold mb-2">Get AI Channel Recommendations</h3>
        <p className="text-sm text-muted-foreground mb-4">We'll rank the best channels for your business based on the analyzer data.</p>
        <Button onClick={onGenerate} className="bg-primary text-primary-foreground hover:bg-primary/90">
          Generate Recommendations
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Show All</SelectItem>
            <SelectItem value="high">High Fit (&gt;80%)</SelectItem>
            <SelectItem value="easy">Easy to Start</SelectItem>
            <SelectItem value="quick">Quick Results</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="priority">By Priority</SelectItem>
            <SelectItem value="roas">By ROAS</SelectItem>
            <SelectItem value="difficulty">By Difficulty</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" size="sm" onClick={onGenerate} disabled={loading}>
          {loading ? "Regenerating…" : "Regenerate"}
        </Button>
      </div>

      {loading && <Card className="p-6 bg-card border-border text-center text-muted-foreground">🤖 Ranking channels…</Card>}

      <div className="grid gap-4 md:grid-cols-2">
        {list.map(c => {
          const isTop3 = c.priority <= 3;
          const isSel = selected.includes(c.name);
          const fitColor = c.fitScore >= 80 ? "text-green-500" : c.fitScore >= 60 ? "text-yellow-500" : "text-destructive";
          return (
            <Card key={c.name} className={`p-5 bg-card border-border ${isTop3 ? "border-primary/60 ring-1 ring-primary/30" : ""}`}>
              {isTop3 && <Badge className="mb-2 bg-primary/20 text-primary border-primary/30">RECOMMENDED</Badge>}
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">#{c.priority}</Badge>
                    <h3 className="font-semibold">{c.name}</h3>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{c.bestFor}</p>
                </div>
                <Button size="sm" variant={isSel ? "default" : "outline"} onClick={() => onToggleSelect(c.name)}>
                  {isSel ? <><Check className="h-3 w-3 mr-1" /> Added</> : <><Plus className="h-3 w-3 mr-1" /> Add to Plan</>}
                </Button>
              </div>

              <div className="mb-3">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-foreground">Fit Score</span>
                  <span className={fitColor}>{c.fitScore}%</span>
                </div>
                <Progress value={c.fitScore} className="h-1.5" />
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs mb-3">
                <div><p className="text-muted-foreground">ROAS</p><p className="font-medium">{c.expectedROAS}</p></div>
                <div><p className="text-muted-foreground">Time</p><p className="font-medium">{c.timeToResults}</p></div>
                <div><p className="text-muted-foreground">Difficulty</p>
                  <Badge variant="outline" className="text-[10px] px-1 py-0">{c.difficulty}</Badge>
                </div>
              </div>

              <p className="text-xs text-muted-foreground mb-3">{c.reasoning}</p>

              <div className="grid grid-cols-2 gap-2 text-xs mb-2">
                <div>
                  <p className="font-medium text-green-500">Pros</p>
                  <ul className="list-disc pl-4 text-muted-foreground">{c.pros?.map((p: string, i: number) => <li key={i}>{p}</li>)}</ul>
                </div>
                <div>
                  <p className="font-medium text-destructive">Cons</p>
                  <ul className="list-disc pl-4 text-muted-foreground">{c.cons?.map((p: string, i: number) => <li key={i}>{p}</li>)}</ul>
                </div>
              </div>

              <div className="text-xs bg-muted/30 rounded p-2 mt-3">
                <span className="text-primary font-medium">💡 Quick start: </span>{c.quickStartTip}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
