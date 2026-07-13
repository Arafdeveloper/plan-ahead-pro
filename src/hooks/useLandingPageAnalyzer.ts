import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface LandingReport {
  overall_score: number;
  above_the_fold: {
    verdict: string;
    headline_clarity: string;
    value_prop_present: boolean;
    hero_cta_visible: boolean;
    issues: string[];
    suggestions: string[];
  };
  cta: {
    primary_cta_text: string;
    placement_score: number;
    count: number;
    issues: string[];
    suggestions: string[];
  };
  speed: {
    score: number;
    lcp_verdict: string;
    cls_verdict: string;
    biggest_bottleneck: string;
    suggestions: string[];
  };
  conversion_killers: Array<{ severity: "critical" | "warning"; title: string; why: string; fix: string }>;
  quick_wins: string[];
  speed_metrics?: {
    mobile: SpeedMetrics | null;
    desktop: SpeedMetrics | null;
  };
}

export interface SpeedMetrics {
  performance_score: number;
  lcp_ms: number | null;
  fcp_ms: number | null;
  cls: number | null;
  tbt_ms: number | null;
}

export interface LandingAudit {
  id: string;
  url: string;
  performance_score: number | null;
  lcp_ms: number | null;
  fcp_ms: number | null;
  cls: number | null;
  tbt_ms: number | null;
  report: LandingReport;
  created_at: string;
}

export function useLandingPageAnalyzer() {
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [current, setCurrent] = useState<LandingAudit | null>(null);
  const [history, setHistory] = useState<LandingAudit[]>([]);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: members } = await supabase
        .from("workspace_members")
        .select("workspace_id")
        .eq("user_id", user.id)
        .limit(1);
      const wsId = members?.[0]?.workspace_id;
      if (!wsId) return;
      setWorkspaceId(wsId);
      const { data } = await supabase
        .from("landing_page_audits")
        .select("*")
        .eq("workspace_id", wsId)
        .order("created_at", { ascending: false })
        .limit(10);
      if (data) setHistory(data as unknown as LandingAudit[]);
    })();
  }, []);

  const analyze = useCallback(
    async (url: string, language: "en" | "bn" = "en") => {
      if (!workspaceId) {
        toast.error("Workspace not ready");
        return;
      }
      if (!/^https?:\/\/.+/i.test(url)) {
        toast.error("Please enter a valid URL (https://...)");
        return;
      }
      setAnalyzing(true);
      try {
        const { data, error } = await supabase.functions.invoke("analyze-landing-page", {
          body: { url, workspace_id: workspaceId, language },
        });
        // Edge function may return a non-2xx status but still include a JSON body with `error`
        const errMsg = (error as { message?: string } | null)?.message;
        const dataErr = (data as { error?: string } | null)?.error;
        if (dataErr) throw new Error(dataErr);
        if (error) throw new Error(errMsg || "Request failed");
        const audit = (data as { audit?: LandingAudit }).audit;
        if (!audit) throw new Error("No audit returned");
        setCurrent(audit);
        setHistory((prev) => [audit, ...prev].slice(0, 10));
        toast.success("Analysis complete");
      } catch (e) {
        const msg = (e as Error).message ?? "Analysis failed";
        console.error("Landing analyze error:", msg);
        if (msg.includes("429")) toast.error("Rate limited. Try again shortly.");
        else if (msg.includes("402")) toast.error("AI credits exhausted. Add credits in workspace billing.");
        else toast.error(msg);
      } finally {
        setAnalyzing(false);
      }
    },
    [workspaceId],
  );

  return { analyze, analyzing, current, setCurrent, history };
}
