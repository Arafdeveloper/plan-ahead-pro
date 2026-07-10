import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Search, RefreshCw } from "lucide-react";
import type { ResearchFilters } from "@/hooks/useProductResearch";

const COUNTRIES = [
  { code: "IN", name: "India 🇮🇳" }, { code: "US", name: "United States 🇺🇸" },
  { code: "UK", name: "United Kingdom 🇬🇧" }, { code: "CA", name: "Canada 🇨🇦" },
  { code: "AU", name: "Australia 🇦🇺" }, { code: "DE", name: "Germany 🇩🇪" },
  { code: "JP", name: "Japan 🇯🇵" },
];

const MARKETPLACES = [
  { id: "amazon", name: "Amazon", countries: ["IN", "US", "UK", "CA", "AU", "DE", "JP"] },
  { id: "flipkart", name: "Flipkart", countries: ["IN"] },
];

const CATEGORIES = ["Electronics", "Fashion", "Home & Kitchen", "Beauty", "Toys", "Sports", "Books", "Health"];

export function FiltersBar({
  onSearch, loading,
}: { onSearch: (f: ResearchFilters, force?: boolean) => void; loading: boolean }) {
  const [country, setCountry] = useState("IN");
  const [marketplaces, setMarketplaces] = useState<string[]>(["amazon"]);
  const [category, setCategory] = useState<string>("Electronics");
  const [keyword, setKeyword] = useState("");

  const toggleMarketplace = (id: string) => {
    setMarketplaces((prev) => prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]);
  };

  const availableMarketplaces = MARKETPLACES.filter((m) => m.countries.includes(country));

  const submit = (force = false) => {
    onSearch({ country, marketplaces, category, keyword: keyword.trim() || undefined }, force);
  };

  return (
    <div className="bg-card border rounded-lg p-4 space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1 block">Country</label>
          <Select value={country} onValueChange={setCountry}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {COUNTRIES.map((c) => <SelectItem key={c.code} value={c.code}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1 block">Category</label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="md:col-span-2">
          <label className="text-xs font-medium text-muted-foreground mb-1 block">Search keyword (optional)</label>
          <Input placeholder="e.g. wireless earbuds" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
        </div>
      </div>

      <div>
        <label className="text-xs font-medium text-muted-foreground mb-2 block">Marketplaces</label>
        <div className="flex flex-wrap gap-2">
          {availableMarketplaces.map((m) => {
            const active = marketplaces.includes(m.id);
            return (
              <Badge
                key={m.id}
                variant={active ? "default" : "outline"}
                className="cursor-pointer px-3 py-1"
                onClick={() => toggleMarketplace(m.id)}
              >
                {m.name}
              </Badge>
            );
          })}
        </div>
      </div>

      <div className="flex gap-2">
        <Button onClick={() => submit(false)} disabled={loading || marketplaces.length === 0} className="gap-2">
          <Search className="h-4 w-4" /> Find Trending Products
        </Button>
        <Button onClick={() => submit(true)} disabled={loading || marketplaces.length === 0} variant="outline" className="gap-2">
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Force Refresh
        </Button>
      </div>
    </div>
  );
}
