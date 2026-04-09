
-- ── CSV UPLOADS TABLE ──────────────────────────────────────────
CREATE TABLE public.csv_uploads (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  uploaded_by uuid NOT NULL,
  filename text,
  platform text,
  row_count integer,
  date_range_start date,
  date_range_end date,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.csv_uploads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view csv uploads" ON public.csv_uploads
  FOR SELECT TO authenticated USING (is_workspace_member(workspace_id));

CREATE POLICY "Members can insert csv uploads" ON public.csv_uploads
  FOR INSERT TO authenticated WITH CHECK (is_workspace_member(workspace_id));

-- ── AD METRICS: add source, upload_id, signal ──────────────────
ALTER TABLE public.ad_metrics
  ADD COLUMN IF NOT EXISTS source text DEFAULT 'api',
  ADD COLUMN IF NOT EXISTS upload_id uuid REFERENCES public.csv_uploads(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS signal text;

-- ── ORDERS: add margin_pct ─────────────────────────────────────
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS margin_pct numeric;

-- ── TRIGGER: auto-calculate ad metrics ─────────────────────────
CREATE OR REPLACE FUNCTION public.calc_ad_metrics()
RETURNS trigger AS $$
BEGIN
  IF NEW.impressions > 0 THEN
    NEW.ctr := round((NEW.clicks::numeric / NEW.impressions) * 100, 2);
  END IF;
  IF NEW.conversions > 0 THEN
    NEW.cpa := round(NEW.spend / NEW.conversions, 2);
  END IF;
  IF NEW.spend > 0 THEN
    NEW.roas := round(NEW.revenue / NEW.spend, 2);
  END IF;
  -- Signal classification
  IF NEW.roas >= 3 AND COALESCE(NEW.ctr, 0) >= 2 THEN
    NEW.signal := 'scale';
  ELSIF NEW.roas < 1 OR (NEW.cpa > 50 AND NEW.cpa IS NOT NULL) THEN
    NEW.signal := 'pause';
  ELSE
    NEW.signal := 'watch';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS trg_ad_metrics ON public.ad_metrics;
CREATE TRIGGER trg_ad_metrics
  BEFORE INSERT OR UPDATE ON public.ad_metrics
  FOR EACH ROW EXECUTE FUNCTION public.calc_ad_metrics();

-- ── TRIGGER: auto-compute profit on orders ─────────────────────
CREATE OR REPLACE FUNCTION public.compute_profit()
RETURNS trigger AS $$
BEGIN
  NEW.profit := NEW.revenue - NEW.cost - NEW.ad_spend;
  IF NEW.revenue > 0 THEN
    NEW.margin_pct := round((NEW.profit / NEW.revenue) * 100, 2);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS trg_profit ON public.orders;
CREATE TRIGGER trg_profit
  BEFORE INSERT OR UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.compute_profit();

-- ── PERFORMANCE INDEXES ────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_ad_metrics_ws_date ON public.ad_metrics(workspace_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_ad_metrics_signal ON public.ad_metrics(workspace_id, signal);
CREATE INDEX IF NOT EXISTS idx_orders_ws_date ON public.orders(workspace_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_events_session ON public.events(session_id, created_at);
CREATE INDEX IF NOT EXISTS idx_leads_ws_status ON public.leads(workspace_id, status);
CREATE INDEX IF NOT EXISTS idx_insights_ws ON public.insights(workspace_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_csv_uploads_ws ON public.csv_uploads(workspace_id, created_at DESC);
