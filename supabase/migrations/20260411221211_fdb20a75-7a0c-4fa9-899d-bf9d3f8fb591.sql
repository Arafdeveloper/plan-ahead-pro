
ALTER TABLE public.profit_settings
  ADD COLUMN IF NOT EXISTS cancel_rate numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS return_rate numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS damage_rate numeric NOT NULL DEFAULT 0;
