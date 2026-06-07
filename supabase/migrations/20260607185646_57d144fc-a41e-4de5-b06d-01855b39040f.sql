
-- 1) Breakdown metrics table
CREATE TABLE IF NOT EXISTS public.ad_breakdown_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  campaign_id text NOT NULL,
  date_from date NOT NULL,
  date_to date NOT NULL,
  breakdown_key text NOT NULL,
  breakdown_value jsonb NOT NULL,
  meta_raw jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ad_breakdown_metrics TO authenticated;
GRANT ALL ON public.ad_breakdown_metrics TO service_role;

ALTER TABLE public.ad_breakdown_metrics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Workspace members can view breakdowns"
  ON public.ad_breakdown_metrics FOR SELECT TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace members can insert breakdowns"
  ON public.ad_breakdown_metrics FOR INSERT TO authenticated
  WITH CHECK (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace members can update breakdowns"
  ON public.ad_breakdown_metrics FOR UPDATE TO authenticated
  USING (public.is_workspace_member(workspace_id))
  WITH CHECK (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace members can delete breakdowns"
  ON public.ad_breakdown_metrics FOR DELETE TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE UNIQUE INDEX IF NOT EXISTS ad_breakdown_metrics_unique
  ON public.ad_breakdown_metrics (workspace_id, campaign_id, date_from, date_to, breakdown_key, (breakdown_value::text));

CREATE INDEX IF NOT EXISTS ad_breakdown_metrics_ws_campaign
  ON public.ad_breakdown_metrics (workspace_id, campaign_id);

CREATE TRIGGER ad_breakdown_metrics_updated_at
  BEFORE UPDATE ON public.ad_breakdown_metrics
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 2) Settings columns on ad_metrics
ALTER TABLE public.ad_metrics
  ADD COLUMN IF NOT EXISTS bid_strategy text,
  ADD COLUMN IF NOT EXISTS daily_budget numeric,
  ADD COLUMN IF NOT EXISTS lifetime_budget numeric,
  ADD COLUMN IF NOT EXISTS buying_type text,
  ADD COLUMN IF NOT EXISTS start_time timestamptz,
  ADD COLUMN IF NOT EXISTS stop_time timestamptz,
  ADD COLUMN IF NOT EXISTS effective_status text;
