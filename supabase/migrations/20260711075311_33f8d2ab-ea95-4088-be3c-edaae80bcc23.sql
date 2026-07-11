
CREATE TABLE public.marketing_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  name text NOT NULL DEFAULT 'Untitled Plan',
  business_data jsonb DEFAULT '{}'::jsonb,
  channel_recommendations jsonb DEFAULT '{}'::jsonb,
  budget_allocation jsonb DEFAULT '{}'::jsonb,
  total_budget numeric DEFAULT 0,
  expected_roas numeric DEFAULT 0,
  status text NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.marketing_plans TO authenticated;
GRANT ALL ON public.marketing_plans TO service_role;

ALTER TABLE public.marketing_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view workspace marketing plans"
  ON public.marketing_plans FOR SELECT TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Members can insert workspace marketing plans"
  ON public.marketing_plans FOR INSERT TO authenticated
  WITH CHECK (public.is_workspace_member(workspace_id) AND auth.uid() = user_id);

CREATE POLICY "Members can update workspace marketing plans"
  ON public.marketing_plans FOR UPDATE TO authenticated
  USING (public.is_workspace_member(workspace_id))
  WITH CHECK (public.is_workspace_member(workspace_id));

CREATE POLICY "Members can delete workspace marketing plans"
  ON public.marketing_plans FOR DELETE TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE TRIGGER update_marketing_plans_updated_at
  BEFORE UPDATE ON public.marketing_plans
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
