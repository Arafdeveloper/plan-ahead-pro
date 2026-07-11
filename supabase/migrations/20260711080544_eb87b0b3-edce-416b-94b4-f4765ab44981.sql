
CREATE TABLE public.checklist_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id uuid,
  channel text NOT NULL,
  item_key text NOT NULL,
  is_completed boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, channel, item_key)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.checklist_progress TO authenticated;
GRANT ALL ON public.checklist_progress TO service_role;

ALTER TABLE public.checklist_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members view checklist" ON public.checklist_progress
  FOR SELECT TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "Members insert checklist" ON public.checklist_progress
  FOR INSERT TO authenticated WITH CHECK (public.is_workspace_member(workspace_id));
CREATE POLICY "Members update checklist" ON public.checklist_progress
  FOR UPDATE TO authenticated USING (public.is_workspace_member(workspace_id))
  WITH CHECK (public.is_workspace_member(workspace_id));
CREATE POLICY "Members delete checklist" ON public.checklist_progress
  FOR DELETE TO authenticated USING (public.is_workspace_member(workspace_id));

CREATE TRIGGER trg_checklist_progress_updated_at
  BEFORE UPDATE ON public.checklist_progress
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
