-- 1. Extend clients
ALTER TABLE public.clients
  ADD COLUMN IF NOT EXISTS industry text,
  ADD COLUMN IF NOT EXISTS logo_url text,
  ADD COLUMN IF NOT EXISTS contact_name text,
  ADD COLUMN IF NOT EXISTS contact_email text,
  ADD COLUMN IF NOT EXISTS contact_phone text,
  ADD COLUMN IF NOT EXISTS website_url text,
  ADD COLUMN IF NOT EXISTS services text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS monthly_value numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS contract_start date,
  ADD COLUMN IF NOT EXISTS contract_end date,
  ADD COLUMN IF NOT EXISTS assigned_members uuid[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS health_score integer NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'USD',
  ADD COLUMN IF NOT EXISTS notes text,
  ADD COLUMN IF NOT EXISTS last_activity_at timestamptz NOT NULL DEFAULT now();

-- 2. client_communications
CREATE TABLE IF NOT EXISTS public.client_communications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'call',
  summary text NOT NULL,
  logged_by uuid,
  logged_by_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.client_communications TO authenticated;
GRANT ALL ON public.client_communications TO service_role;
ALTER TABLE public.client_communications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ws members read comms" ON public.client_communications FOR SELECT TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members insert comms" ON public.client_communications FOR INSERT TO authenticated WITH CHECK (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members update comms" ON public.client_communications FOR UPDATE TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members delete comms" ON public.client_communications FOR DELETE TO authenticated USING (public.is_workspace_member(workspace_id));

-- 3. client_documents
CREATE TABLE IF NOT EXISTS public.client_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  file_path text NOT NULL,
  file_size bigint,
  folder text NOT NULL DEFAULT 'General',
  uploaded_by uuid,
  uploaded_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.client_documents TO authenticated;
GRANT ALL ON public.client_documents TO service_role;
ALTER TABLE public.client_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ws members read docs" ON public.client_documents FOR SELECT TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members insert docs" ON public.client_documents FOR INSERT TO authenticated WITH CHECK (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members update docs" ON public.client_documents FOR UPDATE TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members delete docs" ON public.client_documents FOR DELETE TO authenticated USING (public.is_workspace_member(workspace_id));

-- 4. onboarding_progress
CREATE TABLE IF NOT EXISTS public.onboarding_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  stage text NOT NULL DEFAULT 'New',
  checklist jsonb NOT NULL DEFAULT '[]'::jsonb,
  assigned_member uuid,
  stage_entered_at timestamptz NOT NULL DEFAULT now(),
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.onboarding_progress TO authenticated;
GRANT ALL ON public.onboarding_progress TO service_role;
ALTER TABLE public.onboarding_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ws members read onboarding" ON public.onboarding_progress FOR SELECT TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members insert onboarding" ON public.onboarding_progress FOR INSERT TO authenticated WITH CHECK (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members update onboarding" ON public.onboarding_progress FOR UPDATE TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members delete onboarding" ON public.onboarding_progress FOR DELETE TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE TRIGGER trg_onboarding_updated_at BEFORE UPDATE ON public.onboarding_progress FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 5. invoices
CREATE TABLE IF NOT EXISTS public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  invoice_number text NOT NULL,
  line_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  subtotal numeric NOT NULL DEFAULT 0,
  tax numeric NOT NULL DEFAULT 0,
  discount numeric NOT NULL DEFAULT 0,
  total numeric NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'USD',
  issue_date date NOT NULL DEFAULT CURRENT_DATE,
  due_date date,
  status text NOT NULL DEFAULT 'pending',
  paid_at timestamptz,
  notes text,
  is_recurring boolean NOT NULL DEFAULT false,
  recurring_frequency text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.invoices TO authenticated;
GRANT ALL ON public.invoices TO service_role;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ws members read invoices" ON public.invoices FOR SELECT TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members insert invoices" ON public.invoices FOR INSERT TO authenticated WITH CHECK (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members update invoices" ON public.invoices FOR UPDATE TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members delete invoices" ON public.invoices FOR DELETE TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE TRIGGER trg_invoices_updated_at BEFORE UPDATE ON public.invoices FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 6. client_portal_access
CREATE TABLE IF NOT EXISTS public.client_portal_access (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  portal_email text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  visible_sections text[] NOT NULL DEFAULT '{}',
  last_login timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.client_portal_access TO authenticated;
GRANT ALL ON public.client_portal_access TO service_role;
ALTER TABLE public.client_portal_access ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ws members read portal" ON public.client_portal_access FOR SELECT TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members insert portal" ON public.client_portal_access FOR INSERT TO authenticated WITH CHECK (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members update portal" ON public.client_portal_access FOR UPDATE TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members delete portal" ON public.client_portal_access FOR DELETE TO authenticated USING (public.is_workspace_member(workspace_id));

-- 7. health snapshots for trend chart
CREATE TABLE IF NOT EXISTS public.client_health_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  period date NOT NULL,
  score integer NOT NULL,
  breakdown jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (client_id, period)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.client_health_history TO authenticated;
GRANT ALL ON public.client_health_history TO service_role;
ALTER TABLE public.client_health_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ws members read health" ON public.client_health_history FOR SELECT TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members insert health" ON public.client_health_history FOR INSERT TO authenticated WITH CHECK (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members update health" ON public.client_health_history FOR UPDATE TO authenticated USING (public.is_workspace_member(workspace_id));
CREATE POLICY "ws members delete health" ON public.client_health_history FOR DELETE TO authenticated USING (public.is_workspace_member(workspace_id));