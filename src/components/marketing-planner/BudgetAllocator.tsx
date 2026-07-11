import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from "recharts";

const COLORS = ["hsl(var(--primary))", "hsl(263 70% 65%)", "hsl(190 80% 55%)", "hsl(150 60% 50%)", "hsl(40 90% 60%)", "hsl(340 75% 60%)", "hsl(220 70% 60%)"];

interface Props {
  availableChannels: string[];
  defaultBudget?: number;
  loading: boolean;
  allocation: any;
  onAllocate: (input: { budget: number; goal: string; risk: string; selected: string[] }) => void;
  onSave: () => void;
}

export function BudgetAllocator({ availableChannels, defaultBudget, loading, allocation, onAllocate, onSave }: Props) {
  const [budget, setBudget] = useState<number>(defaultBudget || 1000);
  const [goal, setGoal] = useState("Balanced Growth");
  const [risk, setRisk] = useState("Moderate");
  const [selected, setSelected] = useState<string[]>(availableChannels.slice(0, 4));
  const [overrides, setOverrides] = useState<Record<string, number>>({});

  useEffect(() => { setOverrides({}); }, [allocation]);

  const toggle = (n: string) => setSelected(s => s.includes(n) ? s.filter(x => x !== n) : [...s, n]);

  const displayed = useMemo(() => {
    if (!allocation?.allocations) return [];
    return allocation.allocations.map((a: any) => ({
      ...a,
      amount: overrides[a.channel] ?? a.amount,
      percentage: Math.round(((overrides[a.channel] ?? a.amount) / (allocation.totalBudget || budget)) * 100),
    }));
  }, [allocation, overrides, budget]);

  return (
    <div className="space-y-4">
      <Card className="p-6 bg-card border-border">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label className="text-xs text-muted-foreground">Total Monthly Budget</Label>
            <div className="relative mt-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
              <Input type="number" value={budget} onChange={e => setBudget(Number(e.target.value))} className="pl-7" />
            </div>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Budget Goal</Label>
            <Select value={goal} onValueChange={setGoal}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Maximize ROAS">Maximize ROAS</SelectItem>
                <SelectItem value="Maximize Reach">Maximize Reach</SelectItem>
                <SelectItem value="Balanced Growth">Balanced Growth</SelectItem>
                <SelectItem value="Brand Building">Brand Building</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-2">
            <Label className="text-xs text-muted-foreground">Risk Tolerance</Label>
            <Select value={risk} onValueChange={setRisk}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Conservative">Conservative</SelectItem>
                <SelectItem value="Moderate">Moderate</SelectItem>
                <SelectItem value="Aggressive">Aggressive</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-2">
            <Label className="text-xs text-muted-foreground mb-2 block">Selected Channels ({selected.length})</Label>
            <div className="flex flex-wrap gap-2">
              {(availableChannels.length ? availableChannels : ["Facebook/Instagram Ads","Google Search Ads","Email Marketing"]).map(n => (
                <Badge key={n} onClick={() => toggle(n)}
                  variant={selected.includes(n) ? "default" : "outline"}
                  className="cursor-pointer">{n}</Badge>
              ))}
            </div>
          </div>
        </div>
        <Button
          onClick={() => onAllocate({ budget, goal, risk, selected })}
          disabled={loading || !selected.length}
          className="mt-4 bg-primary text-primary-foreground hover:bg-primary/90">
          {loading ? "🤖 Allocating budget…" : "Allocate Budget"}
        </Button>
      </Card>

      {allocation && (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="p-6 bg-card border-border">
              <h3 className="font-semibold mb-3">Budget Distribution</h3>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={displayed} dataKey="amount" nameKey="channel" innerRadius={60} outerRadius={100}>
                    {displayed.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: any, _n, p: any) => [`$${v} (${p.payload.percentage}%)`, p.payload.channel]} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </Card>

            <Card className="p-6 bg-card border-border">
              <h3 className="font-semibold mb-3">ROI Projection</h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={displayed}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="channel" hide />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="amount" name="Investment" fill="hsl(var(--muted-foreground))" />
                  <Bar dataKey="expectedReturn" name="Expected Return" fill="hsl(var(--primary))" />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {displayed.map((a: any, i: number) => (
              <Card key={a.channel} className="p-5 bg-card border-border">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h4 className="font-semibold text-sm">{a.channel}</h4>
                    <Badge variant="outline" className="text-[10px] mt-1">{a.phase}</Badge>
                  </div>
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                </div>
                <p className="text-3xl font-bold text-primary">${a.amount}</p>
                <p className="text-xs text-muted-foreground">{a.percentage}% of total · ${a.dailyBudget?.toFixed(2)}/day</p>
                <div className="mt-3 space-y-1 text-xs">
                  <div className="flex justify-between"><span className="text-muted-foreground">ROAS</span><span>{a.expectedROAS}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Return</span><span className="text-green-500">${a.expectedReturn}</span></div>
                </div>
                <div className="mt-3">
                  <Label className="text-[10px] text-muted-foreground">Adjust: ${overrides[a.channel] ?? a.amount}</Label>
                  <Slider min={0} max={budget} step={10}
                    value={[overrides[a.channel] ?? a.amount]}
                    onValueChange={v => setOverrides(o => ({ ...o, [a.channel]: v[0] }))}
                    className="mt-2" />
                </div>
                <div className="mt-3 text-[11px] text-muted-foreground">
                  {a.kpis?.map((k: string, j: number) => <div key={j}>• {k}</div>)}
                </div>
              </Card>
            ))}
          </div>

          {allocation.phaseStrategy && (
            <div className="grid gap-4 md:grid-cols-3">
              {[
                { label: "Week 1-2: Testing", text: allocation.phaseStrategy.week1_2 },
                { label: "Week 3-4: Optimization", text: allocation.phaseStrategy.week3_4 },
                { label: "Month 2+: Scaling", text: allocation.phaseStrategy.month2 },
              ].map((p, i) => (
                <Card key={i} className="p-5 bg-card border-border">
                  <Badge className="mb-2 bg-primary/20 text-primary border-primary/30">{p.label}</Badge>
                  <p className="text-sm text-muted-foreground">{p.text}</p>
                </Card>
              ))}
            </div>
          )}

          <Card className="p-6 bg-gradient-to-br from-primary/20 to-primary/5 border-primary/30">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <Stat label="Total Budget" value={`$${allocation.totalBudget}`} />
              <Stat label="Expected Return" value={`$${allocation.totalExpectedReturn}`} />
              <Stat label="Overall ROAS" value={allocation.overallROAS} />
              <Stat label="Break-even" value={allocation.breakEvenPoint} />
              <Stat label="Confidence" value={`${allocation.confidenceScore ?? "—"}%`} />
            </div>
            {allocation.recommendation && <p className="text-sm mt-4">{allocation.recommendation}</p>}
            <div className="flex gap-2 mt-4">
              <Button onClick={onSave} className="bg-primary text-primary-foreground hover:bg-primary/90">Save Plan</Button>
              <Button variant="outline" onClick={() => onAllocate({ budget, goal, risk, selected })}>Recalculate</Button>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: any }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-lg font-bold text-primary">{value}</p>
    </div>
  );
}
