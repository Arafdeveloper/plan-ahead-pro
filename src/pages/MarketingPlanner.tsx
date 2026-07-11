import { useEffect, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { BusinessAnalyzerWizard } from "@/components/marketing-planner/BusinessAnalyzerWizard";
import { AnalysisResults } from "@/components/marketing-planner/AnalysisResults";
import { ChannelRecommender } from "@/components/marketing-planner/ChannelRecommender";
import { BudgetAllocator } from "@/components/marketing-planner/BudgetAllocator";
import { ContentPlanner } from "@/components/marketing-planner/ContentPlanner";
import { MarketingChecklist } from "@/components/marketing-planner/MarketingChecklist";
import { useMarketingPlan } from "@/hooks/useMarketingPlan";
import { useWorkspaceId } from "@/hooks/useWorkspaceId";
import { supabase } from "@/integrations/supabase/client";
import { Target, Users, Languages } from "lucide-react";

const LANG_KEY = "adliq_mp_lang";

type Client = { id: string; name: string; color: string | null };

const LAST_CLIENT_KEY = "adliq_mp_last_client";

export default function MarketingPlanner() {
  const { workspaceId } = useWorkspaceId();
  const [clients, setClients] = useState<Client[]>([]);
  const [clientId, setClientId] = useState<string | null>(() => localStorage.getItem(LAST_CLIENT_KEY));
  const [language, setLanguage] = useState<"en" | "bn">(() => (localStorage.getItem(LANG_KEY) as "en" | "bn") || "en");

  const mp = useMarketingPlan(clientId, language);
  const [tab, setTab] = useState("analyzer");
  const [selectedChannels, setSelectedChannels] = useState<string[]>([]);

  useEffect(() => {
    if (!workspaceId) return;
    (async () => {
      const { data } = await supabase
        .from("clients")
        .select("id, name, color")
        .eq("workspace_id", workspaceId)
        .is("deleted_at", null)
        .order("is_pinned", { ascending: false })
        .order("position", { ascending: true });
      const list = (data ?? []) as Client[];
      setClients(list);
      if (!clientId && list.length) setClientId(list[0].id);
    })();
  }, [workspaceId]);

  useEffect(() => {
    if (clientId) localStorage.setItem(LAST_CLIENT_KEY, clientId);
    setSelectedChannels([]);
  }, [clientId]);

  useEffect(() => { localStorage.setItem(LANG_KEY, language); }, [language]);

  const toggleSelect = (name: string) =>
    setSelectedChannels(s => s.includes(name) ? s.filter(x => x !== name) : [...s, name]);

  const activeClient = clients.find(c => c.id === clientId);

  return (
    <div className="font-['DM_Sans'] space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-primary/10 text-primary"><Target className="h-6 w-6" /></div>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">Marketing Strategy Planner</h1>
          <p className="text-sm text-muted-foreground">Per-client AI strategy, channels, budget & content</p>
        </div>
      </div>

      <Card className="p-4 bg-card border-border flex items-center gap-3 flex-wrap">
        <Users className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm text-muted-foreground">Client:</span>
        <Select value={clientId ?? ""} onValueChange={setClientId}>
          <SelectTrigger className="w-64">
            <SelectValue placeholder={clients.length ? "Select a client" : "No clients — add one first"} />
          </SelectTrigger>
          <SelectContent>
            {clients.map(c => (
              <SelectItem key={c.id} value={c.id}>
                <span className="inline-flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ background: c.color || "#7c6ff7" }} />
                  {c.name}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {activeClient && (
          <span className="text-xs text-muted-foreground ml-auto hidden md:inline">
            Editing plan for <span className="text-foreground font-medium">{activeClient.name}</span>
          </span>
        )}
        <div className="flex items-center gap-2 ml-auto md:ml-2">
          <Languages className="h-4 w-4 text-muted-foreground" />
          <Select value={language} onValueChange={(v) => setLanguage(v as "en" | "bn")}>
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="en">English</SelectItem>
              <SelectItem value="bn">বাংলা (Bangla)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      {!clientId ? (
        <Card className="p-10 text-center text-muted-foreground">
          Select a client above to build their marketing plan.
        </Card>
      ) : (
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="analyzer">1. Business Analyzer</TabsTrigger>
            <TabsTrigger value="channels">2. Channel Recommender</TabsTrigger>
            <TabsTrigger value="budget">3. Budget Allocator</TabsTrigger>
            <TabsTrigger value="content">4. Content Planner</TabsTrigger>
            <TabsTrigger value="checklist">5. Marketing Checklist</TabsTrigger>
          </TabsList>

          <TabsContent value="analyzer" className="mt-4 space-y-6">
            <BusinessAnalyzerWizard
              key={clientId}
              initial={mp.businessData}
              submitting={mp.loadingAnalysis}
              onSubmit={mp.analyzeBusiness}
            />
            {mp.analysis && <AnalysisResults analysis={mp.analysis} />}
          </TabsContent>

          <TabsContent value="channels" className="mt-4">
            <ChannelRecommender
              channels={mp.channels}
              loading={mp.loadingChannels}
              onGenerate={mp.recommendChannels}
              selected={selectedChannels}
              onToggleSelect={toggleSelect}
            />
          </TabsContent>

          <TabsContent value="budget" className="mt-4">
            <BudgetAllocator
              availableChannels={selectedChannels.length ? selectedChannels : mp.channels.slice(0, 5).map(c => c.name)}
              defaultBudget={Number(mp.businessData.monthlyBudget) || 1000}
              loading={mp.loadingAllocation}
              allocation={mp.allocation}
              onAllocate={mp.allocateBudget}
              onSave={() => mp.savePlan(`${activeClient?.name ?? "Untitled"} — Plan`)}
            />
          </TabsContent>

          <TabsContent value="content" className="mt-4">
            <ContentPlanner key={clientId} businessData={mp.businessData} language={language} />
          </TabsContent>

          <TabsContent value="checklist" className="mt-4">
            <MarketingChecklist key={clientId} clientId={clientId} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
