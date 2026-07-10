import { Card } from "@/components/ui/card";
import { Flame, TrendingUp, BarChart3, Target } from "lucide-react";
import type { TrendingProduct } from "@/hooks/useProductResearch";

export function TrendSummaryCards({ products }: { products: TrendingProduct[] }) {
  if (!products.length) return null;

  const byTrend = [...products].sort((a, b) => (b.trend_ratio ?? 0) - (a.trend_ratio ?? 0));
  const byReviews = [...products].sort((a, b) => (b.review_count ?? 0) - (a.review_count ?? 0));
  const opportunity = [...products]
    .filter((p) => (p.rating ?? 0) >= 4 && (p.review_count ?? 0) < 500)
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));

  const cards = [
    { icon: Flame, label: "Trending Now", color: "text-orange-500", items: byTrend.slice(0, 3) },
    { icon: TrendingUp, label: "Rising Fast", color: "text-green-500", items: byTrend.slice(0, 3) },
    { icon: BarChart3, label: "High Demand", color: "text-blue-500", items: byReviews.slice(0, 3) },
    { icon: Target, label: "Low Competition", color: "text-primary", items: opportunity.slice(0, 3) },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {cards.map((c) => (
        <Card key={c.label} className="p-4 space-y-2">
          <div className="flex items-center gap-2">
            <c.icon className={`h-4 w-4 ${c.color}`} />
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{c.label}</span>
          </div>
          <ul className="space-y-1">
            {c.items.length === 0 ? (
              <li className="text-xs text-muted-foreground italic">No data</li>
            ) : c.items.map((p, i) => (
              <li key={i} className="text-sm line-clamp-1" title={p.title}>
                <span className="text-muted-foreground mr-1">{i + 1}.</span>{p.title}
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  );
}
