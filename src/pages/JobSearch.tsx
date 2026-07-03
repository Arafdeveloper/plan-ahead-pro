import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useJobSearch, type JobSource } from "@/hooks/useJobSearch";
import { useSavedJobs } from "@/hooks/useSavedJobs";
import { JobCard } from "@/components/jobs/JobCard";
import { FiltersSidebar, DEFAULT_FILTERS, type Filters } from "@/components/jobs/FiltersSidebar";
import { SavedJobsTab } from "@/components/jobs/SavedJobsTab";
import { cn } from "@/lib/utils";

const LOCATIONS = [
  "United States",
  "United Kingdom",
  "Canada",
  "Germany",
  "France",
  "Netherlands",
  "Australia",
  "India",
  "Bangladesh",
  "Pakistan",
  "United Arab Emirates",
  "Qatar",
  "Saudi Arabia",
  "Singapore",
  "Japan",
];
const CATEGORIES = ["Marketing", "Design", "Development", "Sales", "Finance", "HR", "Other"];
const SOURCES: { id: JobSource; label: string }[] = [
  { id: "linkedin", label: "LinkedIn" },
  { id: "indeed", label: "Indeed" },
  { id: "remote", label: "Remote.co" },
  { id: "weworkremotely", label: "WeWorkRemotely" },
  { id: "upwork", label: "Upwork" },
  { id: "bdjobs", label: "Bdjobs" },
];

function parseSalary(s?: string | null): number {
  if (!s) return 0;
  const nums = s.match(/\d[\d,]*/g);
  if (!nums) return 0;
  return Math.max(...nums.map((n) => parseInt(n.replace(/,/g, ""), 10) || 0));
}

export default function JobSearch() {
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("United States");
  const [category, setCategory] = useState("Marketing");
  const [selectedSources, setSelectedSources] = useState<JobSource[]>([
    "linkedin", "indeed", "remote",
  ]);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);

  const { jobs, counts, isLoading, progress, search } = useJobSearch();
  const { savedUrls, saveJob, unsaveByUrl } = useSavedJobs();

  const filtered = useMemo(() => {
    const now = Date.now();
    return jobs.filter((j) => {
      if (filters.remoteOnly && !j.is_remote) return false;
      if (filters.jobTypes.length) {
        const matches = filters.jobTypes.some((t) => {
          if (t === "Remote") return j.is_remote;
          return j.job_type?.toLowerCase().includes(t.toLowerCase());
        });
        if (!matches) return false;
      }
      if (filters.experience.length && j.experience_level &&
          !filters.experience.some((e) => j.experience_level!.toLowerCase().includes(e.toLowerCase())))
        return false;
      if (filters.minSalary > 0 && parseSalary(j.salary) < filters.minSalary) return false;
      if (filters.datePosted !== "any" && j.posted_at) {
        const age = now - new Date(j.posted_at).getTime();
        const limit =
          filters.datePosted === "24h" ? 86_400_000 :
          filters.datePosted === "week" ? 7 * 86_400_000 :
          30 * 86_400_000;
        if (age > limit) return false;
      }
      return true;
    });
  }, [jobs, filters]);

  const stats = useMemo(() => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return {
      total: filtered.length,
      newToday: filtered.filter((j) => j.posted_at && new Date(j.posted_at) >= today).length,
      remote: filtered.filter((j) => j.is_remote).length,
      fullTime: filtered.filter((j) => j.job_type?.toLowerCase().includes("full")).length,
    };
  }, [filtered]);

  const toggleSource = (s: JobSource) => {
    setSelectedSources((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s],
    );
  };

  const handleSearch = () => {
    search({ keyword, location, category, sources: selectedSources });
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Job Search</h1>
        <p className="text-sm text-muted-foreground">
          Aggregate remote jobs from LinkedIn, Indeed, Remote.co and more.
        </p>
      </div>

      <Tabs defaultValue="search">
        <TabsList>
          <TabsTrigger value="search">Search</TabsTrigger>
          <TabsTrigger value="saved">Saved Jobs</TabsTrigger>
        </TabsList>

        <TabsContent value="search" className="space-y-4">
          <Card className="p-4 space-y-3">
            <div className="grid gap-2 md:grid-cols-[1fr_180px_180px_auto]">
              <Input
                placeholder="Job title or keyword"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              />
              <Select value={location} onValueChange={setLocation}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LOCATIONS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button onClick={handleSearch} disabled={isLoading} size="lg">
                <Search className="h-4 w-4" />
                {isLoading ? "Searching..." : "Search Jobs"}
              </Button>
            </div>

            <div className="flex flex-wrap gap-2">
              {SOURCES.map((s) => (
                <button
                  key={s.id}
                  onClick={() => toggleSource(s.id)}
                  className={cn(
                    "text-xs px-3 py-1.5 rounded-full border transition-colors",
                    selectedSources.includes(s.id)
                      ? "bg-primary text-primary-foreground border-primary"
                      : "border-border text-muted-foreground hover:border-primary/50",
                  )}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </Card>

          {progress && (
            <p className="text-sm text-muted-foreground">{progress}</p>
          )}

          <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
            <StatCard label="Total jobs" value={stats.total} />
            <StatCard label="New today" value={stats.newToday} />
            <StatCard label="Remote" value={stats.remote} />
            <StatCard label="Full-time" value={stats.fullTime} />
          </div>

          {Object.keys(counts).length > 0 && (
            <p className="text-xs text-muted-foreground">
              {Object.entries(counts)
                .map(([k, v]) => `Found ${v} on ${k}`)
                .join(" · ")}
            </p>
          )}

          <div className="grid gap-4 md:grid-cols-[260px_1fr]">
            <FiltersSidebar filters={filters} onChange={setFilters} />

            <div>
              {isLoading ? (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="h-56" />
                  ))}
                </div>
              ) : filtered.length === 0 ? (
                <Card className="p-8 text-center text-sm text-muted-foreground">
                  No jobs to show. Try a search.
                </Card>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {filtered.map((j) => (
                    <JobCard
                      key={j.id}
                      job={j}
                      isSaved={savedUrls.has(j.job_url)}
                      onSave={() => saveJob(j)}
                      onUnsave={() => unsaveByUrl(j.job_url)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="saved">
          <SavedJobsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <Card className="p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
    </Card>
  );
}
