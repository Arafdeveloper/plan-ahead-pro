import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Star, TrendingUp, Bookmark, BookmarkCheck } from "lucide-react";
import type { TrendingProduct } from "@/hooks/useProductResearch";

export function ProductCard({
  product, onSave, saved,
}: { product: TrendingProduct; onSave?: () => void; saved?: boolean }) {
  const trend = product.trend_ratio ?? 0;
  const trendColor = trend >= 200 ? "text-green-600" : trend >= 100 ? "text-blue-600" : "text-muted-foreground";

  return (
    <Card className="overflow-hidden flex flex-col hover:shadow-lg transition-shadow">
      <div className="aspect-square bg-muted flex items-center justify-center overflow-hidden">
        {product.image_url ? (
          <img src={product.image_url} alt={product.title} className="w-full h-full object-contain" loading="lazy" />
        ) : (
          <div className="text-muted-foreground text-xs">No image</div>
        )}
      </div>
      <div className="p-3 flex flex-col gap-2 flex-1">
        <div className="flex items-center gap-1 flex-wrap">
          <Badge variant="secondary" className="capitalize text-[10px]">{product.marketplace}</Badge>
          <Badge variant="outline" className="text-[10px]">{product.country}</Badge>
          {trend > 0 && (
            <Badge className={`text-[10px] gap-1 ${trendColor} bg-transparent border`}>
              <TrendingUp className="h-3 w-3" /> +{trend}%
            </Badge>
          )}
        </div>
        <h3 className="text-sm font-medium line-clamp-2 min-h-[2.5rem]">{product.title}</h3>
        <div className="flex items-center justify-between text-xs">
          {product.price != null && (
            <span className="font-semibold">
              {product.currency === "INR" ? "₹" : product.currency === "USD" ? "$" : product.currency + " "}
              {product.price.toLocaleString()}
            </span>
          )}
          {product.rating != null && (
            <span className="flex items-center gap-1 text-muted-foreground">
              <Star className="h-3 w-3 fill-yellow-500 text-yellow-500" />
              {product.rating.toFixed(1)}
              {product.review_count ? ` (${product.review_count.toLocaleString()})` : ""}
            </span>
          )}
        </div>
        <div className="flex gap-2 mt-auto pt-2">
          <Button asChild size="sm" variant="default" className="flex-1 gap-1">
            <a href={product.product_url} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-3 w-3" /> View
            </a>
          </Button>
          {onSave && (
            <Button size="sm" variant="outline" onClick={onSave} disabled={saved}>
              {saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
