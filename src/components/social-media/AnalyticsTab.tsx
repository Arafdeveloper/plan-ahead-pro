import { useMemo } from "react";
import { Facebook, Instagram, Linkedin, TrendingUp } from "lucide-react";
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { cn } from "@/lib/utils";

// Deterministic mock generator so numbers don't jitter each render
function seed(n: number) {
  let s = n;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

const PLATFORMS = [
  { key: "facebook", label: "Facebook", Icon: Facebook, color: "hsl(var(--brand-fb))", followers: 12480, growth: 4.2, engagement: 3.1, seed: 1 },
  { key: "instagram", label: "Instagram", Icon: Instagram, color: "hsl(var(--brand-ig-to))", followers: 8920, growth: 6.8, engagement: 5.4, seed: 2 },
  { key: "linkedin", label: "LinkedIn", Icon: Linkedin, color: "hsl(var(--brand-li))", followers: 3210, growth: 2.1, engagement: 2.7, seed: 3 },
];

function makeTrend(s: number, base: number) {
  const r = seed(s);
  return Array.from({ length: 30 }, (_, i) => ({
    d: i + 1,
    v: Math.round(base * (0.7 + r() * 0.6) + i * base * 0.01),
  }));
}

function makeHeatmap(s: number) {
  const r = seed(s * 7);
  return Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => r()));
}

export function AnalyticsTab() {
  const cards = useMemo(() => PLATFORMS.map(p => ({
    ...p,
    trend: makeTrend(p.seed, 3200),
    heatmap: makeHeatmap(p.seed),
  })), []);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        {cards.map(c => (
          <div key={c.key} className="rounded-xl border border-border bg-card p-4">
            <div className="mb-3 flex items-center gap-2">
              <c.Icon className="h-4 w-4" style={{ color: c.color }} />
              <div className="font-display text-sm font-semibold text-foreground">{c.label}</div>
              <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
                <TrendingUp className="h-3 w-3" />+{c.growth}%
              </span>
            </div>
            <div className="mb-3 grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="font-display text-xl font-bold tabular-nums text-foreground">{c.followers.toLocaleString()}</div>
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Followers</div>
              </div>
              <div>
                <div className="font-display text-xl font-bold tabular-nums text-foreground">{(c.followers * 3.2 / 1000).toFixed(1)}k</div>
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Reach /wk</div>
              </div>
              <div>
                <div className="font-display text-xl font-bold tabular-nums text-foreground">{c.engagement}%</div>
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Engagement</div>
              </div>
            </div>
            <div className="h-24 w-full">
              <ResponsiveContainer>
                <LineChart data={c.trend}>
                  <Line type="monotone" dataKey="v" stroke={c.color} strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 rounded-md bg-muted/50 p-2 text-xs">
              <div className="text-muted-foreground">Top post</div>
              <div className="line-clamp-2 text-foreground">"How our team ships faster with AI — a 30-day retrospective." · 1.2k likes</div>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-border bg-card p-4">
        <div className="mb-3 font-display text-sm font-semibold text-foreground">Reach trend — last 30 days</div>
        <div className="h-64 w-full">
          <ResponsiveContainer>
            <LineChart data={cards[0].trend.map((_, i) => ({
              d: i + 1,
              fb: cards[0].trend[i].v,
              ig: cards[1].trend[i].v,
              li: cards[2].trend[i].v,
            }))}>
              <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" />
              <XAxis dataKey="d" stroke="hsl(var(--muted-foreground))" fontSize={11} />
              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} />
              <Tooltip contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
              <Line type="monotone" dataKey="fb" stroke="hsl(var(--brand-fb))" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="ig" stroke="hsl(var(--brand-ig-to))" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="li" stroke="hsl(var(--brand-li))" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-4">
        <div className="mb-3 font-display text-sm font-semibold text-foreground">Best posting time — heatmap</div>
        <div className="overflow-x-auto">
          <div className="inline-block min-w-full">
            <div className="mb-1 grid grid-cols-[60px_repeat(24,minmax(18px,1fr))] gap-px text-[10px] text-muted-foreground">
              <div />
              {Array.from({ length: 24 }, (_, h) => <div key={h} className="text-center">{h}</div>)}
            </div>
            {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map((day, di) => (
              <div key={day} className="mb-px grid grid-cols-[60px_repeat(24,minmax(18px,1fr))] gap-px">
                <div className="pr-1 text-right text-[10px] text-muted-foreground">{day}</div>
                {cards[0].heatmap[di].map((v, hi) => (
                  <div
                    key={hi}
                    className={cn("h-5 rounded-sm")}
                    style={{ background: `hsl(var(--brand-purple) / ${(0.1 + v * 0.85).toFixed(2)})` }}
                    title={`${day} ${hi}:00 — ${(v * 100).toFixed(0)}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
