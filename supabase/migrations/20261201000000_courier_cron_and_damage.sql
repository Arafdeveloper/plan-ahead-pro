-- Allow damage charges (or other manual costs) to optionally link to a specific courier order
ALTER TABLE public.business_costs
  ADD COLUMN IF NOT EXISTS linked_order_id uuid REFERENCES public.courier_orders(id) ON DELETE SET NULL;

-- Schedule 6-hour courier sync via pg_cron + pg_net if available
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron')
     AND EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_net') THEN
    PERFORM cron.schedule(
      'courier-sync-every-6h',
      '0 */6 * * *',
      $cron$
      SELECT net.http_post(
        url := current_setting('app.settings.supabase_url', true) || '/functions/v1/courier-cron',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
        ),
        body := '{}'::jsonb
      );
      $cron$
    );
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Skipping pg_cron courier-sync-every-6h registration: %', SQLERRM;
END $$;
