import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspaceId } from "@/hooks/useWorkspaceId";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const DRAFT_PREFIX = "adliq_mp_draft_";

export type BusinessData = Record<string, any>;

export function useMarketingPlan(clientId: string | null, language: "en" | "bn" = "en") {
  const { user } = useAuth();
  const { workspaceId } = useWorkspaceId();

  const draftKey = `${DRAFT_PREFIX}${clientId ?? "none"}`;

  const [businessData, setBusinessData] = useState<BusinessData>({});
  const [analysis, setAnalysis] = useState<any>(null);
  const [channels, setChannels] = useState<any[]>([]);
  const [allocation, setAllocation] = useState<any>(null);
  const [planId, setPlanId] = useState<string | null>(null);

  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [loadingChannels, setLoadingChannels] = useState(false);
  const [loadingAllocation, setLoadingAllocation] = useState(false);
  const [loadingPlan, setLoadingPlan] = useState(false);

  // Load per-client state: DB plan first, then localStorage draft fallback
  useEffect(() => {
    let alive = true;
    (async () => {
      setPlanId(null);
      setAnalysis(null);
      setChannels([]);
      setAllocation(null);

      if (!clientId || !workspaceId) {
        try {
          const draft = JSON.parse(localStorage.getItem(draftKey) || "{}");
          if (alive) setBusinessData(draft);
        } catch { if (alive) setBusinessData({}); }
        return;
      }

      setLoadingPlan(true);
      const { data } = await supabase
        .from("marketing_plans")
        .select("*")
        .eq("client_id", clientId)
        .eq("workspace_id", workspaceId)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!alive) return;

      if (data) {
        setPlanId(data.id);
        setBusinessData((data.business_data as any) || {});
        const cr: any = data.channel_recommendations;
        setChannels(Array.isArray(cr?.channels) ? cr.channels : []);
        setAllocation(data.budget_allocation ?? null);
      } else {
        try {
          const draft = JSON.parse(localStorage.getItem(draftKey) || "{}");
          setBusinessData(draft);
        } catch { setBusinessData({}); }
      }
      setLoadingPlan(false);
    })();
    return () => { alive = false; };
  }, [clientId, workspaceId, draftKey]);

  useEffect(() => {
    localStorage.setItem(draftKey, JSON.stringify(businessData));
  }, [businessData, draftKey]);

  const analyzeBusiness = useCallback(async (data: BusinessData) => {
    setLoadingAnalysis(true);
    setBusinessData(data);
    try {
      const { data: res, error } = await supabase.functions.invoke("analyze-business", { body: { businessData: data, language } });
      if (error) throw error;
      setAnalysis(res?.analysis ?? null);
    } catch (e: any) {
      toast.error(e.message || "Analysis failed");
    } finally { setLoadingAnalysis(false); }
  }, [language]);

  const recommendChannels = useCallback(async () => {
    setLoadingChannels(true);
    try {
      const { data: res, error } = await supabase.functions.invoke("recommend-channels", { body: { businessData, language } });
      if (error) throw error;
      const list = (res?.channels ?? []).sort((a: any, b: any) => a.priority - b.priority);
      setChannels(list);
    } catch (e: any) {
      toast.error(e.message || "Channel recommendation failed");
    } finally { setLoadingChannels(false); }
  }, [businessData, language]);

  const allocateBudget = useCallback(async (input: { budget: number; goal: string; risk: string; selected: string[] }) => {
    setLoadingAllocation(true);
    try {
      const roasData = Object.fromEntries(channels.filter(c => input.selected.includes(c.name)).map(c => [c.name, c.expectedROAS]));
      const { data: res, error } = await supabase.functions.invoke("allocate-budget", {
        body: {
          budget: input.budget, goal: input.goal, risk: input.risk,
          businessType: businessData.businessType, channels: input.selected, roasData, language,
        },
      });
      if (error) throw error;
      setAllocation(res?.allocation ?? null);
    } catch (e: any) {
      toast.error(e.message || "Budget allocation failed");
    } finally { setLoadingAllocation(false); }
  }, [businessData, channels, language]);

  const savePlan = useCallback(async (name = "Untitled Plan") => {
    if (!workspaceId || !user) { toast.error("Workspace not ready"); return; }
    if (!clientId) { toast.error("Select a client first"); return; }
    const payload = {
      workspace_id: workspaceId,
      user_id: user.id,
      client_id: clientId,
      name,
      business_data: businessData,
      channel_recommendations: { channels },
      budget_allocation: allocation ?? {},
      total_budget: Number(businessData.monthlyBudget) || 0,
      expected_roas: Number((allocation?.overallROAS || "0").toString().replace(/[^\d.]/g, "")) || 0,
      status: "draft",
    };
    if (planId) {
      const { error } = await supabase.from("marketing_plans").update(payload).eq("id", planId);
      if (error) return toast.error(error.message);
    } else {
      const { data, error } = await supabase.from("marketing_plans").insert(payload).select("id").single();
      if (error) return toast.error(error.message);
      setPlanId(data.id);
    }
    toast.success("Plan saved");
  }, [workspaceId, user, clientId, planId, businessData, channels, allocation]);

  return {
    businessData, setBusinessData,
    analysis, channels, allocation,
    loadingAnalysis, loadingChannels, loadingAllocation, loadingPlan,
    analyzeBusiness, recommendChannels, allocateBudget, savePlan,
  };
}
