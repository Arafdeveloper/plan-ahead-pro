
-- Restrict OAuth token columns from regular workspace members.
-- Edge Functions use service_role and bypass column-level grants, so they continue to work.
REVOKE SELECT (access_token, refresh_token) ON public.ad_connections FROM authenticated, anon;
REVOKE SELECT (access_token) ON public.connected_pages FROM authenticated, anon;

-- Explicitly prevent any future role escalation via direct UPDATE on workspace_members.
-- (No UPDATE policy exists, but we add a deny-all policy to make intent explicit.)
CREATE POLICY "No self role updates"
  ON public.workspace_members
  FOR UPDATE
  TO authenticated
  USING (false)
  WITH CHECK (false);
