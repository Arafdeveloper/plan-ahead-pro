
-- 1. google_ads_connections table
CREATE TABLE public.google_ads_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  refresh_token TEXT NOT NULL,
  login_customer_id TEXT,
  customer_id TEXT NOT NULL,
  customer_name TEXT,
  currency TEXT,
  timezone TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  last_sync_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, customer_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.google_ads_connections TO authenticated;
GRANT ALL ON public.google_ads_connections TO service_role;

ALTER TABLE public.google_ads_connections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members view workspace google connections"
  ON public.google_ads_connections FOR SELECT
  TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Members insert workspace google connections"
  ON public.google_ads_connections FOR INSERT
  TO authenticated
  WITH CHECK (public.is_workspace_member(workspace_id) AND auth.uid() = user_id);

CREATE POLICY "Members update workspace google connections"
  ON public.google_ads_connections FOR UPDATE
  TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Members delete workspace google connections"
  ON public.google_ads_connections FOR DELETE
  TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE TRIGGER trg_google_ads_connections_updated
  BEFORE UPDATE ON public.google_ads_connections
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 2. Google-specific optional metric columns
ALTER TABLE public.ad_metrics
  ADD COLUMN IF NOT EXISTS conversions_value NUMERIC,
  ADD COLUMN IF NOT EXISTS search_impression_share NUMERIC,
  ADD COLUMN IF NOT EXISTS quality_score NUMERIC,
  ADD COLUMN IF NOT EXISTS average_cpc NUMERIC;

CREATE INDEX IF NOT EXISTS ad_metrics_platform_workspace_date_idx
  ON public.ad_metrics (workspace_id, platform, date);
