CREATE TABLE public.landing_page_audits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  url text NOT NULL,
  performance_score int,
  lcp_ms numeric,
  fcp_ms numeric,
  cls numeric,
  tbt_ms numeric,
  screenshot_url text,
  report jsonb NOT NULL,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.landing_page_audits TO authenticated;
GRANT ALL ON public.landing_page_audits TO service_role;

ALTER TABLE public.landing_page_audits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "workspace members can view audits"
ON public.landing_page_audits FOR SELECT
TO authenticated
USING (public.is_workspace_member(workspace_id));

CREATE POLICY "workspace members can insert audits"
ON public.landing_page_audits FOR INSERT
TO authenticated
WITH CHECK (public.is_workspace_member(workspace_id));

CREATE POLICY "workspace members can delete audits"
ON public.landing_page_audits FOR DELETE
TO authenticated
USING (public.is_workspace_member(workspace_id));

CREATE INDEX idx_lpa_workspace_created ON public.landing_page_audits (workspace_id, created_at DESC);