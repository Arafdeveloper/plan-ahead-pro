ALTER TABLE public.competitor_advertisers
  ADD COLUMN IF NOT EXISTS strategy_json jsonb,
  ADD COLUMN IF NOT EXISTS decoded_at timestamptz;