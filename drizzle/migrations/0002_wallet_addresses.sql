CREATE TABLE public.wallet_addresses (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  address text NOT NULL CHECK (char_length(address) BETWEEN 20 AND 120 AND address ~ '^[A-Za-z0-9]+$'),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.wallet_addresses TO authenticated;
GRANT ALL ON public.wallet_addresses TO service_role;
ALTER TABLE public.wallet_addresses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own wallet address" ON public.wallet_addresses FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users can add own wallet address" ON public.wallet_addresses FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users can update own wallet address" ON public.wallet_addresses FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));