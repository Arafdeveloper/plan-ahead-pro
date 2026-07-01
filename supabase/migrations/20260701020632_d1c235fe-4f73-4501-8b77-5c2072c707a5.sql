
ALTER TABLE public.ad_metrics
  ADD COLUMN IF NOT EXISTS level text NOT NULL DEFAULT 'campaign',
  ADD COLUMN IF NOT EXISTS adset_id text,
  ADD COLUMN IF NOT EXISTS adset_name text,
  ADD COLUMN IF NOT EXISTS ad_id text,
  ADD COLUMN IF NOT EXISTS ad_name text,
  ADD COLUMN IF NOT EXISTS creative_thumb_url text;

CREATE INDEX IF NOT EXISTS idx_ad_metrics_level ON public.ad_metrics(workspace_id, level, date);
CREATE INDEX IF NOT EXISTS idx_ad_metrics_parent ON public.ad_metrics(campaign_id, adset_id);
