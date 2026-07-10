
CREATE TABLE public.personal_goals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  goal_type TEXT NOT NULL,
  target_value NUMERIC NOT NULL,
  current_value NUMERIC NOT NULL DEFAULT 0,
  timeframe TEXT NOT NULL,
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  end_date DATE NOT NULL,
  baseline JSONB DEFAULT '{}'::jsonb,
  free_hours_per_day NUMERIC DEFAULT 2,
  current_tasks JSONB DEFAULT '[]'::jsonb,
  ai_plan JSONB,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.personal_goals TO authenticated;
GRANT ALL ON public.personal_goals TO service_role;
ALTER TABLE public.personal_goals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ws members manage personal_goals" ON public.personal_goals FOR ALL
  USING (public.is_workspace_member(workspace_id)) WITH CHECK (public.is_workspace_member(workspace_id));
CREATE TRIGGER trg_personal_goals_updated BEFORE UPDATE ON public.personal_goals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.daily_action_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  goal_id UUID NOT NULL REFERENCES public.personal_goals(id) ON DELETE CASCADE,
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  task_title TEXT NOT NULL,
  category TEXT,
  target_count INTEGER NOT NULL DEFAULT 1,
  completed_count INTEGER NOT NULL DEFAULT 0,
  est_minutes INTEGER DEFAULT 15,
  done BOOLEAN NOT NULL DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.daily_action_items TO authenticated;
GRANT ALL ON public.daily_action_items TO service_role;
ALTER TABLE public.daily_action_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ws members manage daily_action_items" ON public.daily_action_items FOR ALL
  USING (public.is_workspace_member(workspace_id)) WITH CHECK (public.is_workspace_member(workspace_id));
CREATE INDEX idx_daily_action_items_goal_date ON public.daily_action_items(goal_id, date);

CREATE TABLE public.content_calendar_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  goal_id UUID NOT NULL REFERENCES public.personal_goals(id) ON DELETE CASCADE,
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  scheduled_date DATE NOT NULL,
  platform TEXT,
  content_type TEXT,
  topic TEXT NOT NULL,
  hook TEXT,
  status TEXT NOT NULL DEFAULT 'planned',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.content_calendar_items TO authenticated;
GRANT ALL ON public.content_calendar_items TO service_role;
ALTER TABLE public.content_calendar_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ws members manage content_calendar_items" ON public.content_calendar_items FOR ALL
  USING (public.is_workspace_member(workspace_id)) WITH CHECK (public.is_workspace_member(workspace_id));
CREATE INDEX idx_content_calendar_goal_date ON public.content_calendar_items(goal_id, scheduled_date);
