
ALTER TABLE public.connected_pages
  ADD COLUMN IF NOT EXISTS fan_count integer,
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;
