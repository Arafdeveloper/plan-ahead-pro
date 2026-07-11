import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BusinessAnalyzerWizard } from "@/components/marketing-planner/BusinessAnalyzerWizard";
import { AnalysisResults } from "@/components/marketing-planner/AnalysisResults";
import { ChannelRecommender } from "@/components/marketing-planner/ChannelRecommender";
import { BudgetAllocator } from "@/components/marketing-planner/BudgetAllocator";
import { ContentPlanner } from "@/components/marketing-planner/ContentPlanner";
import { MarketingChecklist } from "@/components/marketing-planner/MarketingChecklist";
import { useMarketingPlan } from "@/hooks/useMarketingPlan";
import { Target } from "lucide-react";

export default function MarketingPlanner() {
  const mp = useMarketingPlan();
  const [tab, setTab] = useState("analyzer");
  const [selectedChannels, setSelectedChannels] = useState<string[]>([]);

  const toggleSelect = (name: string) => setSelectedChannels(s => s.includes(name) ? s.filter(x => x !== name) : [...s, name]);

  return (
    <div className="font-['DM_Sans'] space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-primary/10 text-primary"><Target className="h-6 w-6" /></div>
        <div>
          <h1 className="text-2xl font-bold">Marketing Strategy Planner</h1>
          <p className="text-sm text-muted-foreground">AI-powered strategy, channel selection, and budget allocation</p>
        </div>
      </div>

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
            onSave={() => mp.savePlan(mp.businessData.businessName || "Untitled Plan")}
          />
        </TabsContent>

        <TabsContent value="content" className="mt-4">
          <ContentPlanner businessData={mp.businessData} />
        </TabsContent>

        <TabsContent value="checklist" className="mt-4">
          <MarketingChecklist />
        </TabsContent>
      </Tabs>
    </div>
  );
}
