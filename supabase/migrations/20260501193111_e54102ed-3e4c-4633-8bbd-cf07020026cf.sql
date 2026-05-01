-- 1) Soft-delete, position, pinning on clients
ALTER TABLE public.clients
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS position integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_pinned boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_clients_workspace_active
  ON public.clients (workspace_id, is_pinned DESC, position ASC)
  WHERE deleted_at IS NULL;

-- 2) Routine tasks (permanent, no due date)
CREATE TABLE IF NOT EXISTS public.routine_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  client_id uuid NOT NULL,
  title text NOT NULL,
  position integer NOT NULL DEFAULT 0,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.routine_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view routine tasks"
  ON public.routine_tasks FOR SELECT TO authenticated
  USING (is_workspace_member(workspace_id));

CREATE POLICY "Members can create routine tasks"
  ON public.routine_tasks FOR INSERT TO authenticated
  WITH CHECK (is_workspace_member(workspace_id));

CREATE POLICY "Members can update routine tasks"
  ON public.routine_tasks FOR UPDATE TO authenticated
  USING (is_workspace_member(workspace_id));

CREATE POLICY "Members can delete routine tasks"
  ON public.routine_tasks FOR DELETE TO authenticated
  USING (is_workspace_member(workspace_id));

CREATE TRIGGER update_routine_tasks_updated_at
  BEFORE UPDATE ON public.routine_tasks
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_routine_tasks_client
  ON public.routine_tasks (workspace_id, client_id, position);

-- 3) Daily completion tracking
CREATE TABLE IF NOT EXISTS public.daily_completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  routine_task_id uuid NOT NULL REFERENCES public.routine_tasks(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL,
  completed_date date NOT NULL DEFAULT CURRENT_DATE,
  completed_by uuid,
  completed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (routine_task_id, completed_date)
);

ALTER TABLE public.daily_completions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view daily completions"
  ON public.daily_completions FOR SELECT TO authenticated
  USING (is_workspace_member(workspace_id));

CREATE POLICY "Members can create daily completions"
  ON public.daily_completions FOR INSERT TO authenticated
  WITH CHECK (is_workspace_member(workspace_id));

CREATE POLICY "Members can delete daily completions"
  ON public.daily_completions FOR DELETE TO authenticated
  USING (is_workspace_member(workspace_id));

CREATE INDEX IF NOT EXISTS idx_daily_completions_lookup
  ON public.daily_completions (workspace_id, completed_date);

-- 4) Auto-purge clients in trash > 30 days (function only; can be called from app or cron)
CREATE OR REPLACE FUNCTION public.purge_old_trashed_clients()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.tasks
  WHERE client_id IN (
    SELECT id FROM public.clients
    WHERE deleted_at IS NOT NULL
      AND deleted_at < (now() - interval '30 days')
  );
  DELETE FROM public.clients
  WHERE deleted_at IS NOT NULL
    AND deleted_at < (now() - interval '30 days');
END;
$$;