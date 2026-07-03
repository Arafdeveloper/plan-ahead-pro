
CREATE TABLE public.saved_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  job_title text NOT NULL,
  company text NOT NULL,
  company_logo text,
  location text,
  salary text,
  job_url text NOT NULL,
  source text NOT NULL,
  job_type text,
  is_remote boolean NOT NULL DEFAULT false,
  experience_level text,
  skills text[] NOT NULL DEFAULT '{}',
  description text,
  notes text,
  status text NOT NULL DEFAULT 'Saved',
  posted_at timestamptz,
  saved_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, job_url)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.saved_jobs TO authenticated;
GRANT ALL ON public.saved_jobs TO service_role;

ALTER TABLE public.saved_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Workspace members can view saved jobs"
  ON public.saved_jobs FOR SELECT TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace members can insert saved jobs"
  ON public.saved_jobs FOR INSERT TO authenticated
  WITH CHECK (public.is_workspace_member(workspace_id) AND user_id = auth.uid());

CREATE POLICY "Workspace members can update saved jobs"
  ON public.saved_jobs FOR UPDATE TO authenticated
  USING (public.is_workspace_member(workspace_id))
  WITH CHECK (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace members can delete saved jobs"
  ON public.saved_jobs FOR DELETE TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE TRIGGER update_saved_jobs_updated_at
  BEFORE UPDATE ON public.saved_jobs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_saved_jobs_workspace ON public.saved_jobs(workspace_id, saved_at DESC);
