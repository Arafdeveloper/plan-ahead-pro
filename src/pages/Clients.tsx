import { useMemo, useState } from "react";
import { KeyRound, Plus, Search, Settings, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ClientCard } from "@/components/clients/ClientCard";
import { ClientFormSheet } from "@/components/clients/ClientFormSheet";
import { useClients, type ClientRecord, type ClientInput } from "@/hooks/useClients";
import { useTeamMembers } from "@/hooks/useTeamMembers";
import { healthTier } from "@/lib/client-utils";
import { PortalAccessManager } from "@/components/clients/PortalAccessManager";
import { ClientGrowthInsights } from "@/components/clients/ClientGrowthInsights";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CLIENT_SOURCES } from "@/lib/client-sources";
import { useOnboardingSteps } from "@/hooks/useOnboardingSteps";
import { useDashboardPrefs, type WidgetPref } from "@/hooks/useDashboardPrefs";
import { CustomizePanel } from "@/components/clients/dashboard/CustomizePanel";
import {
  ActiveEarnings, IncomeChart, OnboardingTracker, RecentActivity, SummaryCards, TopPayingClients,
} from "@/components/clients/dashboard/Widgets";

const WIDGET_LABELS: Record<string, string> = {
  onboarding: "Onboarding Tracker",
  earnings: "Active Clients List",
  income: "Income Chart",
  top: "Top Paying Clients",
  activity: "Recent Client Activity",
  growth: "Growth Insights",
};
const DEFAULT_LAYOUT: WidgetPref[] = Object.keys(WIDGET_LABELS).map((id) => ({ id, visible: true }));

export default function Clients() {
  const { clients, loading, addClient, updateClient, reload, workspaceId } = useClients();
  const { members } = useTeamMembers();
  const { steps, save: saveStep } = useOnboardingSteps(workspaceId ?? null, reload);
  const { layout, save: savePrefs, reset: resetPrefs } = useDashboardPrefs(workspaceId ?? null, "clients", DEFAULT_LAYOUT);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ClientRecord | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [health, setHealth] = useState("all");
  const [source, setSource] = useState("all");
  const [view, setView] = useState<"clients" | "portal">("clients");

  const filtered = useMemo(
    () =>
      clients.filter((c) => {
        if (status !== "all" && c.status !== status) return false;
        if (health !== "all" && healthTier(c.health_score) !== health) return false;
        if (source !== "all" && (c.source || "other") !== source) return false;
        if (query && !`${c.name} ${c.industry ?? ""} ${c.contact_name ?? ""}`.toLowerCase().includes(query.toLowerCase()))
          return false;
        return true;
      }),
    [clients, status, health, source, query]
  );

  const stats = useMemo(() => {
    const active = clients.filter((c) => c.status === "active");
    const mrr = active.reduce((a, c) => a + Number(c.monthly_value ?? 0), 0);
    const avgHealth = clients.length
      ? Math.round(clients.reduce((a, c) => a + c.health_score, 0) / clients.length)
      : 0;
    return { total: clients.length, active: active.length, mrr, avgHealth };
  }, [clients]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-foreground">Clients</h1>
        <div className="flex items-center gap-2">
          <Tabs value={view} onValueChange={(v) => setView(v as "clients" | "portal")}>
            <TabsList>
              <TabsTrigger value="clients">Clients</TabsTrigger>
              <TabsTrigger value="portal" className="gap-1.5">
                <KeyRound className="h-3.5 w-3.5" /> Portal Access
              </TabsTrigger>
            </TabsList>
          </Tabs>
          {view === "clients" && (
            <>
              <Button variant="outline" size="icon" onClick={() => setCustomizeOpen(true)} aria-label="Customize dashboard">
                <Settings className="h-4 w-4" />
              </Button>
              <Button onClick={() => { setEditing(null); setOpen(true); }} className="gap-1.5">
                <Plus className="h-4 w-4" /> Add Client
              </Button>
            </>
          )}
        </div>
      </div>

      {view === "portal" ? (
        <PortalAccessManager clients={clients} />
      ) : (
      <>
      <SummaryCards clients={clients} />

      {layout.filter((w) => w.visible).map((w) => {
        switch (w.id) {
          case "onboarding": return <OnboardingTracker key={w.id} clients={clients} steps={steps} onSave={saveStep} />;
          case "earnings": return <ActiveEarnings key={w.id} clients={clients} onUpdate={(id, v) => updateClient(id, { monthly_value: v })} />;
          case "income": return <IncomeChart key={w.id} clients={clients} />;
          case "top": return <TopPayingClients key={w.id} clients={clients} />;
          case "activity": return <RecentActivity key={w.id} clients={clients} steps={steps} />;
          case "growth": return <ClientGrowthInsights key={w.id} clients={clients} />;
          default: return null;
        }
      })}

      <CustomizePanel open={customizeOpen} onOpenChange={setCustomizeOpen} layout={layout} labels={WIDGET_LABELS} onChange={savePrefs} onReset={resetPrefs} />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search clients…"
            className="pl-9"
          />
        </div>
        <Select value={source} onValueChange={setSource}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All sources</SelectItem>
            {CLIENT_SOURCES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Tabs value={status} onValueChange={setStatus}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="onboarding">Onboarding</TabsTrigger>
            <TabsTrigger value="active">Active</TabsTrigger>
            <TabsTrigger value="paused">Paused</TabsTrigger>
            <TabsTrigger value="churned">Churned</TabsTrigger>
          </TabsList>
        </Tabs>
        <Tabs value={health} onValueChange={setHealth}>
          <TabsList>
            <TabsTrigger value="all">All health</TabsTrigger>
            <TabsTrigger value="healthy">🟢 Healthy</TabsTrigger>
            <TabsTrigger value="at_risk">🟡 At Risk</TabsTrigger>
            <TabsTrigger value="critical">🔴 Critical</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-64 rounded-xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 p-12 text-center">
          <Users className="h-8 w-8 text-muted-foreground" />
          <div>
            <p className="font-medium text-foreground">No clients match this view</p>
            <p className="text-sm text-muted-foreground">
              Add your first client to start tracking contracts, health and billing.
            </p>
          </div>
          <Button onClick={() => setOpen(true)} className="gap-1.5">
            <Plus className="h-4 w-4" /> Add Client
          </Button>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((c) => (
            <ClientCard key={c.id} client={c} members={members} onEdit={(cl) => { setEditing(cl); setOpen(true); }} />
          ))}
        </div>
      )}

      </>
      )}

      <ClientFormSheet
        open={open}
        onOpenChange={(v) => { setOpen(v); if (!v) setEditing(null); }}
        members={members}
        client={editing}
        onSubmit={async (input: ClientInput) =>
          editing ? updateClient(editing.id, input) : addClient(input)
        }
      />
    </div>
  );
}

