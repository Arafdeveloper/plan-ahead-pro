
-- 1) Hide OAuth tokens from non-service roles via column-level privileges.
REVOKE SELECT (access_token, refresh_token) ON public.ad_connections FROM anon, authenticated;
REVOKE SELECT (access_token) ON public.connected_pages FROM anon, authenticated;

-- 2) ad_metrics: explicit UPDATE/DELETE for workspace members
CREATE POLICY "Members can update ad metrics"
  ON public.ad_metrics FOR UPDATE TO authenticated
  USING (is_workspace_member(workspace_id))
  WITH CHECK (is_workspace_member(workspace_id));

CREATE POLICY "Members can delete ad metrics"
  ON public.ad_metrics FOR DELETE TO authenticated
  USING (is_workspace_member(workspace_id));

-- 3) recordings: add INSERT/DELETE policies (SELECT already exists)
CREATE POLICY "Members can insert recordings"
  ON public.recordings FOR INSERT TO authenticated
  WITH CHECK (is_workspace_member(workspace_id));

CREATE POLICY "Members can delete recordings"
  ON public.recordings FOR DELETE TO authenticated
  USING (is_workspace_member(workspace_id));

-- 4) Restrict SECURITY DEFINER functions that should never be called by clients
REVOKE EXECUTE ON FUNCTION public.purge_old_trashed_clients() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.seed_default_labels() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.seed_default_signal_rules() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated, PUBLIC;

-- has_role / is_workspace_member are used inside RLS policies, so they need to remain
-- callable by the authenticated role. Just remove anon access.
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_workspace_member(uuid) FROM anon, PUBLIC;
