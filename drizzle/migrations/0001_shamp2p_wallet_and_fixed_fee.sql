ALTER TABLE public.offers DROP CONSTRAINT offers_methods_check;
ALTER TABLE public.offers ADD CONSTRAINT offers_methods_check CHECK (cardinality(methods) > 0 AND methods <@ ARRAY['sham','cash','syriatel','bank']::text[]);
ALTER TABLE public.trades DROP CONSTRAINT IF EXISTS trades_method_check;
ALTER TABLE public.trades ADD CONSTRAINT trades_method_check CHECK (method IN ('sham','cash','syriatel','bank'));

CREATE TABLE public.transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind text NOT NULL,
  amount numeric(20,8) NOT NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX transactions_user_created_idx ON public.transactions (user_id, created_at DESC);
GRANT SELECT ON public.transactions TO authenticated;
GRANT ALL ON public.transactions TO service_role;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own transactions" ON public.transactions
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.wallet_move(p_kind text, p_amount numeric)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_user uuid := auth.uid(); v_w public.wallets%ROWTYPE;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF p_kind NOT IN ('deposit','withdraw') THEN RAISE EXCEPTION 'Invalid kind'; END IF;
  IF p_amount IS NULL OR p_amount <= 0 OR p_amount > 100000 THEN RAISE EXCEPTION 'Invalid amount'; END IF;
  SELECT * INTO v_w FROM public.wallets WHERE user_id = v_user FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Wallet not found'; END IF;
  IF NOT v_w.is_demo THEN RAISE EXCEPTION 'Real deposits are not enabled'; END IF;
  IF p_kind = 'withdraw' AND v_w.usdt < p_amount THEN RAISE EXCEPTION 'Insufficient USDT balance'; END IF;
  UPDATE public.wallets SET usdt = usdt + CASE WHEN p_kind='deposit' THEN p_amount ELSE -p_amount END WHERE user_id = v_user;
  INSERT INTO public.transactions (user_id, kind, amount) VALUES (v_user, p_kind, p_amount);
END; $$;
REVOKE EXECUTE ON FUNCTION public.wallet_move(text, numeric) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.wallet_move(text, numeric) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.create_offer(p_type text, p_price numeric, p_amount numeric, p_methods text[])
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_user uuid := auth.uid(); v_id uuid;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF p_type NOT IN ('sell', 'buy') THEN RAISE EXCEPTION 'Invalid offer type'; END IF;
  IF p_price IS NULL OR p_price <= 0 OR p_price >= 1000000000 THEN RAISE EXCEPTION 'Invalid price'; END IF;
  IF p_amount IS NULL OR p_amount <= 0 OR p_amount >= 1000000000 THEN RAISE EXCEPTION 'Invalid amount'; END IF;
  IF p_methods IS NULL OR cardinality(p_methods) = 0 OR NOT (p_methods <@ ARRAY['sham','cash','syriatel','bank']::text[]) THEN
    RAISE EXCEPTION 'Invalid payment methods';
  END IF;
  INSERT INTO public.offers (owner_id, type, price, amount, methods, is_demo)
  VALUES (v_user, p_type, p_price, p_amount, ARRAY(SELECT DISTINCT unnest(p_methods)), false)
  RETURNING id INTO v_id;
  RETURN v_id;
END; $$;

CREATE OR REPLACE FUNCTION public.start_trade(p_offer_id uuid, p_amount numeric, p_method text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_user uuid := auth.uid(); v_offer public.offers%ROWTYPE; v_id uuid;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF p_amount IS NULL OR p_amount <= 0.5 OR p_amount >= 1000000000 THEN RAISE EXCEPTION 'Invalid amount'; END IF;
  IF p_method NOT IN ('sham','cash','syriatel','bank') THEN RAISE EXCEPTION 'Invalid payment method'; END IF;
  SELECT * INTO v_offer FROM public.offers WHERE id = p_offer_id FOR UPDATE;
  IF NOT FOUND OR v_offer.status <> 'open' THEN RAISE EXCEPTION 'Offer is not available'; END IF;
  IF v_offer.owner_id IS NOT NULL AND v_offer.owner_id = v_user THEN RAISE EXCEPTION 'Cannot trade on your own offer'; END IF;
  IF p_amount > v_offer.amount THEN RAISE EXCEPTION 'Amount exceeds available quantity'; END IF;
  IF NOT (p_method = ANY(v_offer.methods)) THEN RAISE EXCEPTION 'Payment method is not accepted'; END IF;
  INSERT INTO public.trades (offer_id, buyer_id, seller_id, initiator_id, amount, price, method)
  VALUES (p_offer_id,
    CASE WHEN v_offer.type = 'sell' THEN v_user ELSE v_offer.owner_id END,
    CASE WHEN v_offer.type = 'sell' THEN v_offer.owner_id ELSE v_user END,
    v_user, p_amount, v_offer.price, p_method) RETURNING id INTO v_id;
  UPDATE public.offers SET amount = amount - p_amount,
    status = CASE WHEN amount - p_amount = 0 THEN 'completed' ELSE 'open' END WHERE id = p_offer_id;
  RETURN v_id;
END; $$;

CREATE OR REPLACE FUNCTION public.confirm_trade(p_trade_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_user uuid := auth.uid(); v_trade public.trades%ROWTYPE; v_wallet public.wallets%ROWTYPE;
  v_total numeric(20,2); v_fee numeric(20,8) := 0.5;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  SELECT * INTO v_trade FROM public.trades WHERE id = p_trade_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Trade not found'; END IF;
  IF NOT (v_user = v_trade.initiator_id OR v_user = v_trade.buyer_id OR v_user = v_trade.seller_id) THEN
    RAISE EXCEPTION 'Only trade participants can confirm'; END IF;
  IF v_trade.status <> 'pending' THEN RAISE EXCEPTION 'Trade cannot be confirmed in its current state'; END IF;
  v_total := round(v_trade.amount * v_trade.price, 2);
  PERFORM 1 FROM public.wallets WHERE user_id IN (v_trade.buyer_id, v_trade.seller_id) ORDER BY user_id FOR UPDATE;
  IF v_trade.buyer_id IS NOT NULL THEN
    SELECT * INTO v_wallet FROM public.wallets WHERE user_id = v_trade.buyer_id;
    IF v_wallet.syp < v_total THEN RAISE EXCEPTION 'Insufficient SYP balance'; END IF;
    UPDATE public.wallets SET syp = syp - v_total, usdt = usdt + v_trade.amount - v_fee WHERE user_id = v_trade.buyer_id;
    INSERT INTO public.transactions (user_id, kind, amount, note) VALUES (v_trade.buyer_id, 'buy', v_trade.amount - v_fee, 'عمولة 0.5 USDT');
  END IF;
  IF v_trade.seller_id IS NOT NULL THEN
    SELECT * INTO v_wallet FROM public.wallets WHERE user_id = v_trade.seller_id;
    IF v_wallet.usdt < v_trade.amount THEN RAISE EXCEPTION 'Insufficient USDT balance'; END IF;
    UPDATE public.wallets SET usdt = usdt - v_trade.amount, syp = syp + v_total WHERE user_id = v_trade.seller_id;
    INSERT INTO public.transactions (user_id, kind, amount) VALUES (v_trade.seller_id, 'sell', v_trade.amount);
  END IF;
  UPDATE public.trades SET status = 'done', completed_at = now() WHERE id = p_trade_id;
  UPDATE public.profiles SET successful_trades = successful_trades + 1 WHERE id IN (v_trade.buyer_id, v_trade.seller_id);
END; $$;

UPDATE public.market_settings SET usdt_syp = 14200 WHERE id = 'main';
UPDATE public.offers SET status = 'completed' WHERE is_demo AND id NOT IN (SELECT offer_id FROM public.trades);
INSERT INTO public.offers (type, price, amount, methods, is_demo, demo_trader_name, demo_rating, demo_trades) VALUES
 ('sell', 14200, 5000, ARRAY['sham'], true, 'أبو عمر', 4.9, 128),
 ('sell', 14100, 2000, ARRAY['syriatel'], true, 'سارة', 4.8, 64),
 ('sell', 14300, 10000, ARRAY['bank'], true, 'محمد', 5, 210),
 ('buy', 14000, 3000, ARRAY['sham'], true, 'خالد', 4.7, 45),
 ('buy', 13950, 1500, ARRAY['syriatel'], true, 'ليلى', 4.9, 80);