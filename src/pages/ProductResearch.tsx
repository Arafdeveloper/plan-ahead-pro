import { useState } from "react";
import { FiltersBar } from "@/components/product-research/FiltersBar";
import { ProductCard } from "@/components/product-research/ProductCard";
import { useProductResearch } from "@/hooks/useProductResearch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Bookmark, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ProductResearch() {
  const { products, shortlist, loading, cached, search, saveToShortlist, removeFromShortlist } = useProductResearch();
  const [tab, setTab] = useState("discover");

  const savedIds = new Set(shortlist.map((s) => (s.snapshot?.product_url as string) ?? s.trending_product_id));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-primary" /> Product Research
          </h1>
          <p className="text-sm text-muted-foreground">
            Discover trending products across Amazon, Flipkart and more — with trend signals.
          </p>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="discover" className="gap-2"><Search className="h-4 w-4" /> Discover</TabsTrigger>
          <TabsTrigger value="shortlist" className="gap-2">
            <Bookmark className="h-4 w-4" /> Shortlist ({shortlist.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="discover" className="space-y-4">
          <FiltersBar onSearch={search} loading={loading} />

          {cached && products.length > 0 && (
            <div className="text-xs text-muted-foreground">Showing cached results (last 24h). Use Force Refresh for live data.</div>
          )}

          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-72 w-full" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-16 border-2 border-dashed rounded-lg">
              <Search className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">Select filters and click Find Trending Products.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {products.map((p, i) => (
                <ProductCard
                  key={`${p.marketplace}-${p.product_url}-${i}`}
                  product={p}
                  onSave={() => saveToShortlist(p)}
                  saved={savedIds.has(p.product_url)}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="shortlist" className="space-y-4">
          {shortlist.length === 0 ? (
            <div className="text-center py-16 border-2 border-dashed rounded-lg">
              <Bookmark className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">No saved products yet. Bookmark from Discover.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {shortlist.map((item) => (
                <div key={item.id} className="relative">
                  <ProductCard product={item.snapshot} />
                  <Button
                    size="sm"
                    variant="destructive"
                    className="absolute top-2 right-2 h-7 text-xs"
                    onClick={() => removeFromShortlist(item.id)}
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
