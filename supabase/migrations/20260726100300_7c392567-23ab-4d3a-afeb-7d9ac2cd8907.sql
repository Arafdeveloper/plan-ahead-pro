-- 1. TEAM MEMBERS
CREATE TABLE public.team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  full_name text NOT NULL,
  email text NOT NULL,
  avatar_url text,
  role text NOT NULL DEFAULT 'Media Buyer',
  department text,
  permissions text[] NOT NULL DEFAULT '{}',
  assigned_clients uuid[] NOT NULL DEFAULT '{}',
  is_active boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'offline',
  invited_user_id uuid,
  joined_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.team_members TO authenticated;
GRANT ALL ON public.team_members TO service_role;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ws members read team_members" ON public.team_members FOR SELECT TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members insert team_members" ON public.team_members FOR INSERT TO authenticated WITH CHECK (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members update team_members" ON public.team_members FOR UPDATE TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members delete team_members" ON public.team_members FOR DELETE TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE TRIGGER trg_team_members_updated BEFORE UPDATE ON public.team_members FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX idx_team_members_ws ON public.team_members(workspace_id);

-- 2. TEAM TASKS
CREATE TABLE public.team_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  client_id uuid,
  title text NOT NULL,
  description text,
  assignee_ids uuid[] NOT NULL DEFAULT '{}',
  priority text NOT NULL DEFAULT 'Medium',
  type text,
  status text NOT NULL DEFAULT 'To Do',
  due_date timestamptz,
  checklist jsonb NOT NULL DEFAULT '[]'::jsonb,
  attachments jsonb NOT NULL DEFAULT '[]'::jsonb,
  position integer NOT NULL DEFAULT 0,
  client_rating numeric,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.team_tasks TO authenticated;
GRANT ALL ON public.team_tasks TO service_role;
ALTER TABLE public.team_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ws members read team_tasks" ON public.team_tasks FOR SELECT TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members insert team_tasks" ON public.team_tasks FOR INSERT TO authenticated WITH CHECK (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members update team_tasks" ON public.team_tasks FOR UPDATE TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members delete team_tasks" ON public.team_tasks FOR DELETE TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE TRIGGER trg_team_tasks_updated BEFORE UPDATE ON public.team_tasks FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX idx_team_tasks_ws ON public.team_tasks(workspace_id);

CREATE OR REPLACE FUNCTION public.handle_team_task_completion()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF NEW.status = 'Done' AND (OLD.status IS DISTINCT FROM 'Done') THEN
    NEW.completed_at := now();
  ELSIF NEW.status <> 'Done' THEN
    NEW.completed_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_team_tasks_complete BEFORE UPDATE ON public.team_tasks FOR EACH ROW EXECUTE FUNCTION public.handle_team_task_completion();

-- 3. TASK COMMENTS
CREATE TABLE public.task_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  task_id uuid NOT NULL REFERENCES public.team_tasks(id) ON DELETE CASCADE,
  member_id uuid,
  author_name text,
  comment text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.task_comments TO authenticated;
GRANT ALL ON public.task_comments TO service_role;
ALTER TABLE public.task_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ws members read task_comments" ON public.task_comments FOR SELECT TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members insert task_comments" ON public.task_comments FOR INSERT TO authenticated WITH CHECK (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members delete task_comments" ON public.task_comments FOR DELETE TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE INDEX idx_task_comments_task ON public.task_comments(task_id);

-- 4. TASK ACTIVITY
CREATE TABLE public.task_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  task_id uuid NOT NULL REFERENCES public.team_tasks(id) ON DELETE CASCADE,
  member_id uuid,
  actor_name text,
  action text NOT NULL,
  from_value text,
  to_value text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.task_activity TO authenticated;
GRANT ALL ON public.task_activity TO service_role;
ALTER TABLE public.task_activity ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ws members read task_activity" ON public.task_activity FOR SELECT TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members insert task_activity" ON public.task_activity FOR INSERT TO authenticated WITH CHECK (public.is_workspace_member(workspace_id));
CREATE INDEX idx_task_activity_task ON public.task_activity(task_id);

-- 5. TIME ENTRIES
CREATE TABLE public.time_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  member_id uuid,
  client_id uuid,
  task_id uuid,
  start_time timestamptz NOT NULL DEFAULT now(),
  end_time timestamptz,
  duration_minutes integer,
  is_billable boolean NOT NULL DEFAULT true,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.time_entries TO authenticated;
GRANT ALL ON public.time_entries TO service_role;
ALTER TABLE public.time_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ws members read time_entries" ON public.time_entries FOR SELECT TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members insert time_entries" ON public.time_entries FOR INSERT TO authenticated WITH CHECK (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members update time_entries" ON public.time_entries FOR UPDATE TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members delete time_entries" ON public.time_entries FOR DELETE TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE TRIGGER trg_time_entries_updated BEFORE UPDATE ON public.time_entries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX idx_time_entries_ws ON public.time_entries(workspace_id);

-- 6. PERFORMANCE METRICS
CREATE TABLE public.performance_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  member_id uuid NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL,
  tasks_completed integer NOT NULL DEFAULT 0,
  tasks_on_time integer NOT NULL DEFAULT 0,
  avg_response_minutes integer NOT NULL DEFAULT 0,
  client_rating numeric NOT NULL DEFAULT 0,
  hours_logged numeric NOT NULL DEFAULT 0,
  performance_score numeric NOT NULL DEFAULT 0,
  calculated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.performance_metrics TO authenticated;
GRANT ALL ON public.performance_metrics TO service_role;
ALTER TABLE public.performance_metrics ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ws members read performance_metrics" ON public.performance_metrics FOR SELECT TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members insert performance_metrics" ON public.performance_metrics FOR INSERT TO authenticated WITH CHECK (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members update performance_metrics" ON public.performance_metrics FOR UPDATE TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE UNIQUE INDEX idx_perf_unique ON public.performance_metrics(workspace_id, member_id, period_start, period_end);

-- 7. ATTENDANCE
CREATE TABLE public.attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  member_id uuid NOT NULL,
  date date NOT NULL DEFAULT CURRENT_DATE,
  check_in timestamptz,
  check_out timestamptz,
  status text NOT NULL DEFAULT 'present',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.attendance TO authenticated;
GRANT ALL ON public.attendance TO service_role;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ws members read attendance" ON public.attendance FOR SELECT TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members insert attendance" ON public.attendance FOR INSERT TO authenticated WITH CHECK (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members update attendance" ON public.attendance FOR UPDATE TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members delete attendance" ON public.attendance FOR DELETE TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE TRIGGER trg_attendance_updated BEFORE UPDATE ON public.attendance FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE UNIQUE INDEX idx_attendance_unique ON public.attendance(workspace_id, member_id, date);

-- 8. LEAVE REQUESTS
CREATE TABLE public.leave_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  member_id uuid NOT NULL,
  leave_type text NOT NULL DEFAULT 'Casual',
  start_date date NOT NULL,
  end_date date NOT NULL,
  reason text,
  status text NOT NULL DEFAULT 'pending',
  approved_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.leave_requests TO authenticated;
GRANT ALL ON public.leave_requests TO service_role;
ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ws members read leave_requests" ON public.leave_requests FOR SELECT TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members insert leave_requests" ON public.leave_requests FOR INSERT TO authenticated WITH CHECK (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members update leave_requests" ON public.leave_requests FOR UPDATE TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members delete leave_requests" ON public.leave_requests FOR DELETE TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE TRIGGER trg_leave_requests_updated BEFORE UPDATE ON public.leave_requests FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 9. HOLIDAYS
CREATE TABLE public.holidays (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  name text NOT NULL,
  date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.holidays TO authenticated;
GRANT ALL ON public.holidays TO service_role;
ALTER TABLE public.holidays ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ws members read holidays" ON public.holidays FOR SELECT TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members insert holidays" ON public.holidays FOR INSERT TO authenticated WITH CHECK (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members update holidays" ON public.holidays FOR UPDATE TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members delete holidays" ON public.holidays FOR DELETE TO authenticated USING (public.is_workspace_member(workspace_id));