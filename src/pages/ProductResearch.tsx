import { useState } from "react";
import { FiltersBar } from "@/components/product-research/FiltersBar";
import { ProductCard } from "@/components/product-research/ProductCard";
import { TrendSummaryCards } from "@/components/product-research/TrendSummaryCards";
import { GoogleTrendsChart } from "@/components/product-research/GoogleTrendsChart";
import { OpportunityPanel } from "@/components/product-research/OpportunityPanel";
import { useProductResearch } from "@/hooks/useProductResearch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Search, Bookmark, Sparkles, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const STATUSES = ["Researching", "Testing", "Active", "Dropped"];

export default function ProductResearch() {
  const {
    products, trends, shortlist, loading, loadingStage, cached,
    search, saveToShortlist, updateShortlistItem, removeFromShortlist,
    opportunities, findOpportunities, loadingAi,
  } = useProductResearch();
  const [tab, setTab] = useState("discover");

  const savedIds = new Set(shortlist.map((s) => (s.snapshot?.product_url as string) ?? s.trending_product_id));
  const amazon = products.filter((p) => p.marketplace === "amazon");
  const flipkart = products.filter((p) => p.marketplace === "flipkart");

  return (
    <div className="space-y-5 font-sans">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <TrendingUp className="h-7 w-7 text-primary" /> Product Research
        </h1>
        <p className="text-sm text-muted-foreground">
          Discover trending products, analyze Google Trends, and surface winning opportunities.
        </p>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="discover" className="gap-2"><Search className="h-4 w-4" /> Discover</TabsTrigger>
          <TabsTrigger value="shortlist" className="gap-2">
            <Bookmark className="h-4 w-4" /> Saved ({shortlist.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="discover" className="space-y-5">
          <FiltersBar onSearch={search} loading={loading} />

          {loading && (
            <div className="space-y-2">
              <div className="text-sm text-muted-foreground">{loadingStage || "Loading…"}</div>
              <Progress value={66} className="h-1" />
            </div>
          )}

          {cached && products.length > 0 && (
            <div className="text-xs text-muted-foreground">Showing cached results (last 24h). Use Force Refresh for live data.</div>
          )}

          {products.length > 0 && <TrendSummaryCards products={products} />}

          {trends.length > 0 && <GoogleTrendsChart trends={trends} />}

          {products.length > 0 && (
            <OpportunityPanel
              opportunities={opportunities}
              loading={loadingAi}
              onRun={findOpportunities}
              disabled={!products.length}
            />
          )}

          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-72 w-full" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-16 border-2 border-dashed rounded-lg">
              <Sparkles className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">Pick filters and hit Research Trends to begin.</p>
            </div>
          ) : (
            <>
              {amazon.length > 0 && (
                <section className="space-y-3">
                  <h2 className="text-lg font-semibold">Amazon Trending</h2>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {amazon.map((p, i) => (
                      <ProductCard
                        key={`amz-${p.product_url}-${i}`}
                        product={p}
                        onSave={() => saveToShortlist(p)}
                        saved={savedIds.has(p.product_url)}
                      />
                    ))}
                  </div>
                </section>
              )}
              {flipkart.length > 0 && (
                <section className="space-y-3">
                  <h2 className="text-lg font-semibold">Flipkart Trending</h2>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {flipkart.map((p, i) => (
                      <ProductCard
                        key={`fk-${p.product_url}-${i}`}
                        product={p}
                        onSave={() => saveToShortlist(p)}
                        saved={savedIds.has(p.product_url)}
                      />
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </TabsContent>

        <TabsContent value="shortlist" className="space-y-4">
          {shortlist.length === 0 ? (
            <div className="text-center py-16 border-2 border-dashed rounded-lg">
              <Bookmark className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">No saved products yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {shortlist.map((item) => (
                <div key={item.id} className="border rounded-lg p-3 space-y-2 bg-card">
                  <ProductCard product={item.snapshot} />
                  <Select
                    value={item.status ?? "Researching"}
                    onValueChange={(v) => updateShortlistItem(item.id, { status: v })}
                  >
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Textarea
                    placeholder="Notes…"
                    defaultValue={item.notes ?? ""}
                    onBlur={(e) => {
                      if (e.target.value !== (item.notes ?? "")) {
                        updateShortlistItem(item.id, { notes: e.target.value });
                      }
                    }}
                    className="text-xs min-h-[60px]"
                  />
                  <Button
                    size="sm"
                    variant="destructive"
                    className="w-full h-7 text-xs"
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
