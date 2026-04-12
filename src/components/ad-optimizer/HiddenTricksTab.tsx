import { Card, CardContent } from "@/components/ui/card";
import { Loader2, AlertTriangle, TrendingUp, CheckCircle } from "lucide-react";
import type { CRORecommendation } from "@/hooks/useCROData";

interface Props {
  recommendations: CRORecommendation[];
  loading: boolean;
  hasData: boolean;
}

const SEVERITY_ICON = {
  critical: AlertTriangle,
  warning: AlertTriangle,
  positive: CheckCircle,
};

const SEVERITY_BG = {
  critical: "bg-[hsl(0_70%_96%)] border-l-[hsl(0,72%,51%)]",
  warning: "bg-[hsl(38_90%_96%)] border-l-[hsl(38,92%,50%)]",
  positive: "bg-[hsl(152_60%_96%)] border-l-[hsl(152,60%,40%)]",
};

export function HiddenTricksTab({ recommendations, loading, hasData }: Props) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="ml-2 text-sm text-muted-foreground">Analyzing your ad data...</span>
      </div>
    );
  }

  if (!hasData) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <TrendingUp className="h-10 w-10 mx-auto mb-3 opacity-40" />
        <p className="text-sm font-medium">ডেটা পাওয়া যায়নি</p>
        <p className="text-xs mt-1">Meta Sync চালান অথবা date range পরিবর্তন করুন</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-1">
        <h3 className="text-sm font-medium">Data-based Recommendations</h3>
        <span className="text-xs text-muted-foreground">({recommendations.length}টি)</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {recommendations.map((rec, i) => {
          const Icon = SEVERITY_ICON[rec.severity];
          return (
            <Card
              key={rec.id}
              className={`border-0 shadow-sm border-l-[3px] ${SEVERITY_BG[rec.severity]}`}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div
                    className="flex-shrink-0 mt-0.5"
                    style={{ color: rec.color }}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="text-sm font-semibold">{rec.title}</h4>
                      {rec.metric && rec.value !== undefined && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-background/80 text-muted-foreground font-medium">
                          {rec.metric}: {typeof rec.value === "number" && rec.value % 1 !== 0 ? rec.value.toFixed(2) : rec.value}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{rec.body}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
