
DROP INDEX IF EXISTS public.checklist_progress_unique_client_item;
DELETE FROM public.checklist_progress WHERE client_id IS NULL;
ALTER TABLE public.checklist_progress ALTER COLUMN client_id SET NOT NULL;
ALTER TABLE public.checklist_progress
  ADD CONSTRAINT checklist_progress_unique_client_item
  UNIQUE (workspace_id, client_id, channel, item_key);
