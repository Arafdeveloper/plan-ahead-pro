
-- Create signal_rules table
CREATE TABLE public.signal_rules (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name text NOT NULL,
  campaign_type text NOT NULL DEFAULT 'all',
  conditions jsonb NOT NULL DEFAULT '[]'::jsonb,
  signal_type text NOT NULL DEFAULT 'warning',
  badge_label text NOT NULL DEFAULT 'Review',
  tooltip_message text,
  is_active boolean NOT NULL DEFAULT true,
  priority integer NOT NULL DEFAULT 0,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.signal_rules ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Members can view signal rules"
  ON public.signal_rules FOR SELECT TO authenticated
  USING (is_workspace_member(workspace_id));

CREATE POLICY "Members can create signal rules"
  ON public.signal_rules FOR INSERT TO authenticated
  WITH CHECK (is_workspace_member(workspace_id));

CREATE POLICY "Members can update signal rules"
  ON public.signal_rules FOR UPDATE TO authenticated
  USING (is_workspace_member(workspace_id));

CREATE POLICY "Members can delete signal rules"
  ON public.signal_rules FOR DELETE TO authenticated
  USING (is_workspace_member(workspace_id));

-- Updated_at trigger
CREATE TRIGGER update_signal_rules_updated_at
  BEFORE UPDATE ON public.signal_rules
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Seed default rules on workspace creation
CREATE OR REPLACE FUNCTION public.seed_default_signal_rules()
  RETURNS trigger
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = 'public'
AS $$
BEGIN
  INSERT INTO public.signal_rules (workspace_id, name, campaign_type, conditions, signal_type, badge_label, tooltip_message, priority) VALUES
    (NEW.id, 'Low ROAS', 'sales', '[{"metric":"roas","operator":"<","value":1}]'::jsonb, 'critical', 'Pause', 'ROAS is below breakeven. Consider pausing this campaign.', 100),
    (NEW.id, 'Scale ROAS', 'sales', '[{"metric":"roas","operator":">","value":3.5}]'::jsonb, 'positive', 'Scale', 'Strong ROAS — increase budget by 20-30%.', 90),
    (NEW.id, 'High CPL', 'leads', '[{"metric":"cpl","operator":">","value":500}]'::jsonb, 'warning', 'High CPL', 'Cost per lead is above 500. Optimize targeting.', 80),
    (NEW.id, 'Good CPL', 'leads', '[{"metric":"cpl","operator":"<","value":100}]'::jsonb, 'positive', 'Good CPL', 'Cost per lead is excellent — scale this campaign.', 70),
    (NEW.id, 'Ad Fatigue', 'all', '[{"metric":"frequency","operator":">","value":4}]'::jsonb, 'warning', 'Fatigue', 'Frequency too high — refresh creative or expand audience.', 60),
    (NEW.id, 'High CPM', 'awareness', '[{"metric":"cpm","operator":">","value":500}]'::jsonb, 'critical', 'High CPM', 'CPM is very high — review targeting and placements.', 50),
    (NEW.id, 'Low LPV Rate', 'traffic', '[{"metric":"lpv_rate","operator":"<","value":30}]'::jsonb, 'warning', 'Low LPV', 'Landing page view rate is low — check page speed.', 40);
  RETURN NEW;
END;
$$;

CREATE TRIGGER seed_signal_rules_on_workspace
  AFTER INSERT ON public.workspaces
  FOR EACH ROW
  EXECUTE FUNCTION public.seed_default_signal_rules();
