
CREATE TABLE public.competitor_advertisers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  page_id TEXT,
  page_name TEXT NOT NULL,
  page_url TEXT,
  country TEXT DEFAULT 'US',
  notes TEXT,
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(workspace_id, page_name)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.competitor_advertisers TO authenticated;
GRANT ALL ON public.competitor_advertisers TO service_role;

ALTER TABLE public.competitor_advertisers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view advertisers"
  ON public.competitor_advertisers FOR SELECT TO authenticated
  USING (public.is_workspace_member(workspace_id));
CREATE POLICY "Members can insert advertisers"
  ON public.competitor_advertisers FOR INSERT TO authenticated
  WITH CHECK (public.is_workspace_member(workspace_id));
CREATE POLICY "Members can update advertisers"
  ON public.competitor_advertisers FOR UPDATE TO authenticated
  USING (public.is_workspace_member(workspace_id));
CREATE POLICY "Members can delete advertisers"
  ON public.competitor_advertisers FOR DELETE TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE TRIGGER update_competitor_advertisers_updated_at
  BEFORE UPDATE ON public.competitor_advertisers
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


CREATE TABLE public.competitor_ads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  advertiser_id UUID NOT NULL REFERENCES public.competitor_advertisers(id) ON DELETE CASCADE,
  ad_archive_id TEXT NOT NULL,
  first_seen TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen TIMESTAMPTZ NOT NULL DEFAULT now(),
  ad_start_date TIMESTAMPTZ,
  days_running INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  is_winner BOOLEAN DEFAULT false,
  creative_type TEXT,
  thumbnail_url TEXT,
  video_url TEXT,
  headline TEXT,
  body_text TEXT,
  cta_text TEXT,
  landing_url TEXT,
  page_name TEXT,
  publisher_platforms JSONB DEFAULT '[]'::jsonb,
  estimated_spend_min NUMERIC,
  estimated_spend_max NUMERIC,
  estimated_impressions_min BIGINT,
  estimated_impressions_max BIGINT,
  ai_angle TEXT,
  ai_hook TEXT,
  ai_emotion TEXT,
  ai_summary TEXT,
  raw JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(workspace_id, ad_archive_id)
);

CREATE INDEX idx_competitor_ads_advertiser ON public.competitor_ads(advertiser_id);
CREATE INDEX idx_competitor_ads_workspace_days ON public.competitor_ads(workspace_id, days_running DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.competitor_ads TO authenticated;
GRANT ALL ON public.competitor_ads TO service_role;

ALTER TABLE public.competitor_ads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view ads"
  ON public.competitor_ads FOR SELECT TO authenticated
  USING (public.is_workspace_member(workspace_id));
CREATE POLICY "Members can insert ads"
  ON public.competitor_ads FOR INSERT TO authenticated
  WITH CHECK (public.is_workspace_member(workspace_id));
CREATE POLICY "Members can update ads"
  ON public.competitor_ads FOR UPDATE TO authenticated
  USING (public.is_workspace_member(workspace_id));
CREATE POLICY "Members can delete ads"
  ON public.competitor_ads FOR DELETE TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE TRIGGER update_competitor_ads_updated_at
  BEFORE UPDATE ON public.competitor_ads
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
