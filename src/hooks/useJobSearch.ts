import { useCallback, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export type JobSource =
  | "linkedin"
  | "indeed"
  | "remote"
  | "weworkremotely"
  | "upwork"
  | "bdjobs";

export interface Job {
  id: string;
  source: JobSource;
  job_title: string;
  company: string;
  company_logo?: string | null;
  location?: string | null;
  salary?: string | null;
  job_url: string;
  job_type?: string | null;
  is_remote: boolean;
  experience_level?: string | null;
  skills: string[];
  description?: string | null;
  posted_at?: string | null;
}

export interface SearchParams {
  keyword: string;
  location: string;
  category?: string;
  sources: JobSource[];
}

export function useJobSearch() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [isLoading, setLoading] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);

  const search = useCallback(async (params: SearchParams) => {
    if (!params.keyword.trim()) {
      toast.error("Enter a keyword to search");
      return;
    }
    setLoading(true);
    setProgress(`Searching ${params.sources.length} sources...`);
    setJobs([]);
    setCounts({});
    try {
      const { data, error } = await supabase.functions.invoke("job-search", {
        body: params,
      });
      if (error) throw error;
      const res = data as { jobs: Job[]; counts: Record<string, number>; errors: Record<string, string> };
      setJobs(res.jobs || []);
      setCounts(res.counts || {});
      const errs = res.errors || {};
      Object.entries(errs).forEach(([src, msg]) => {
        toast.error(`${src} failed: ${msg}`);
      });
      const summary = Object.entries(res.counts || {})
        .filter(([, v]) => v > 0)
        .map(([k, v]) => `${v} on ${k}`)
        .join(", ");
      if (summary) toast.success(`Found ${summary}`);
    } catch (e) {
      toast.error((e as Error).message || "Search failed");
    } finally {
      setLoading(false);
      setProgress(null);
    }
  }, []);

  return { jobs, counts, isLoading, progress, search };
}
