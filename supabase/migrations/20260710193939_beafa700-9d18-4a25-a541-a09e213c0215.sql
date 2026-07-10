
-- trending_products cache
CREATE TABLE public.trending_products (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  marketplace TEXT NOT NULL,
  country TEXT NOT NULL,
  category TEXT,
  product_native_id TEXT,
  title TEXT NOT NULL,
  image_url TEXT,
  price NUMERIC,
  currency TEXT,
  product_url TEXT NOT NULL,
  rating NUMERIC,
  review_count INTEGER,
  estimated_sales INTEGER,
  trend_ratio NUMERIC,
  trend_data JSONB,
  raw JSONB,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX trending_products_ws_idx ON public.trending_products(workspace_id, marketplace, country, category, fetched_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.trending_products TO authenticated;
GRANT ALL ON public.trending_products TO service_role;
ALTER TABLE public.trending_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Workspace members manage trending products" ON public.trending_products
  FOR ALL USING (public.is_workspace_member(workspace_id)) WITH CHECK (public.is_workspace_member(workspace_id));
CREATE TRIGGER trending_products_updated BEFORE UPDATE ON public.trending_products
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- product_shortlist
CREATE TABLE public.product_shortlist (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  trending_product_id UUID REFERENCES public.trending_products(id) ON DELETE SET NULL,
  snapshot JSONB NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX product_shortlist_ws_idx ON public.product_shortlist(workspace_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_shortlist TO authenticated;
GRANT ALL ON public.product_shortlist TO service_role;
ALTER TABLE public.product_shortlist ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Workspace members manage shortlist" ON public.product_shortlist
  FOR ALL USING (public.is_workspace_member(workspace_id)) WITH CHECK (public.is_workspace_member(workspace_id));

-- product_research_queries
CREATE TABLE public.product_research_queries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  filters JSONB NOT NULL,
  result_count INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX product_research_queries_ws_idx ON public.product_research_queries(workspace_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_research_queries TO authenticated;
GRANT ALL ON public.product_research_queries TO service_role;
ALTER TABLE public.product_research_queries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Workspace members manage research queries" ON public.product_research_queries
  FOR ALL USING (public.is_workspace_member(workspace_id)) WITH CHECK (public.is_workspace_member(workspace_id));
