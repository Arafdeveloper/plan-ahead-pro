import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, Sparkles, AlertTriangle, AlertCircle, Info } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { ClaritySummary } from "@/hooks/useClarityMetrics";
import { toast } from "sonner";

interface Issue {
  severity: "high" | "medium" | "low";
  title: string;
  evidence: string;
  fix: string;
  expectedImpact: string;
}

interface DiagnoseResult {
  issues: Issue[];
  priority: string[];
}

export function ClarityDiagnose({ summary }: { summary: ClaritySummary }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DiagnoseResult | null>(null);

  const run = async () => {
    setLoading(true);
    const { data, error } = await supabase.functions.invoke("clarity-diagnose", {
      body: { summary },
    });
    setLoading(false);
    if (error) { toast.error(error.message); return; }
    if ((data as any)?.error) { toast.error((data as any).error); return; }
    setResult(data as DiagnoseResult);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-semibold flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-primary" /> AI Diagnose
          </h4>
          <p className="text-xs text-muted-foreground">Get prioritized CRO fixes based on your Clarity data.</p>
        </div>
        <Button onClick={run} disabled={loading} size="sm">
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : <Sparkles className="h-3.5 w-3.5 mr-1.5" />}
          {result ? "Re-run" : "Diagnose"}
        </Button>
      </div>

      {result && (
        <div className="space-y-3">
          {result.priority?.length > 0 && (
            <div className="rounded-lg border bg-muted/30 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Priority Checklist</p>
              <ol className="space-y-1 text-sm list-decimal list-inside">
                {result.priority.map((p, i) => <li key={i}>{p}</li>)}
              </ol>
            </div>
          )}

          {result.issues?.map((issue, i) => <IssueCard key={i} issue={issue} />)}

          {!result.issues?.length && (
            <p className="text-sm text-muted-foreground">No critical issues detected.</p>
          )}
        </div>
      )}
    </div>
  );
}

function IssueCard({ issue }: { issue: Issue }) {
  const styles = {
    high: { border: "border-destructive/40", bg: "bg-destructive/5", icon: <AlertCircle className="h-4 w-4 text-destructive" /> },
    medium: { border: "border-warning/40", bg: "bg-warning/5", icon: <AlertTriangle className="h-4 w-4 text-warning" /> },
    low: { border: "border-border", bg: "bg-muted/20", icon: <Info className="h-4 w-4 text-muted-foreground" /> },
  }[issue.severity] ?? { border: "border-border", bg: "", icon: <Info className="h-4 w-4" /> };

  return (
    <div className={`rounded-lg border ${styles.border} ${styles.bg} p-3 space-y-1.5`}>
      <div className="flex items-center gap-1.5">
        {styles.icon}
        <p className="text-sm font-semibold">{issue.title}</p>
      </div>
      <p className="text-xs text-muted-foreground"><span className="font-medium">Evidence:</span> {issue.evidence}</p>
      <p className="text-xs"><span className="font-medium">Fix:</span> {issue.fix}</p>
      <p className="text-xs text-primary"><span className="font-medium">Expected impact:</span> {issue.expectedImpact}</p>
    </div>
  );
}
