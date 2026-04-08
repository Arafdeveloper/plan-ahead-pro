
-- Fix 1: Add policies to user_roles
CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Fix 2: Tighten anon insert on sessions — require valid workspace_id
DROP POLICY "Anon can insert sessions" ON public.sessions;
CREATE POLICY "Tracking script can insert sessions"
  ON public.sessions FOR INSERT
  TO anon
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.workspaces WHERE id = workspace_id)
  );

-- Fix 3: Tighten anon insert on events — require valid workspace_id
DROP POLICY "Anon can insert events" ON public.events;
CREATE POLICY "Tracking script can insert events"
  ON public.events FOR INSERT
  TO anon
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.workspaces WHERE id = workspace_id)
  );
