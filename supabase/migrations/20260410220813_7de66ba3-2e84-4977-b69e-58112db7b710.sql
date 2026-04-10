
-- Goals table
CREATE TABLE public.goals (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  tab text NOT NULL DEFAULT 'sales',
  name text NOT NULL,
  metric_key text NOT NULL,
  target_value numeric NOT NULL DEFAULT 0,
  period text NOT NULL DEFAULT 'monthly',
  start_date date NOT NULL DEFAULT date_trunc('month', now())::date,
  end_date date NOT NULL DEFAULT (date_trunc('month', now()) + interval '1 month' - interval '1 day')::date,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view goals" ON public.goals FOR SELECT TO authenticated USING (is_workspace_member(workspace_id));
CREATE POLICY "Members can create goals" ON public.goals FOR INSERT TO authenticated WITH CHECK (is_workspace_member(workspace_id));
CREATE POLICY "Members can update goals" ON public.goals FOR UPDATE TO authenticated USING (is_workspace_member(workspace_id));
CREATE POLICY "Members can delete goals" ON public.goals FOR DELETE TO authenticated USING (is_workspace_member(workspace_id));

CREATE TRIGGER update_goals_updated_at BEFORE UPDATE ON public.goals FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Profit settings table
CREATE TABLE public.profit_settings (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  sale_price numeric NOT NULL DEFAULT 0,
  product_price numeric NOT NULL DEFAULT 0,
  delivery_charge numeric NOT NULL DEFAULT 0,
  return_charge numeric NOT NULL DEFAULT 0,
  damage_cost numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(workspace_id)
);

ALTER TABLE public.profit_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view profit settings" ON public.profit_settings FOR SELECT TO authenticated USING (is_workspace_member(workspace_id));
CREATE POLICY "Members can create profit settings" ON public.profit_settings FOR INSERT TO authenticated WITH CHECK (is_workspace_member(workspace_id));
CREATE POLICY "Members can update profit settings" ON public.profit_settings FOR UPDATE TO authenticated USING (is_workspace_member(workspace_id));

CREATE TRIGGER update_profit_settings_updated_at BEFORE UPDATE ON public.profit_settings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
