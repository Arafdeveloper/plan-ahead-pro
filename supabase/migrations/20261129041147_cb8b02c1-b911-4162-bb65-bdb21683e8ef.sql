CREATE OR REPLACE FUNCTION public.team_member_can_view_assigned_ads(_workspace_id uuid, _account_id text)
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.team_members tm
    WHERE tm.workspace_id = _workspace_id
      AND tm.invited_user_id = (SELECT auth.uid())
      AND tm.is_active = true
      AND (tm.permissions @> ARRAY['view_reports']::text[] OR tm.permissions @> ARRAY['view_ads']::text[])
      AND EXISTS (
        SELECT 1
        FROM unnest(tm.assigned_clients) AS assigned(client_id)
        WHERE COALESCE(tm.client_ad_accounts -> assigned.client_id::text, '[]'::jsonb) ? _account_id
      )
  )
$$;
REVOKE EXECUTE ON FUNCTION public.team_member_can_view_assigned_ads(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.team_member_can_view_assigned_ads(uuid, text) TO authenticated, service_role;

DROP POLICY IF EXISTS "Team members read assigned ad metrics" ON public.ad_metrics;
DROP POLICY IF EXISTS "Members can view ad metrics" ON public.ad_metrics;
DROP POLICY IF EXISTS "Portal clients can view assigned ad metrics" ON public.ad_metrics;
DROP POLICY IF EXISTS "portal client reads ad metrics" ON public.ad_metrics;
CREATE POLICY "Members and clients read authorized ad metrics" ON public.ad_metrics FOR SELECT TO authenticated USING (
  public.is_workspace_member(workspace_id)
  OR public.team_member_can_view_assigned_ads(workspace_id, account_id)
  OR (public.portal_can(workspace_id, 'ads', 'view') AND public.portal_has_campaign(workspace_id, campaign_id) AND public.portal_has_account(workspace_id, account_id))
  OR (public.portal_can(workspace_id, 'ads', 'view') AND public.portal_has_campaign(workspace_id, COALESCE(campaign_id, '')))
);

DROP POLICY IF EXISTS "Team members read own active member record" ON public.team_members;
DROP POLICY IF EXISTS "ws members read team_members" ON public.team_members;
CREATE POLICY "Workspace members and team users read permitted member records" ON public.team_members FOR SELECT TO authenticated USING (
  public.is_workspace_member(workspace_id)
  OR (invited_user_id = (SELECT auth.uid()) AND is_active = true)
);

DROP POLICY IF EXISTS "Team members read their own workspace link" ON public.workspace_members;
DROP POLICY IF EXISTS "Members can view workspace members" ON public.workspace_members;
CREATE POLICY "Workspace members read membership links" ON public.workspace_members FOR SELECT TO authenticated USING (
  public.is_workspace_member(workspace_id)
  OR (user_id = (SELECT auth.uid()) AND role = 'team')
);