ALTER TABLE public.client_portal_access
  ADD COLUMN IF NOT EXISTS invited_user_id uuid,
  ADD COLUMN IF NOT EXISTS ad_account_ids text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS campaign_ids text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS permissions jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_portal_access_user ON public.client_portal_access(invited_user_id);
CREATE INDEX IF NOT EXISTS idx_portal_access_email ON public.client_portal_access(lower(portal_email));

DROP TRIGGER IF EXISTS trg_portal_access_updated_at ON public.client_portal_access;
CREATE TRIGGER trg_portal_access_updated_at BEFORE UPDATE ON public.client_portal_access
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Returns the active portal row id for the current auth user (matched by linked user id or email)
CREATE OR REPLACE FUNCTION public.current_portal_access_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT pa.id
  FROM public.client_portal_access pa
  WHERE pa.is_active
    AND (
      pa.invited_user_id = auth.uid()
      OR lower(pa.portal_email) = lower(COALESCE((SELECT u.email FROM auth.users u WHERE u.id = auth.uid()), ''))
    )
  ORDER BY pa.created_at
  LIMIT 1
$$;

-- True when the current user is a portal client of this workspace
CREATE OR REPLACE FUNCTION public.is_portal_client(_workspace_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.client_portal_access pa
    WHERE pa.id = public.current_portal_access_id()
      AND pa.workspace_id = _workspace_id
  )
$$;

-- Permission check: level 'view' passes for view/manage, 'manage' only for manage
CREATE OR REPLACE FUNCTION public.portal_can(_workspace_id uuid, _section text, _level text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.client_portal_access pa
    WHERE pa.id = public.current_portal_access_id()
      AND pa.workspace_id = _workspace_id
      AND (
        (_level = 'view' AND pa.permissions ->> _section IN ('view','manage'))
        OR (_level = 'manage' AND pa.permissions ->> _section = 'manage')
      )
  )
$$;

-- True if the given campaign id is assigned to the current portal client (empty list = all)
CREATE OR REPLACE FUNCTION public.portal_has_campaign(_workspace_id uuid, _campaign_id text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.client_portal_access pa
    WHERE pa.id = public.current_portal_access_id()
      AND pa.workspace_id = _workspace_id
      AND (
        cardinality(pa.campaign_ids) = 0
        OR _campaign_id = ANY(pa.campaign_ids)
      )
  )
$$;

-- Portal client can read (and only touch last_login on) their own portal row
DROP POLICY IF EXISTS "portal client reads own access" ON public.client_portal_access;
CREATE POLICY "portal client reads own access" ON public.client_portal_access
  FOR SELECT TO authenticated
  USING (id = public.current_portal_access_id());

-- Scoped read policies for portal clients
DROP POLICY IF EXISTS "portal client reads ad metrics" ON public.ad_metrics;
CREATE POLICY "portal client reads ad metrics" ON public.ad_metrics
  FOR SELECT TO authenticated
  USING (
    public.portal_can(workspace_id, 'ads', 'view')
    AND public.portal_has_campaign(workspace_id, COALESCE(campaign_id, ''))
  );

DROP POLICY IF EXISTS "portal client reads breakdowns" ON public.ad_breakdown_metrics;
CREATE POLICY "portal client reads breakdowns" ON public.ad_breakdown_metrics
  FOR SELECT TO authenticated
  USING (public.portal_can(workspace_id, 'auditor', 'view'));

DROP POLICY IF EXISTS "portal client reads invoices" ON public.invoices;
CREATE POLICY "portal client reads invoices" ON public.invoices
  FOR SELECT TO authenticated
  USING (
    public.portal_can(workspace_id, 'invoices', 'view')
    AND client_id = (SELECT pa.client_id FROM public.client_portal_access pa WHERE pa.id = public.current_portal_access_id())
  );

DROP POLICY IF EXISTS "portal client reads own client row" ON public.clients;
CREATE POLICY "portal client reads own client row" ON public.clients
  FOR SELECT TO authenticated
  USING (id = (SELECT pa.client_id FROM public.client_portal_access pa WHERE pa.id = public.current_portal_access_id()));