import { Facebook, Instagram, Linkedin, TrendingUp } from "lucide-react";
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { cn } from "@/lib/utils";
import { useWorkspaceId } from "@/hooks/useWorkspaceId";
import { useSocialAnalytics, type PlatformKey } from "@/hooks/useSocialAnalytics";
import { Skeleton } from "@/components/ui/skeleton";

const PLATFORMS: { key: PlatformKey; label: string; Icon: any; color: string }[] = [
  { key: "facebook", label: "Facebook", Icon: Facebook, color: "hsl(var(--brand-fb))" },
  { key: "instagram", label: "Instagram", Icon: Instagram, color: "hsl(var(--brand-ig-to))" },
  { key: "linkedin", label: "LinkedIn", Icon: Linkedin, color: "hsl(var(--brand-li))" },
];

export function AnalyticsTab() {
  const { workspaceId } = useWorkspaceId();
  const { loading, perPlatform, heatmap } = useSocialAnalytics(workspaceId);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 md:grid-cols-3">
          {[0, 1, 2].map(i => <Skeleton key={i} className="h-56 rounded-xl" />)}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  const combinedTrend = perPlatform.facebook.trend.map((_, i) => ({
    d: i + 1,
    fb: perPlatform.facebook.trend[i].v,
    ig: perPlatform.instagram.trend[i].v,
    li: perPlatform.linkedin.trend[i].v,
  }));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        {PLATFORMS.map(({ key, label, Icon, color }) => {
          const m = perPlatform[key];
          const hasData = m.followers > 0 || m.posts30d > 0 || m.messages30d > 0;
          return (
            <div key={key} className="rounded-xl border border-border bg-card p-4">
              <div className="mb-3 flex items-center gap-2">
                <Icon className="h-4 w-4" style={{ color }} />
                <div className="font-display text-sm font-semibold text-foreground">{label}</div>
                {m.growth !== 0 && (
                  <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
                    <TrendingUp className="h-3 w-3" />
                    {m.growth > 0 ? "+" : ""}{m.growth}%
                  </span>
                )}
              </div>

              {!hasData ? (
                <div className="py-6 text-center text-xs text-muted-foreground">
                  Connect {label} to see metrics.
                </div>
              ) : (
                <>
                  <div className="mb-3 grid grid-cols-3 gap-2 text-center">
                    <div>
                      <div className="font-display text-xl font-bold tabular-nums text-foreground">
                        {m.followers.toLocaleString()}
                      </div>
                      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Followers</div>
                    </div>
                    <div>
                      <div className="font-display text-xl font-bold tabular-nums text-foreground">
                        {m.posts30d}
                      </div>
                      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Posts /30d</div>
                    </div>
                    <div>
                      <div className="font-display text-xl font-bold tabular-nums text-foreground">
                        {m.messages30d}
                      </div>
                      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Messages /30d</div>
                    </div>
                  </div>
                  <div className="h-24 w-full">
                    <ResponsiveContainer>
                      <LineChart data={m.trend}>
                        <Line type="monotone" dataKey="v" stroke={color} strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  {m.topPost && (
                    <div className="mt-2 rounded-md bg-muted/50 p-2 text-xs">
                      <div className="text-muted-foreground">Latest post</div>
                      <div className="line-clamp-2 text-foreground">{m.topPost}</div>
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-border bg-card p-4">
        <div className="mb-3 font-display text-sm font-semibold text-foreground">
          Activity trend — last 30 days
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer>
            <LineChart data={combinedTrend}>
              <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" />
              <XAxis dataKey="d" stroke="hsl(var(--muted-foreground))" fontSize={11} />
              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} />
              <Tooltip contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
              <Line type="monotone" dataKey="fb" name="Facebook" stroke="hsl(var(--brand-fb))" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="ig" name="Instagram" stroke="hsl(var(--brand-ig-to))" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="li" name="LinkedIn" stroke="hsl(var(--brand-li))" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-4">
        <div className="mb-3 font-display text-sm font-semibold text-foreground">
          Best posting time — last 90 days activity
        </div>
        <div className="overflow-x-auto">
          <div className="inline-block min-w-full">
            <div className="mb-1 grid grid-cols-[60px_repeat(24,minmax(18px,1fr))] gap-px text-[10px] text-muted-foreground">
              <div />
              {Array.from({ length: 24 }, (_, h) => <div key={h} className="text-center">{h}</div>)}
            </div>
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day, di) => (
              <div key={day} className="mb-px grid grid-cols-[60px_repeat(24,minmax(18px,1fr))] gap-px">
                <div className="pr-1 text-right text-[10px] text-muted-foreground">{day}</div>
                {heatmap[di].map((v, hi) => (
                  <div
                    key={hi}
                    className={cn("h-5 rounded-sm")}
                    style={{ background: `hsl(var(--brand-purple) / ${(0.05 + v * 0.9).toFixed(2)})` }}
                    title={`${day} ${hi}:00 — ${(v * 100).toFixed(0)}%`}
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
