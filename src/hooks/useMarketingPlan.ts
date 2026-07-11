import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspaceId } from "@/hooks/useWorkspaceId";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const DRAFT_KEY = "adliq_mp_draft";

export type BusinessData = Record<string, any>;

export function useMarketingPlan() {
  const { user } = useAuth();
  const { workspaceId } = useWorkspaceId();

  const [businessData, setBusinessData] = useState<BusinessData>(() => {
    try { return JSON.parse(localStorage.getItem(DRAFT_KEY) || "{}"); } catch { return {}; }
  });
  const [analysis, setAnalysis] = useState<any>(null);
  const [channels, setChannels] = useState<any[]>([]);
  const [allocation, setAllocation] = useState<any>(null);

  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [loadingChannels, setLoadingChannels] = useState(false);
  const [loadingAllocation, setLoadingAllocation] = useState(false);

  useEffect(() => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(businessData));
  }, [businessData]);

  const analyzeBusiness = useCallback(async (data: BusinessData) => {
    setLoadingAnalysis(true);
    setBusinessData(data);
    try {
      const { data: res, error } = await supabase.functions.invoke("analyze-business", { body: { businessData: data } });
      if (error) throw error;
      setAnalysis(res?.analysis ?? null);
    } catch (e: any) {
      toast.error(e.message || "Analysis failed");
    } finally { setLoadingAnalysis(false); }
  }, []);

  const recommendChannels = useCallback(async () => {
    setLoadingChannels(true);
    try {
      const { data: res, error } = await supabase.functions.invoke("recommend-channels", { body: { businessData } });
      if (error) throw error;
      const list = (res?.channels ?? []).sort((a: any, b: any) => a.priority - b.priority);
      setChannels(list);
    } catch (e: any) {
      toast.error(e.message || "Channel recommendation failed");
    } finally { setLoadingChannels(false); }
  }, [businessData]);

  const allocateBudget = useCallback(async (input: { budget: number; goal: string; risk: string; selected: string[] }) => {
    setLoadingAllocation(true);
    try {
      const roasData = Object.fromEntries(channels.filter(c => input.selected.includes(c.name)).map(c => [c.name, c.expectedROAS]));
      const { data: res, error } = await supabase.functions.invoke("allocate-budget", {
        body: {
          budget: input.budget, goal: input.goal, risk: input.risk,
          businessType: businessData.businessType, channels: input.selected, roasData,
        },
      });
      if (error) throw error;
      setAllocation(res?.allocation ?? null);
    } catch (e: any) {
      toast.error(e.message || "Budget allocation failed");
    } finally { setLoadingAllocation(false); }
  }, [businessData, channels]);

  const savePlan = useCallback(async (name = "Untitled Plan") => {
    if (!workspaceId || !user) { toast.error("Workspace not ready"); return; }
    const { error } = await supabase.from("marketing_plans").insert({
      workspace_id: workspaceId,
      user_id: user.id,
      name,
      business_data: businessData,
      channel_recommendations: { channels },
      budget_allocation: allocation ?? {},
      total_budget: Number(businessData.monthlyBudget) || 0,
      expected_roas: Number((allocation?.overallROAS || "0").toString().replace(/[^\d.]/g, "")) || 0,
      status: "draft",
    });
    if (error) toast.error(error.message);
    else toast.success("Plan saved");
  }, [workspaceId, user, businessData, channels, allocation]);

  return {
    businessData, setBusinessData,
    analysis, channels, allocation,
    loadingAnalysis, loadingChannels, loadingAllocation,
    analyzeBusiness, recommendChannels, allocateBudget, savePlan,
  };
}
