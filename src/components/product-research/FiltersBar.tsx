import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Search, Sparkles } from "lucide-react";
import { toast } from "sonner";
import type { ResearchFilters } from "@/hooks/useProductResearch";

const COUNTRIES = [
  { code: "IN", name: "India 🇮🇳" },
  { code: "US", name: "USA 🇺🇸" },
  { code: "GB", name: "UK 🇬🇧" },
  { code: "BD", name: "Bangladesh 🇧🇩" },
  { code: "AE", name: "UAE 🇦🇪" },
  { code: "SA", name: "Saudi Arabia 🇸🇦" },
  { code: "AU", name: "Australia 🇦🇺" },
  { code: "CA", name: "Canada 🇨🇦" },
  { code: "DE", name: "Germany 🇩🇪" },
  { code: "FR", name: "France 🇫🇷" },
  { code: "GLOBAL", name: "Global 🌍" },
];

const MARKETPLACES = [
  { id: "amazon", name: "Amazon", live: true },
  { id: "flipkart", name: "Flipkart", live: true, indiaOnly: true },
  { id: "ebay", name: "eBay", live: false },
  { id: "walmart", name: "Walmart", live: false },
  { id: "aliexpress", name: "AliExpress", live: false },
  { id: "daraz", name: "Daraz", live: false },
];

const CATEGORIES = [
  "Electronics", "Fashion", "Home & Kitchen", "Beauty",
  "Sports", "Toys", "Books", "Automotive", "Other",
];

const TIME_RANGES = [
  { id: "today 7-d", label: "Last 7 days" },
  { id: "today 1-m", label: "Last 30 days" },
  { id: "today 3-m", label: "Last 3 months" },
  { id: "today 12-m", label: "Last 1 year" },
];

export function FiltersBar({
  onSearch, loading,
}: { onSearch: (f: ResearchFilters, force?: boolean) => void; loading: boolean }) {
  const [country, setCountry] = useState("IN");
  const [marketplaces, setMarketplaces] = useState<string[]>(["amazon", "flipkart"]);
  const [category, setCategory] = useState<string>("Electronics");
  const [keyword, setKeyword] = useState("");
  const [timeRange, setTimeRange] = useState("today 12-m");

  const toggleMarketplace = (m: typeof MARKETPLACES[number]) => {
    if (!m.live) {
      toast.info(`${m.name} scraper coming soon`);
      return;
    }
    if (m.indiaOnly && country !== "IN") {
      toast.info(`${m.name} is India-only`);
      return;
    }
    setMarketplaces((prev) =>
      prev.includes(m.id) ? prev.filter((x) => x !== m.id) : [...prev, m.id]
    );
  };

  const submit = (force = false) => {
    onSearch(
      { country, marketplaces, category, keyword: keyword.trim() || undefined, timeRange },
      force
    );
  };

  return (
    <div className="bg-card border rounded-xl p-5 space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5">
          <label className="text-xs font-medium text-muted-foreground mb-1 block">Search keyword</label>
          <Input
            placeholder="e.g. wireless earbuds"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit(false)}
          />
        </div>
        <div className="md:col-span-3">
          <label className="text-xs font-medium text-muted-foreground mb-1 block">Country</label>
          <Select value={country} onValueChange={setCountry}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {COUNTRIES.map((c) => <SelectItem key={c.code} value={c.code}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="md:col-span-2">
          <label className="text-xs font-medium text-muted-foreground mb-1 block">Category</label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="md:col-span-2">
          <label className="text-xs font-medium text-muted-foreground mb-1 block">Time period</label>
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {TIME_RANGES.map((t) => <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <label className="text-xs font-medium text-muted-foreground mb-2 block">Marketplaces</label>
        <div className="flex flex-wrap gap-2">
          {MARKETPLACES.map((m) => {
            const active = marketplaces.includes(m.id);
            const disabled = !m.live || (m.indiaOnly && country !== "IN");
            return (
              <Badge
                key={m.id}
                variant={active ? "default" : "outline"}
                className={`cursor-pointer px-3 py-1.5 ${disabled ? "opacity-50" : ""}`}
                onClick={() => toggleMarketplace(m)}
              >
                {m.name}{!m.live && " (soon)"}
              </Badge>
            );
          })}
        </div>
      </div>

      <div className="flex gap-2">
        <Button
          onClick={() => submit(false)}
          disabled={loading || marketplaces.length === 0}
          size="lg"
          className="gap-2 bg-primary hover:bg-primary/90"
        >
          <Sparkles className="h-4 w-4" /> Research Trends
        </Button>
        <Button
          onClick={() => submit(true)}
          disabled={loading || marketplaces.length === 0}
          variant="outline"
          size="lg"
          className="gap-2"
        >
          <Search className="h-4 w-4" /> Force Refresh
        </Button>
      </div>
    </div>
  );
}
