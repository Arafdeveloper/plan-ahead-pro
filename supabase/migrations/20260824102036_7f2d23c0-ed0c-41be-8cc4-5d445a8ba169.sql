ALTER TABLE public.ad_metrics ADD COLUMN IF NOT EXISTS account_id text;
ALTER TABLE public.ad_breakdown_metrics ADD COLUMN IF NOT EXISTS account_id text;
CREATE INDEX IF NOT EXISTS idx_ad_metrics_account ON public.ad_metrics(workspace_id, account_id);
CREATE INDEX IF NOT EXISTS idx_ad_breakdown_account ON public.ad_breakdown_metrics(workspace_id, account_id);

UPDATE public.ad_metrics m
SET account_id = c.account_id
FROM public.ad_connections c
WHERE m.account_id IS NULL
  AND c.workspace_id = m.workspace_id
  AND c.platform = m.platform
  AND c.account_id IS NOT NULL;

UPDATE public.ad_metrics m
SET account_id = g.customer_id
FROM public.google_ads_connections g
WHERE m.account_id IS NULL
  AND m.platform = 'google'
  AND g.workspace_id = m.workspace_id
  AND g.customer_id IS NOT NULL;

UPDATE public.ad_breakdown_metrics b
SET account_id = m.account_id
FROM public.ad_metrics m
WHERE b.account_id IS NULL
  AND m.workspace_id = b.workspace_id
  AND m.campaign_id = b.campaign_id
  AND m.account_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.portal_has_account(_workspace_id uuid, _account_id text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.client_portal_access pa
    WHERE pa.id = public.current_portal_access_id()
      AND pa.workspace_id = _workspace_id
      AND (
        pa.ad_account_ids IS NULL
        OR cardinality(pa.ad_account_ids) = 0
        OR _account_id = ANY(pa.ad_account_ids)
      )
  )
$$;

DROP POLICY IF EXISTS "Portal clients can view assigned ad metrics" ON public.ad_metrics;
CREATE POLICY "Portal clients can view assigned ad metrics"
ON public.ad_metrics FOR SELECT TO authenticated
USING (
  public.portal_can(workspace_id, 'ads', 'view')
  AND public.portal_has_campaign(workspace_id, campaign_id)
  AND public.portal_has_account(workspace_id, account_id)
);

DROP POLICY IF EXISTS "Portal clients can view assigned breakdowns" ON public.ad_breakdown_metrics;
CREATE POLICY "Portal clients can view assigned breakdowns"
ON public.ad_breakdown_metrics FOR SELECT TO authenticated
USING (
  public.portal_can(workspace_id, 'auditor', 'view')
  AND public.portal_has_campaign(workspace_id, campaign_id)
  AND public.portal_has_account(workspace_id, account_id)
);