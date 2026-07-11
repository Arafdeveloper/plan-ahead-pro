
ALTER TABLE public.checklist_progress ADD COLUMN IF NOT EXISTS client_id uuid REFERENCES public.clients(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS idx_checklist_progress_client_id ON public.checklist_progress(client_id);
ALTER TABLE public.checklist_progress DROP CONSTRAINT IF EXISTS checklist_progress_workspace_id_channel_item_key_key;
ALTER TABLE public.checklist_progress DROP CONSTRAINT IF EXISTS checklist_progress_unique_key;
CREATE UNIQUE INDEX IF NOT EXISTS checklist_progress_unique_client_item
  ON public.checklist_progress(workspace_id, COALESCE(client_id, '00000000-0000-0000-0000-000000000000'::uuid), channel, item_key);
