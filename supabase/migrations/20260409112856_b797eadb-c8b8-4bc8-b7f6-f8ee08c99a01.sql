
-- Create connected_pages table
CREATE TABLE public.connected_pages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  page_id TEXT NOT NULL,
  page_name TEXT,
  page_picture_url TEXT,
  platform TEXT NOT NULL DEFAULT 'facebook',
  access_token TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(workspace_id, page_id)
);

-- Enable RLS
ALTER TABLE public.connected_pages ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Members can view connected pages"
  ON public.connected_pages FOR SELECT
  TO authenticated
  USING (is_workspace_member(workspace_id));

CREATE POLICY "Members can insert connected pages"
  ON public.connected_pages FOR INSERT
  TO authenticated
  WITH CHECK (is_workspace_member(workspace_id));

CREATE POLICY "Members can update connected pages"
  ON public.connected_pages FOR UPDATE
  TO authenticated
  USING (is_workspace_member(workspace_id));

CREATE POLICY "Members can delete connected pages"
  ON public.connected_pages FOR DELETE
  TO authenticated
  USING (is_workspace_member(workspace_id));

-- Add page_id column to social_conversations
ALTER TABLE public.social_conversations
  ADD COLUMN page_id TEXT;

-- Index for filtering
CREATE INDEX idx_social_conversations_page_id ON public.social_conversations(page_id);
CREATE INDEX idx_connected_pages_workspace ON public.connected_pages(workspace_id);

-- Add to realtime
ALTER PUBLICATION supabase_realtime ADD TABLE connected_pages;
