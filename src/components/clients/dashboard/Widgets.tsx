import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Activity, Check, ChevronDown, Pencil, Trophy, TrendingUp, UserPlus } from "lucide-react";
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ClientAvatar } from "@/components/clients/ClientAvatar";
import type { ClientRecord } from "@/hooks/useClients";
import { ONBOARDING_STEPS, type OnboardingStep } from "@/hooks/useOnboardingSteps";
import { formatMoney } from "@/lib/client-utils";
import { cn } from "@/lib/utils";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const daysAgo = (d?: string | null) => (d ? Math.max(0, Math.floor((Date.now() - new Date(d).getTime()) / 86400000)) : 0);

/** Client start date (activation) */
const startOf = (c: ClientRecord) => new Date(c.contract_start ?? c.created_at);
/** Client end date, if any */
const endOf = (c: ClientRecord) =>
  c.contract_end ? new Date(c.contract_end) : c.status === "churned" ? new Date(c.last_activity_at) : null;
const activeInMonth = (c: ClientRecord, y: number, m: number) => {
  if (c.status === "onboarding") return false;
  const mStart = new Date(y, m, 1);
  const mEnd = new Date(y, m + 1, 0);
  const s = startOf(c);
  const e = endOf(c);
  return s <= mEnd && (!e || e >= mStart);
};

function WidgetCard({ title, icon: Icon, right, children }: { title: string; icon: typeof Activity; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card className="p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-semibold text-foreground">
          <Icon className="h-4 w-4 text-muted-foreground" /> {title}
        </h3>
        {right}
      </div>
      {children}
    </Card>
  );
}

export function SummaryCards({ clients }: { clients: ClientRecord[] }) {
  const active = clients.filter((c) => c.status === "active");
  const onboarding = clients.filter((c) => c.status === "onboarding");
  const total = active.reduce((a, c) => a + Number(c.monthly_value ?? 0), 0);
  const items = [
    { label: "Active Clients", value: String(active.length), border: "border-t-primary" },
    { label: "Onboarding In Progress", value: String(onboarding.length), border: "border-t-accent" },
    { label: "Total Monthly Earning", value: formatMoney(total), border: "border-t-success" },
    { label: "Avg Earning Per Client", value: formatMoney(active.length ? total / active.length : 0), border: "border-t-warning" },
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((i) => (
        <Card key={i.label} className={cn("border-t-4 p-4", i.border)}>
          <p className="text-xs text-muted-foreground">{i.label}</p>
          <p className="mt-1 text-2xl font-bold text-foreground">{i.value}</p>
        </Card>
      ))}
    </div>
  );
}

export function OnboardingTracker({
  clients, steps, onSave,
}: { clients: ClientRecord[]; steps: OnboardingStep[]; onSave: (clientId: string, key: string, patch: { done?: boolean; notes?: string | null }) => void }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const list = clients.filter((c) => c.status === "onboarding");
  return (
    <WidgetCard title="Client Onboarding Tracker" icon={UserPlus}>
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">No clients in onboarding. New clients with status "Onboarding" show up here.</p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {list.map((c) => {
            const mine = steps.filter((s) => s.client_id === c.id);
            const done = ONBOARDING_STEPS.filter((s) => mine.find((m) => m.step_key === s.key)?.done).length;
            const open = openId === c.id;
            return (
              <div key={c.id} className="rounded-lg border border-border p-4">
                <button className="flex w-full items-center gap-3 text-left" onClick={() => setOpenId(open ? null : c.id)}>
                  <ClientAvatar name={c.name} logoUrl={c.logo_url} color={c.color} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-foreground">{c.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {(c.platforms ?? []).join(" · ") || "No platform"} · Started {daysAgo(c.onboarding_started_at ?? c.created_at)} days ago
                    </p>
                  </div>
                  <Badge variant="secondary" className="shrink-0 text-[10px]">{done} of 5 steps</Badge>
                  <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", open && "rotate-180")} />
                </button>
                <div className="mt-3 flex gap-1">
                  {ONBOARDING_STEPS.map((s, i) => (
                    <div key={s.key} className={cn("h-1.5 flex-1 rounded-full", i < done ? "bg-success" : "bg-muted")} />
                  ))}
                </div>
                {open && (
                  <div className="mt-4 space-y-3">
                    {ONBOARDING_STEPS.map((s) => {
                      const row = mine.find((m) => m.step_key === s.key);
                      return (
                        <div key={s.key} className="space-y-1.5">
                          <label className="flex cursor-pointer items-center gap-2 text-sm">
                            <Checkbox checked={!!row?.done} onCheckedChange={(v) => onSave(c.id, s.key, { done: !!v })} />
                            <span className={cn("flex-1", row?.done && "text-muted-foreground line-through")}>{s.label}</span>
                            {row?.completed_at && (
                              <span className="text-[11px] text-muted-foreground">{new Date(row.completed_at).toLocaleDateString()}</span>
                            )}
                          </label>
                          <Input
                            defaultValue={row?.notes ?? ""}
                            placeholder="Notes (optional)"
                            className="h-8 text-xs"
                            onBlur={(e) => e.target.value !== (row?.notes ?? "") && onSave(c.id, s.key, { notes: e.target.value || null })}
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </WidgetCard>
  );
}

export function ActiveEarnings({ clients, onUpdate, onEdit }: {
  clients: ClientRecord[];
  onUpdate: (id: string, value: number) => Promise<{ error: unknown }>;
  onEdit: (client: ClientRecord) => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [val, setVal] = useState("");
  const [saving, setSaving] = useState(false);
  const list = clients.filter((c) => c.status === "active");
  return (
    <WidgetCard title="Active Clients" icon={TrendingUp}>
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">No active clients yet.</p>
      ) : (
        <div className="divide-y divide-border">
          {list.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center gap-3 py-3">
              <ClientAvatar name={c.name} logoUrl={c.logo_url} color={c.color} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-foreground">{c.name}</p>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                  {(c.platforms ?? []).map((p) => (
                    <Badge key={p} variant="outline" className="text-[10px] font-normal">{p}</Badge>
                  ))}
                  <span className="text-[11px] text-muted-foreground">Since {startOf(c).toLocaleDateString()}</span>
                </div>
              </div>
              {editing === c.id ? (
                <form
                  className="flex items-center gap-1"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const value = Number(val);
                    if (!Number.isFinite(value) || value < 0) return;
                    setSaving(true);
                    try {
                      const { error } = await onUpdate(c.id, value);
                      if (error) toast.error("Could not update monthly earning");
                      else setEditing(null);
                    } catch {
                      toast.error("Could not update monthly earning");
                    } finally { setSaving(false); }
                  }}
                >
                  <Input autoFocus type="number" min="0" step="any" aria-label="Monthly earning" disabled={saving} value={val} onChange={(e) => setVal(e.target.value)} className="h-8 w-24" />
                  <Button type="submit" variant="ghost" size="icon" disabled={saving} className="h-8 w-8 text-success" aria-label="Save earning"><Check className="h-4 w-4" /></Button>
                  <Button type="button" variant="ghost" size="sm" disabled={saving} onClick={() => setEditing(null)}>Cancel</Button>
                </form>
              ) : (
                <>
                  <span className="font-semibold text-foreground">{formatMoney(c.monthly_value, c.currency)}<span className="text-xs font-normal text-muted-foreground">/mo</span></span>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" aria-label={`Edit earning for ${c.name}`} title="Edit monthly earning"
                    onClick={() => { setEditing(c.id); setVal(String(c.monthly_value ?? 0)); }}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                </>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <Button asChild variant="outline" size="sm"><Link to={`/admin/clients/${c.id}`}>View Profile</Link></Button>
                <Button variant="outline" size="sm" onClick={() => onEdit(c)} aria-label={`Edit profile for ${c.name}`}><Pencil className="mr-1.5 h-3.5 w-3.5" />Edit Profile</Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </WidgetCard>
  );
}

export function IncomeChart({ clients }: { clients: ClientRecord[] }) {
  const currencies = Array.from(new Set(clients.map((c) => c.currency || "USD")));
  const years = Array.from(new Set([new Date().getFullYear(), ...clients.map((c) => startOf(c).getFullYear())])).sort((a, b) => b - a);
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [cur, setCur] = useState(currencies[0] ?? "USD");
  const data = useMemo(() => {
    let cum = 0;
    return MONTHS.map((m, i) => {
      const income = clients
        .filter((c) => (c.currency || "USD") === cur && activeInMonth(c, Number(year), i))
        .reduce((a, c) => a + Number(c.monthly_value ?? 0), 0);
      cum += income;
      return { month: `${m} ${String(year).slice(2)}`, Income: income, Cumulative: cum };
    });
  }, [clients, year, cur]);
  return (
    <WidgetCard
      title={`Income · ${year}`}
      icon={TrendingUp}
      right={
        <div className="flex gap-2">
          <Select value={cur} onValueChange={setCur}>
            <SelectTrigger className="h-8 w-24"><SelectValue /></SelectTrigger>
            <SelectContent>{(currencies.length ? currencies : ["USD"]).map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger className="h-8 w-24"><SelectValue /></SelectTrigger>
            <SelectContent>{years.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      }
    >
      <div className="h-72">
        <ResponsiveContainer>
          <ComposedChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="month" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
            <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
            <Tooltip
              contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }}
              formatter={(v: number) => formatMoney(v, cur)}
            />
            <Legend />
            <Bar dataKey="Income" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} />
            <Line dataKey="Cumulative" type="monotone" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </WidgetCard>
  );
}

export function TopPayingClients({ clients }: { clients: ClientRecord[] }) {
  const [range, setRange] = useState("6m");
  const ranked = useMemo(() => {
    const now = new Date();
    const from = range === "6m" ? new Date(now.getFullYear(), now.getMonth() - 5, 1)
      : range === "year" ? new Date(now.getFullYear(), 0, 1) : null;
    return clients
      .filter((c) => c.status !== "onboarding")
      .map((c) => {
        const start = from ?? new Date(startOf(c).getFullYear(), startOf(c).getMonth(), 1);
        let months = 0;
        for (let d = new Date(start); d <= now; d.setMonth(d.getMonth() + 1)) if (activeInMonth(c, d.getFullYear(), d.getMonth())) months++;
        return { c, total: months * Number(c.monthly_value ?? 0) };
      })
      .filter((x) => x.total > 0)
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
  }, [clients, range]);
  return (
    <WidgetCard
      title="Top Paying Clients"
      icon={Trophy}
      right={
        <Select value={range} onValueChange={setRange}>
          <SelectTrigger className="h-8 w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="6m">Last 6 months</SelectItem>
            <SelectItem value="year">This year</SelectItem>
            <SelectItem value="all">All time</SelectItem>
          </SelectContent>
        </Select>
      }
    >
      {ranked.length === 0 ? (
        <p className="text-sm text-muted-foreground">No earnings in this range yet.</p>
      ) : (
        <ol className="space-y-2">
          {ranked.map(({ c, total }, i) => (
            <li key={c.id} className="flex items-center gap-3 rounded-md bg-muted/40 px-3 py-2">
              <span className="w-5 text-sm font-semibold text-muted-foreground">{i + 1}</span>
              <span className="flex-1 truncate text-sm font-medium text-foreground">{c.name}</span>
              <span className="text-xs text-muted-foreground">{formatMoney(c.monthly_value, c.currency)}/mo</span>
              <span className="text-sm font-semibold text-foreground">{formatMoney(total, c.currency)}</span>
              {i === 0 && <Trophy className="h-4 w-4 text-warning" />}
            </li>
          ))}
        </ol>
      )}
    </WidgetCard>
  );
}

export function RecentActivity({ clients, steps }: { clients: ClientRecord[]; steps: OnboardingStep[] }) {
  const items = useMemo(() => {
    const byId = new Map(clients.map((c) => [c.id, c]));
    const a = [
      ...clients.map((c) => ({ at: c.created_at, text: `${c.name} was added as a client` })),
      ...steps.filter((s) => s.done && s.completed_at && byId.has(s.client_id)).map((s) => ({
        at: s.completed_at!,
        text: `${byId.get(s.client_id)!.name}: ${ONBOARDING_STEPS.find((x) => x.key === s.step_key)?.label ?? s.step_key}`,
      })),
    ];
    return a.sort((x, y) => +new Date(y.at) - +new Date(x.at)).slice(0, 8);
  }, [clients, steps]);
  return (
    <WidgetCard title="Recent Client Activity" icon={Activity}>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No activity yet.</p>
      ) : (
        <ul className="space-y-2.5">
          {items.map((i, idx) => (
            <li key={idx} className="flex items-start gap-2 text-sm">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
              <span className="flex-1 text-foreground">{i.text}</span>
              <span className="text-[11px] text-muted-foreground">{daysAgo(i.at) === 0 ? "today" : `${daysAgo(i.at)}d ago`}</span>
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  );
}
