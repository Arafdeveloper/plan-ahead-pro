ALTER TABLE public.team_members ADD COLUMN IF NOT EXISTS login_pending boolean NOT NULL DEFAULT false;
ALTER TABLE public.team_members ADD COLUMN IF NOT EXISTS client_ad_accounts jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE TABLE IF NOT EXISTS public.courier_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  courier text NOT NULL,
  credentials_ciphertext text NOT NULL,
  credentials_iv text NOT NULL,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_enabled boolean NOT NULL DEFAULT true,
  last_synced_at timestamptz,
  last_sync_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, courier)
);
GRANT ALL ON public.courier_connections TO service_role;
ALTER TABLE public.courier_connections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role manages courier connections" ON public.courier_connections FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.courier_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  courier text NOT NULL,
  consignment_id text NOT NULL,
  order_ref text,
  customer_name text,
  status text NOT NULL DEFAULT 'pending',
  cod_amount numeric NOT NULL DEFAULT 0,
  delivery_charge numeric NOT NULL DEFAULT 0,
  return_charge numeric NOT NULL DEFAULT 0,
  cod_fee numeric NOT NULL DEFAULT 0,
  order_date date,
  delivered_date date,
  returned_date date,
  campaign_ref text,
  raw_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  synced_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, courier, consignment_id)
);
GRANT SELECT ON public.courier_orders TO authenticated;
GRANT ALL ON public.courier_orders TO service_role;
ALTER TABLE public.courier_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Workspace members read courier orders" ON public.courier_orders FOR SELECT TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "Service role manages courier orders" ON public.courier_orders FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE INDEX IF NOT EXISTS courier_orders_workspace_date_idx ON public.courier_orders (workspace_id, order_date);

CREATE TABLE IF NOT EXISTS public.business_costs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  cost_date date NOT NULL,
  category text NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'BDT',
  amount_bdt numeric NOT NULL DEFAULT 0,
  unit_cost numeric,
  quantity numeric NOT NULL DEFAULT 1,
  note text,
  is_recurring boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.business_costs TO authenticated;
GRANT ALL ON public.business_costs TO service_role;
ALTER TABLE public.business_costs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Workspace members manage business costs" ON public.business_costs FOR ALL TO authenticated USING (public.is_workspace_member(workspace_id)) WITH CHECK (public.is_workspace_member(workspace_id));
CREATE INDEX IF NOT EXISTS business_costs_workspace_date_idx ON public.business_costs (workspace_id, cost_date);

CREATE TABLE IF NOT EXISTS public.exchange_rates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  rate_date date NOT NULL,
  usd_to_bdt numeric NOT NULL,
  source text NOT NULL DEFAULT 'api',
  is_override boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, rate_date)
);
GRANT SELECT ON public.exchange_rates TO authenticated;
GRANT ALL ON public.exchange_rates TO service_role;
ALTER TABLE public.exchange_rates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Workspace members read exchange rates" ON public.exchange_rates FOR SELECT TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "Service role manages exchange rates" ON public.exchange_rates FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.pnl_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL UNIQUE REFERENCES public.workspaces(id) ON DELETE CASCADE,
  display_currency text NOT NULL DEFAULT 'BDT',
  monthly_rate_overrides jsonb NOT NULL DEFAULT '{}'::jsonb,
  ad_cost_extra_pct numeric NOT NULL DEFAULT 0,
  product_cost_per_unit numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.pnl_preferences TO authenticated;
GRANT ALL ON public.pnl_preferences TO service_role;
ALTER TABLE public.pnl_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Workspace members read P&L preferences" ON public.pnl_preferences FOR SELECT TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "Workspace members create P&L preferences" ON public.pnl_preferences FOR INSERT TO authenticated WITH CHECK (public.is_workspace_member(workspace_id));
CREATE POLICY "Workspace members update P&L preferences" ON public.pnl_preferences FOR UPDATE TO authenticated USING (public.is_workspace_member(workspace_id)) WITH CHECK (public.is_workspace_member(workspace_id));
CREATE POLICY "Service role manages P&L preferences" ON public.pnl_preferences FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS team_members_invited_user_idx ON public.team_members (invited_user_id);

CREATE OR REPLACE FUNCTION public.is_workspace_member(_workspace_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.workspace_members wm
    WHERE wm.workspace_id = _workspace_id
      AND wm.user_id = auth.uid()
      AND COALESCE(wm.role, '') <> 'team'
  ) OR EXISTS (
    SELECT 1 FROM public.workspaces w
    WHERE w.id = _workspace_id AND w.owner_id = auth.uid()
  )
$$;

CREATE OR REPLACE FUNCTION public.team_member_can_view_assigned_ads(_workspace_id uuid, _account_id text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.team_members tm
    WHERE tm.workspace_id = _workspace_id
      AND tm.invited_user_id = auth.uid()
      AND tm.is_active = true
      AND (tm.permissions @> ARRAY['view_reports']::text[] OR tm.permissions @> ARRAY['view_ads']::text[])
      AND EXISTS (
        SELECT 1
        FROM unnest(tm.assigned_clients) AS assigned(client_id)
        WHERE COALESCE(tm.client_ad_accounts -> assigned.client_id::text, '[]'::jsonb) ? _account_id
      )
  )
$$;
REVOKE EXECUTE ON FUNCTION public.team_member_can_view_assigned_ads(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.team_member_can_view_assigned_ads(uuid, text) TO authenticated, service_role;

CREATE POLICY "Team members read own active member record" ON public.team_members FOR SELECT TO authenticated USING (invited_user_id = auth.uid() AND is_active = true);
CREATE POLICY "Team members read assigned ad metrics" ON public.ad_metrics FOR SELECT TO authenticated USING (public.team_member_can_view_assigned_ads(workspace_id, account_id));
CREATE POLICY "Team members read their own workspace link" ON public.workspace_members FOR SELECT TO authenticated USING (user_id = auth.uid() AND role = 'team');

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_workspace_id UUID;
  user_name TEXT;
BEGIN
  user_name := COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1));
  INSERT INTO public.profiles (user_id, email, full_name)
  VALUES (NEW.id, NEW.email, user_name);

  IF EXISTS (
    SELECT 1 FROM public.team_members tm
    WHERE lower(tm.email) = lower(NEW.email) AND tm.login_pending = true
  ) THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.workspaces (name, owner_id)
  VALUES (user_name || '''s Workspace', NEW.id)
  RETURNING id INTO new_workspace_id;

  INSERT INTO public.workspace_members (workspace_id, user_id, role)
  VALUES (new_workspace_id, NEW.id, 'admin');

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER courier_connections_updated_at BEFORE UPDATE ON public.courier_connections FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER courier_orders_updated_at BEFORE UPDATE ON public.courier_orders FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER business_costs_updated_at BEFORE UPDATE ON public.business_costs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER pnl_preferences_updated_at BEFORE UPDATE ON public.pnl_preferences FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();