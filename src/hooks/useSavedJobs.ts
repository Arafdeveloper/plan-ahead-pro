import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import type { Job } from "./useJobSearch";

export interface SavedJob {
  id: string;
  workspace_id: string;
  user_id: string;
  job_title: string;
  company: string;
  company_logo: string | null;
  location: string | null;
  salary: string | null;
  job_url: string;
  source: string;
  job_type: string | null;
  is_remote: boolean;
  experience_level: string | null;
  skills: string[];
  description: string | null;
  notes: string | null;
  status: string;
  posted_at: string | null;
  saved_at: string;
}

export function useSavedJobs() {
  const { user } = useAuth();
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedJob[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("workspace_members")
        .select("workspace_id")
        .eq("user_id", user.id)
        .limit(1)
        .maybeSingle();
      if (data?.workspace_id) setWorkspaceId(data.workspace_id);
    })();
  }, [user]);

  const fetchAll = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("saved_jobs")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("saved_at", { ascending: false });
    if (error) toast.error(error.message);
    else setSaved((data ?? []) as SavedJob[]);
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const savedUrls = new Set(saved.map((s) => s.job_url));

  const saveJob = async (job: Job) => {
    if (!workspaceId || !user) {
      toast.error("Sign in to save jobs");
      return;
    }
    const { error } = await supabase.from("saved_jobs").insert({
      workspace_id: workspaceId,
      user_id: user.id,
      job_title: job.job_title,
      company: job.company,
      company_logo: job.company_logo ?? null,
      location: job.location ?? null,
      salary: job.salary ?? null,
      job_url: job.job_url,
      source: job.source,
      job_type: job.job_type ?? null,
      is_remote: job.is_remote,
      experience_level: job.experience_level ?? null,
      skills: job.skills ?? [],
      description: job.description ?? null,
      posted_at: job.posted_at ?? null,
    });
    if (error) {
      if (error.code === "23505") toast.info("Already saved");
      else toast.error(error.message);
      return;
    }
    toast.success("Job saved");
    fetchAll();
  };

  const unsaveByUrl = async (url: string) => {
    if (!workspaceId) return;
    const { error } = await supabase
      .from("saved_jobs")
      .delete()
      .eq("workspace_id", workspaceId)
      .eq("job_url", url);
    if (error) toast.error(error.message);
    else {
      setSaved((prev) => prev.filter((s) => s.job_url !== url));
    }
  };

  const updateSaved = async (id: string, patch: Partial<SavedJob>) => {
    const { error } = await supabase
      .from("saved_jobs")
      .update(patch)
      .eq("id", id);
    if (error) toast.error(error.message);
    else {
      setSaved((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
    }
  };

  return { saved, loading, savedUrls, saveJob, unsaveByUrl, updateSaved };
}
