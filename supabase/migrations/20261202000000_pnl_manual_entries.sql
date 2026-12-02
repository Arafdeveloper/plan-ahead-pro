-- Stock purchases (মাল কেনা / Inventory Investment)
CREATE TABLE IF NOT EXISTS public.stock_purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  purchase_date date NOT NULL,
  description text NOT NULL,
  quantity numeric NOT NULL DEFAULT 1,
  amount_bdt numeric NOT NULL DEFAULT 0,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.stock_purchases TO authenticated;
GRANT ALL ON public.stock_purchases TO service_role;
ALTER TABLE public.stock_purchases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Workspace members manage stock purchases" ON public.stock_purchases
  FOR ALL TO authenticated
  USING (public.is_workspace_member(workspace_id))
  WITH CHECK (public.is_workspace_member(workspace_id));
CREATE INDEX IF NOT EXISTS stock_purchases_workspace_date_idx ON public.stock_purchases (workspace_id, purchase_date);

-- Manual COD / Withdrawals (হাতে লেখা ডেলিভারি ও কেনা দাম)
CREATE TABLE IF NOT EXISTS public.manual_withdrawals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  withdraw_date date NOT NULL,
  delivered_orders integer NOT NULL DEFAULT 0,
  delivered_pieces integer NOT NULL DEFAULT 0,
  buying_price_per_unit numeric NOT NULL DEFAULT 0,
  total_buying_price numeric NOT NULL DEFAULT 0,
  cod_received numeric NOT NULL DEFAULT 0,
  returned_orders integer NOT NULL DEFAULT 0,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.manual_withdrawals TO authenticated;
GRANT ALL ON public.manual_withdrawals TO service_role;
ALTER TABLE public.manual_withdrawals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Workspace members manage manual withdrawals" ON public.manual_withdrawals
  FOR ALL TO authenticated
  USING (public.is_workspace_member(workspace_id))
  WITH CHECK (public.is_workspace_member(workspace_id));
CREATE INDEX IF NOT EXISTS manual_withdrawals_workspace_date_idx ON public.manual_withdrawals (workspace_id, withdraw_date);

-- Optional platform tag on business_costs for manual Ad Spend (Facebook, Google Ads, TikTok, etc.)
ALTER TABLE public.business_costs
  ADD COLUMN IF NOT EXISTS platform text;
