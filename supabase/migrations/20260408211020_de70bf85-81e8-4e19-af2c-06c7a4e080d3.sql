
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ══════════════════════════════════════════════════
-- 1. PROFILES (extends auth.users)
-- ══════════════════════════════════════════════════
CREATE TABLE public.profiles (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL UNIQUE,
  full_name   TEXT,
  email       TEXT UNIQUE NOT NULL,
  avatar_url  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, full_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Updated_at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ══════════════════════════════════════════════════
-- 2. USER ROLES (separate table for security)
-- ══════════════════════════════════════════════════
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

CREATE TABLE public.user_roles (
  id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  role    app_role NOT NULL,
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- ══════════════════════════════════════════════════
-- 3. WORKSPACES
-- ══════════════════════════════════════════════════
CREATE TABLE public.workspaces (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  owner_id   UUID NOT NULL,
  plan       TEXT NOT NULL DEFAULT 'free',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER update_workspaces_updated_at
  BEFORE UPDATE ON public.workspaces
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ══════════════════════════════════════════════════
-- 4. WORKSPACE MEMBERS
-- ══════════════════════════════════════════════════
CREATE TABLE public.workspace_members (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id      UUID NOT NULL,
  role         TEXT NOT NULL DEFAULT 'agent',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, user_id)
);

ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;

-- Helper function: check workspace membership (avoids recursive RLS)
CREATE OR REPLACE FUNCTION public.is_workspace_member(_workspace_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.workspace_members
    WHERE workspace_id = _workspace_id AND user_id = auth.uid()
  )
$$;

-- Workspace policies (members can view)
CREATE POLICY "Members can view their workspaces"
  ON public.workspaces FOR SELECT
  TO authenticated
  USING (public.is_workspace_member(id) OR owner_id = auth.uid());

CREATE POLICY "Owners can update their workspace"
  ON public.workspaces FOR UPDATE
  TO authenticated
  USING (owner_id = auth.uid());

CREATE POLICY "Authenticated users can create workspaces"
  ON public.workspaces FOR INSERT
  TO authenticated
  WITH CHECK (owner_id = auth.uid());

-- Workspace members policies
CREATE POLICY "Members can view workspace members"
  ON public.workspace_members FOR SELECT
  TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Members can be added by workspace owner"
  ON public.workspace_members FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE id = workspace_id AND owner_id = auth.uid()
    )
  );

CREATE POLICY "Workspace owners can remove members"
  ON public.workspace_members FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE id = workspace_id AND owner_id = auth.uid()
    )
  );

-- ══════════════════════════════════════════════════
-- 5. AD CONNECTIONS
-- ══════════════════════════════════════════════════
CREATE TABLE public.ad_connections (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id  UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  platform      TEXT NOT NULL,
  access_token  TEXT,
  refresh_token TEXT,
  account_id    TEXT,
  account_name  TEXT,
  expires_at    TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.ad_connections ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER update_ad_connections_updated_at
  BEFORE UPDATE ON public.ad_connections
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE POLICY "Members can view ad connections"
  ON public.ad_connections FOR SELECT
  TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Members can manage ad connections"
  ON public.ad_connections FOR INSERT
  TO authenticated
  WITH CHECK (public.is_workspace_member(workspace_id));

CREATE POLICY "Members can update ad connections"
  ON public.ad_connections FOR UPDATE
  TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Members can delete ad connections"
  ON public.ad_connections FOR DELETE
  TO authenticated
  USING (public.is_workspace_member(workspace_id));

-- ══════════════════════════════════════════════════
-- 6. AD METRICS (daily snapshots)
-- ══════════════════════════════════════════════════
CREATE TABLE public.ad_metrics (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id  UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  platform      TEXT NOT NULL,
  campaign_id   TEXT,
  campaign_name TEXT,
  ad_set_id     TEXT,
  ad_set_name   TEXT,
  ad_id         TEXT,
  ad_name       TEXT,
  date          DATE NOT NULL,
  spend         NUMERIC NOT NULL DEFAULT 0,
  impressions   BIGINT NOT NULL DEFAULT 0,
  clicks        BIGINT NOT NULL DEFAULT 0,
  conversions   BIGINT NOT NULL DEFAULT 0,
  revenue       NUMERIC NOT NULL DEFAULT 0,
  ctr           NUMERIC,
  cpa           NUMERIC,
  roas          NUMERIC,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.ad_metrics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view ad metrics"
  ON public.ad_metrics FOR SELECT
  TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Members can insert ad metrics"
  ON public.ad_metrics FOR INSERT
  TO authenticated
  WITH CHECK (public.is_workspace_member(workspace_id));

-- ══════════════════════════════════════════════════
-- 7. ORDERS
-- ══════════════════════════════════════════════════
CREATE TABLE public.orders (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  order_ref    TEXT,
  date         DATE NOT NULL,
  revenue      NUMERIC NOT NULL,
  cost         NUMERIC NOT NULL DEFAULT 0,
  ad_spend     NUMERIC NOT NULL DEFAULT 0,
  profit       NUMERIC,
  status       TEXT NOT NULL DEFAULT 'paid',
  source       TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER update_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Auto-compute profit trigger
CREATE OR REPLACE FUNCTION public.compute_profit()
RETURNS TRIGGER AS $$
BEGIN
  NEW.profit := NEW.revenue - NEW.cost - NEW.ad_spend;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER trg_compute_profit
  BEFORE INSERT OR UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.compute_profit();

CREATE POLICY "Members can view orders"
  ON public.orders FOR SELECT
  TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Members can insert orders"
  ON public.orders FOR INSERT
  TO authenticated
  WITH CHECK (public.is_workspace_member(workspace_id));

CREATE POLICY "Members can update orders"
  ON public.orders FOR UPDATE
  TO authenticated
  USING (public.is_workspace_member(workspace_id));

-- ══════════════════════════════════════════════════
-- 8. SESSIONS (visitor tracking)
-- ══════════════════════════════════════════════════
CREATE TABLE public.sessions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id  UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  session_token TEXT UNIQUE NOT NULL,
  page_url      TEXT,
  referrer      TEXT,
  utm_source    TEXT,
  utm_medium    TEXT,
  utm_campaign  TEXT,
  device        TEXT,
  country       TEXT,
  started_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at      TIMESTAMPTZ,
  duration_sec  INT,
  bounced       BOOLEAN DEFAULT true
);

ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view sessions"
  ON public.sessions FOR SELECT
  TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Anon can insert sessions"
  ON public.sessions FOR INSERT
  TO anon
  WITH CHECK (true);

-- ══════════════════════════════════════════════════
-- 9. EVENTS (clicks, scrolls, pageviews)
-- ══════════════════════════════════════════════════
CREATE TABLE public.events (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id    UUID REFERENCES public.sessions(id) ON DELETE CASCADE,
  workspace_id  UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  event_type    TEXT NOT NULL,
  page_url      TEXT,
  element_id    TEXT,
  element_class TEXT,
  x_pct         INT,
  y_pct         INT,
  scroll_depth  INT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view events"
  ON public.events FOR SELECT
  TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Anon can insert events"
  ON public.events FOR INSERT
  TO anon
  WITH CHECK (true);

-- ══════════════════════════════════════════════════
-- 10. RECORDINGS (session replay)
-- ══════════════════════════════════════════════════
CREATE TABLE public.recordings (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id   UUID REFERENCES public.sessions(id) ON DELETE CASCADE,
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  storage_path TEXT,
  duration_sec INT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.recordings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view recordings"
  ON public.recordings FOR SELECT
  TO authenticated
  USING (public.is_workspace_member(workspace_id));

-- ══════════════════════════════════════════════════
-- 11. LEADS
-- ══════════════════════════════════════════════════
CREATE TABLE public.leads (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name         TEXT,
  email        TEXT,
  phone        TEXT,
  source       TEXT,
  status       TEXT NOT NULL DEFAULT 'new',
  assigned_to  UUID,
  notes        TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER update_leads_updated_at
  BEFORE UPDATE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE POLICY "Members can view leads"
  ON public.leads FOR SELECT
  TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Members can insert leads"
  ON public.leads FOR INSERT
  TO authenticated
  WITH CHECK (public.is_workspace_member(workspace_id));

CREATE POLICY "Members can update leads"
  ON public.leads FOR UPDATE
  TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Members can delete leads"
  ON public.leads FOR DELETE
  TO authenticated
  USING (public.is_workspace_member(workspace_id));

-- ══════════════════════════════════════════════════
-- 12. AI INSIGHTS
-- ══════════════════════════════════════════════════
CREATE TABLE public.insights (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  type         TEXT NOT NULL,
  severity     TEXT NOT NULL,
  title        TEXT NOT NULL,
  description  TEXT,
  entity_type  TEXT,
  entity_id    TEXT,
  action_taken BOOLEAN NOT NULL DEFAULT false,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.insights ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view insights"
  ON public.insights FOR SELECT
  TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Members can update insights"
  ON public.insights FOR UPDATE
  TO authenticated
  USING (public.is_workspace_member(workspace_id));

-- ══════════════════════════════════════════════════
-- INDEXES
-- ══════════════════════════════════════════════════
CREATE INDEX idx_ad_metrics_workspace_date ON public.ad_metrics(workspace_id, date DESC);
CREATE INDEX idx_orders_workspace_date ON public.orders(workspace_id, date DESC);
CREATE INDEX idx_events_session ON public.events(session_id, created_at);
CREATE INDEX idx_leads_workspace ON public.leads(workspace_id, status);
CREATE INDEX idx_insights_workspace ON public.insights(workspace_id, created_at DESC);
CREATE INDEX idx_sessions_workspace ON public.sessions(workspace_id, started_at DESC);
CREATE INDEX idx_workspace_members_user ON public.workspace_members(user_id);
