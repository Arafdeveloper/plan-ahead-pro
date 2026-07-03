
CREATE TABLE public.proposals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  created_by UUID NOT NULL,
  client_name TEXT NOT NULL,
  client_company TEXT,
  client_email TEXT,
  service_type TEXT NOT NULL,
  scope JSONB NOT NULL DEFAULT '[]'::jsonb,
  pricing JSONB NOT NULL DEFAULT '{}'::jsonb,
  language TEXT NOT NULL DEFAULT 'en',
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'draft',
  share_token UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  signed_name TEXT,
  signature_data_url TEXT,
  signed_at TIMESTAMPTZ,
  signed_ip TEXT,
  viewed_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.proposals TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.proposals TO authenticated;
GRANT ALL ON public.proposals TO service_role;

ALTER TABLE public.proposals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Workspace members can view proposals"
  ON public.proposals FOR SELECT
  TO authenticated
  USING (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace members can insert proposals"
  ON public.proposals FOR INSERT
  TO authenticated
  WITH CHECK (public.is_workspace_member(workspace_id) AND created_by = auth.uid());

CREATE POLICY "Workspace members can update proposals"
  ON public.proposals FOR UPDATE
  TO authenticated
  USING (public.is_workspace_member(workspace_id))
  WITH CHECK (public.is_workspace_member(workspace_id));

CREATE POLICY "Workspace members can delete proposals"
  ON public.proposals FOR DELETE
  TO authenticated
  USING (public.is_workspace_member(workspace_id));

-- Public signing: allow anon to update signature fields when they know the share_token.
-- We expose a SECURITY DEFINER RPC for both read and sign to keep the surface tight.

CREATE OR REPLACE FUNCTION public.get_proposal_by_token(_token UUID)
RETURNS SETOF public.proposals
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- mark viewed the first time
  UPDATE public.proposals
    SET viewed_at = COALESCE(viewed_at, now())
    WHERE share_token = _token;
  RETURN QUERY SELECT * FROM public.proposals WHERE share_token = _token LIMIT 1;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_proposal_by_token(UUID) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.sign_proposal(
  _token UUID,
  _name TEXT,
  _signature TEXT,
  _ip TEXT
)
RETURNS public.proposals
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result public.proposals;
BEGIN
  UPDATE public.proposals
    SET signed_name = _name,
        signature_data_url = _signature,
        signed_at = now(),
        signed_ip = _ip,
        status = 'signed',
        updated_at = now()
    WHERE share_token = _token
      AND status <> 'signed'
    RETURNING * INTO result;
  RETURN result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.sign_proposal(UUID, TEXT, TEXT, TEXT) TO anon, authenticated;

CREATE TRIGGER update_proposals_updated_at
  BEFORE UPDATE ON public.proposals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_proposals_workspace ON public.proposals(workspace_id);
CREATE INDEX idx_proposals_token ON public.proposals(share_token);
