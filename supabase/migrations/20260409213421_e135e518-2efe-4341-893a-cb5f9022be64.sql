
-- Create labels table
CREATE TABLE public.labels (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#7c3aed',
  icon TEXT NOT NULL DEFAULT '🏷',
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create conversation_labels junction table
CREATE TABLE public.conversation_labels (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES public.social_conversations(id) ON DELETE CASCADE,
  label_id UUID NOT NULL REFERENCES public.labels(id) ON DELETE CASCADE,
  added_by UUID,
  added_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(conversation_id, label_id)
);

-- Indexes
CREATE INDEX idx_labels_workspace ON public.labels(workspace_id);
CREATE INDEX idx_conversation_labels_conversation ON public.conversation_labels(conversation_id);
CREATE INDEX idx_conversation_labels_label ON public.conversation_labels(label_id);

-- Enable RLS
ALTER TABLE public.labels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_labels ENABLE ROW LEVEL SECURITY;

-- Labels RLS policies
CREATE POLICY "Members can view labels"
  ON public.labels FOR SELECT TO authenticated
  USING (is_workspace_member(workspace_id));

CREATE POLICY "Members can create labels"
  ON public.labels FOR INSERT TO authenticated
  WITH CHECK (is_workspace_member(workspace_id));

CREATE POLICY "Members can update labels"
  ON public.labels FOR UPDATE TO authenticated
  USING (is_workspace_member(workspace_id));

CREATE POLICY "Members can delete labels"
  ON public.labels FOR DELETE TO authenticated
  USING (is_workspace_member(workspace_id));

-- Conversation labels RLS policies (check workspace via conversation)
CREATE POLICY "Members can view conversation labels"
  ON public.conversation_labels FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.social_conversations sc
    WHERE sc.id = conversation_labels.conversation_id
    AND is_workspace_member(sc.workspace_id)
  ));

CREATE POLICY "Members can add conversation labels"
  ON public.conversation_labels FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.social_conversations sc
    WHERE sc.id = conversation_labels.conversation_id
    AND is_workspace_member(sc.workspace_id)
  ));

CREATE POLICY "Members can remove conversation labels"
  ON public.conversation_labels FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.social_conversations sc
    WHERE sc.id = conversation_labels.conversation_id
    AND is_workspace_member(sc.workspace_id)
  ));

-- Seed default labels for all existing workspaces
INSERT INTO public.labels (workspace_id, name, color, icon)
SELECT w.id, d.name, d.color, d.icon
FROM public.workspaces w
CROSS JOIN (VALUES
  ('Confirmed', '#16a34a', '✓'),
  ('Cancelled', '#dc2626', '✗'),
  ('Important', '#d97706', '★'),
  ('Follow Up', '#7c3aed', '↻'),
  ('Pending', '#0891b2', '⏳')
) AS d(name, color, icon);

-- Function to auto-seed default labels for new workspaces
CREATE OR REPLACE FUNCTION public.seed_default_labels()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.labels (workspace_id, name, color, icon) VALUES
    (NEW.id, 'Confirmed', '#16a34a', '✓'),
    (NEW.id, 'Cancelled', '#dc2626', '✗'),
    (NEW.id, 'Important', '#d97706', '★'),
    (NEW.id, 'Follow Up', '#7c3aed', '↻'),
    (NEW.id, 'Pending', '#0891b2', '⏳');
  RETURN NEW;
END;
$$;

CREATE TRIGGER seed_labels_on_workspace_create
  AFTER INSERT ON public.workspaces
  FOR EACH ROW
  EXECUTE FUNCTION public.seed_default_labels();
