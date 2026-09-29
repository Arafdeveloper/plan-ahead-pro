ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS platforms text[] NOT NULL DEFAULT '{}';
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS onboarding_started_at timestamptz;

CREATE TABLE public.client_onboarding_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  step_key text NOT NULL,
  done boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (client_id, step_key)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.client_onboarding_steps TO authenticated;
GRANT ALL ON public.client_onboarding_steps TO service_role;
ALTER TABLE public.client_onboarding_steps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members manage onboarding steps" ON public.client_onboarding_steps FOR ALL TO authenticated
  USING (public.is_workspace_member(workspace_id)) WITH CHECK (public.is_workspace_member(workspace_id));
CREATE TRIGGER trg_cos_updated BEFORE UPDATE ON public.client_onboarding_steps FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.check_onboarding_complete()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (SELECT count(*) FROM public.client_onboarding_steps WHERE client_id = NEW.client_id AND done) >= 5 THEN
    UPDATE public.clients SET status = 'active', contract_start = COALESCE(contract_start, current_date)
    WHERE id = NEW.client_id AND status = 'onboarding';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER trg_cos_complete AFTER INSERT OR UPDATE ON public.client_onboarding_steps FOR EACH ROW EXECUTE FUNCTION public.check_onboarding_complete();

CREATE TABLE public.dashboard_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  page_key text NOT NULL,
  layout jsonb NOT NULL DEFAULT '[]',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, workspace_id, page_key)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.dashboard_preferences TO authenticated;
GRANT ALL ON public.dashboard_preferences TO service_role;
ALTER TABLE public.dashboard_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own dashboard prefs" ON public.dashboard_preferences FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id AND public.is_workspace_member(workspace_id));
CREATE TRIGGER trg_dp_updated BEFORE UPDATE ON public.dashboard_preferences FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();