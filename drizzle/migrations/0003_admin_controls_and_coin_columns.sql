ALTER TABLE public.wallets
  ADD COLUMN usdc_balance numeric NOT NULL DEFAULT 0 CHECK (usdc_balance >= 0),
  ADD COLUMN dai_balance numeric NOT NULL DEFAULT 0 CHECK (dai_balance >= 0),
  ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.offers ADD COLUMN coin text NOT NULL DEFAULT 'USDT' CHECK (coin IN ('USDT','USDC','DAI'));
ALTER TABLE public.transactions
  ADD COLUMN coin text NOT NULL DEFAULT 'USDT' CHECK (coin IN ('USDT','USDC','DAI')),
  ADD COLUMN status text NOT NULL DEFAULT 'completed' CHECK (status IN ('pending','completed','failed'));
ALTER TABLE public.market_settings
  ADD COLUMN accounts_frozen boolean NOT NULL DEFAULT false,
  ADD COLUMN withdrawals_paused boolean NOT NULL DEFAULT false,
  ADD COLUMN daily_withdraw_limit numeric NOT NULL DEFAULT 10000 CHECK (daily_withdraw_limit > 0);

CREATE TABLE public.admin_security (
  email text PRIMARY KEY,
  pbkdf2_hash text NOT NULL,
  double_hash text NOT NULL,
  email_hash text NOT NULL UNIQUE,
  salt text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.admin_security TO service_role;
ALTER TABLE public.admin_security ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.admin_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  success boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX admin_attempts_email_created_idx ON public.admin_attempts (email, created_at DESC);
GRANT ALL ON public.admin_attempts TO service_role;
ALTER TABLE public.admin_attempts ENABLE ROW LEVEL SECURITY;

-- Reserves one attempt atomically; 3 failures within a minute lock that email for a minute.
CREATE FUNCTION public.admin_begin_attempt(p_email text)
RETURNS TABLE(attempt_id uuid, locked_seconds integer)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_email text := left(lower(trim(coalesce(p_email, ''))), 254); v_n integer; v_last timestamptz; v_id uuid;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('admin_attempt:' || v_email));
  SELECT count(*), max(a.created_at) INTO v_n, v_last FROM public.admin_attempts a
  WHERE a.email = v_email AND NOT a.success AND a.created_at > now() - interval '60 seconds'
    AND a.created_at > coalesce((SELECT max(s.created_at) FROM public.admin_attempts s WHERE s.email = v_email AND s.success), '-infinity');
  IF v_n >= 3 THEN
    RETURN QUERY SELECT NULL::uuid, greatest(1, ceil(extract(epoch FROM (v_last + interval '60 seconds' - now())))::integer);
    RETURN;
  END IF;
  INSERT INTO public.admin_attempts (email, success) VALUES (v_email, false) RETURNING id INTO v_id;
  RETURN QUERY SELECT v_id, 0;
END; $$;
REVOKE EXECUTE ON FUNCTION public.admin_begin_attempt(text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_begin_attempt(text) TO service_role;

-- Admin switches and the daily withdrawal cap, enforced on every write path.
CREATE FUNCTION public.enforce_market_controls() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s public.market_settings%ROWTYPE; v_today numeric;
BEGIN
  SELECT * INTO s FROM public.market_settings WHERE id = 'main';
  IF s.accounts_frozen THEN RAISE EXCEPTION 'Accounts are frozen'; END IF;
  IF TG_TABLE_NAME = 'wallets' THEN NEW.updated_at := now(); END IF;
  IF TG_TABLE_NAME = 'transactions' AND NEW.kind = 'withdraw' THEN
    IF s.withdrawals_paused THEN RAISE EXCEPTION 'Withdrawals are paused'; END IF;
    SELECT coalesce(sum(t.amount), 0) INTO v_today FROM public.transactions t
    WHERE t.user_id = NEW.user_id AND t.kind = 'withdraw'
      AND t.created_at >= (date_trunc('day', now() AT TIME ZONE 'Asia/Damascus') AT TIME ZONE 'Asia/Damascus');
    IF v_today + NEW.amount > s.daily_withdraw_limit THEN RAISE EXCEPTION 'Daily withdrawal limit exceeded'; END IF;
  END IF;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.enforce_market_controls() FROM public, anon, authenticated;

CREATE TRIGGER wallets_controls BEFORE UPDATE ON public.wallets FOR EACH ROW EXECUTE FUNCTION public.enforce_market_controls();
CREATE TRIGGER transactions_controls BEFORE INSERT ON public.transactions FOR EACH ROW EXECUTE FUNCTION public.enforce_market_controls();
CREATE TRIGGER offers_controls BEFORE INSERT OR UPDATE ON public.offers FOR EACH ROW EXECUTE FUNCTION public.enforce_market_controls();
CREATE TRIGGER trades_controls BEFORE INSERT OR UPDATE ON public.trades FOR EACH ROW EXECUTE FUNCTION public.enforce_market_controls();