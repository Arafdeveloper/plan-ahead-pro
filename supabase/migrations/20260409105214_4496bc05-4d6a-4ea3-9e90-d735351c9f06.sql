
-- Create social_conversations table
CREATE TABLE public.social_conversations (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  platform text NOT NULL CHECK (platform IN ('facebook', 'instagram', 'whatsapp')),
  sender_id text NOT NULL,
  sender_name text,
  message text NOT NULL,
  direction text NOT NULL DEFAULT 'inbound' CHECK (direction IN ('inbound', 'outbound')),
  is_read boolean NOT NULL DEFAULT false,
  lead_id uuid REFERENCES public.leads(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX idx_social_conversations_workspace ON public.social_conversations(workspace_id);
CREATE INDEX idx_social_conversations_sender ON public.social_conversations(workspace_id, sender_id, platform);
CREATE INDEX idx_social_conversations_created ON public.social_conversations(created_at DESC);

-- Enable RLS
ALTER TABLE public.social_conversations ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Members can view conversations"
  ON public.social_conversations FOR SELECT
  TO authenticated
  USING (is_workspace_member(workspace_id));

CREATE POLICY "Members can insert conversations"
  ON public.social_conversations FOR INSERT
  TO authenticated
  WITH CHECK (is_workspace_member(workspace_id));

CREATE POLICY "Members can update conversations"
  ON public.social_conversations FOR UPDATE
  TO authenticated
  USING (is_workspace_member(workspace_id));

-- Webhook insert policy (anon for incoming webhooks via edge function with service role)
CREATE POLICY "Service can insert conversations"
  ON public.social_conversations FOR INSERT
  TO anon
  WITH CHECK (EXISTS (SELECT 1 FROM public.workspaces WHERE id = workspace_id));

-- Enable Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.social_conversations;
