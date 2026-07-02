
CREATE TABLE public.linkedin_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  linkedin_url TEXT,
  company TEXT,
  position TEXT,
  location TEXT,
  email TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'To reach out',
  temperature TEXT NOT NULL DEFAULT 'Warm',
  follow_up_date DATE,
  days_in_stage INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.linkedin_leads TO authenticated;
GRANT ALL ON public.linkedin_leads TO service_role;

ALTER TABLE public.linkedin_leads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Workspace members can view linkedin leads"
  ON public.linkedin_leads FOR SELECT TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace members can insert linkedin leads"
  ON public.linkedin_leads FOR INSERT TO authenticated
  WITH CHECK (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace members can update linkedin leads"
  ON public.linkedin_leads FOR UPDATE TO authenticated
  USING (public.is_workspace_member(workspace_id))
  WITH CHECK (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace members can delete linkedin leads"
  ON public.linkedin_leads FOR DELETE TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE TRIGGER update_linkedin_leads_updated_at
  BEFORE UPDATE ON public.linkedin_leads
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_linkedin_leads_workspace_status ON public.linkedin_leads(workspace_id, status);
