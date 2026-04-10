
-- Column preferences table
CREATE TABLE public.column_preferences (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  preset_name text NOT NULL DEFAULT 'default',
  columns jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(workspace_id, user_id, preset_name)
);

ALTER TABLE public.column_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own column prefs"
  ON public.column_preferences FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() AND is_workspace_member(workspace_id));

CREATE POLICY "Users can insert own column prefs"
  ON public.column_preferences FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid() AND is_workspace_member(workspace_id));

CREATE POLICY "Users can update own column prefs"
  ON public.column_preferences FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() AND is_workspace_member(workspace_id));

CREATE POLICY "Users can delete own column prefs"
  ON public.column_preferences FOR DELETE
  TO authenticated
  USING (user_id = auth.uid() AND is_workspace_member(workspace_id));

CREATE TRIGGER update_column_preferences_updated_at
  BEFORE UPDATE ON public.column_preferences
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Add JSONB column for raw Meta API data and objective/status
ALTER TABLE public.ad_metrics ADD COLUMN IF NOT EXISTS meta_raw jsonb;
ALTER TABLE public.ad_metrics ADD COLUMN IF NOT EXISTS objective text;
ALTER TABLE public.ad_metrics ADD COLUMN IF NOT EXISTS effective_status text;
