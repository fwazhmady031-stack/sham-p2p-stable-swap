CREATE OR REPLACE FUNCTION public.enforce_market_controls() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s public.market_settings%ROWTYPE; v_today numeric;
BEGIN
  SELECT * INTO s FROM public.market_settings WHERE id = 'main';
  IF s.accounts_frozen THEN RAISE EXCEPTION 'Accounts are frozen'; END IF;
  IF TG_TABLE_NAME = 'wallets' THEN NEW.updated_at := now(); END IF;
  IF TG_TABLE_NAME = 'transactions' THEN
    IF NEW.kind = 'withdraw' THEN
      IF s.withdrawals_paused THEN RAISE EXCEPTION 'Withdrawals are paused'; END IF;
      SELECT coalesce(sum(t.amount), 0) INTO v_today FROM public.transactions t
      WHERE t.user_id = NEW.user_id AND t.kind = 'withdraw'
        AND t.created_at >= (date_trunc('day', now() AT TIME ZONE 'Asia/Damascus') AT TIME ZONE 'Asia/Damascus');
      IF v_today + NEW.amount > s.daily_withdraw_limit THEN RAISE EXCEPTION 'Daily withdrawal limit exceeded'; END IF;
    END IF;
  END IF;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.enforce_market_controls() FROM public, anon, authenticated;

-- The account allowed to create the first admin (the app owner). Server-only.
CREATE TABLE public.admin_owner (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);
GRANT ALL ON public.admin_owner TO service_role;
ALTER TABLE public.admin_owner ENABLE ROW LEVEL SECURITY;
INSERT INTO public.admin_owner (user_id) VALUES ('bccb5f73-365f-4878-80ba-c60795f422d9');