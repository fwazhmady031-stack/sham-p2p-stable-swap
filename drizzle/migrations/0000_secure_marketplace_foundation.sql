CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (char_length(display_name) BETWEEN 2 AND 80),
  rating numeric(2,1) NOT NULL DEFAULT 5 CHECK (rating BETWEEN 0 AND 5),
  successful_trades integer NOT NULL DEFAULT 0 CHECK (successful_trades >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can view trader profiles" ON public.profiles
  FOR SELECT TO authenticated USING (true);

CREATE TABLE public.private_phones (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  phone text NOT NULL UNIQUE CHECK (phone ~ '^09[0-9]{8}$')
);
GRANT SELECT ON public.private_phones TO authenticated;
GRANT ALL ON public.private_phones TO service_role;
ALTER TABLE public.private_phones ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view only their own phone" ON public.private_phones
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE TABLE public.wallets (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  usdt numeric(20,8) NOT NULL DEFAULT 0 CHECK (usdt >= 0 AND usdt < 1000000000),
  syp numeric(20,2) NOT NULL DEFAULT 0 CHECK (syp >= 0 AND syp < 1000000000000),
  is_demo boolean NOT NULL DEFAULT true
);
GRANT SELECT ON public.wallets TO authenticated;
GRANT ALL ON public.wallets TO service_role;
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view only their own wallet" ON public.wallets
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE TABLE public.market_settings (
  id text PRIMARY KEY DEFAULT 'main' CHECK (id = 'main'),
  usdt_syp numeric(20,2) NOT NULL CHECK (usdt_syp > 0 AND usdt_syp < 1000000000)
);
GRANT SELECT ON public.market_settings TO authenticated;
GRANT ALL ON public.market_settings TO service_role;
ALTER TABLE public.market_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can view market price" ON public.market_settings
  FOR SELECT TO authenticated USING (true);
INSERT INTO public.market_settings (id, usdt_syp) VALUES ('main', 13150);

CREATE TABLE public.offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('sell', 'buy')),
  price numeric(20,2) NOT NULL CHECK (price > 0 AND price < 1000000000),
  amount numeric(20,8) NOT NULL CHECK (amount >= 0 AND amount < 1000000000),
  methods text[] NOT NULL CHECK (cardinality(methods) > 0 AND methods <@ ARRAY['sham', 'cash']::text[]),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'completed', 'cancelled')),
  is_demo boolean NOT NULL DEFAULT false,
  demo_trader_name text,
  demo_rating numeric(2,1) CHECK (demo_rating BETWEEN 0 AND 5),
  demo_trades integer CHECK (demo_trades >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((is_demo AND owner_id IS NULL AND demo_trader_name IS NOT NULL) OR (NOT is_demo AND owner_id IS NOT NULL AND demo_trader_name IS NULL))
);
GRANT SELECT ON public.offers TO authenticated;
GRANT ALL ON public.offers TO service_role;
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can view open or own offers" ON public.offers
  FOR SELECT TO authenticated USING (status = 'open' OR owner_id = (select auth.uid()));
CREATE INDEX offers_owner_created_idx ON public.offers (owner_id, created_at DESC);
CREATE INDEX offers_type_status_created_idx ON public.offers (type, status, created_at DESC);

CREATE TABLE public.trades (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id uuid NOT NULL REFERENCES public.offers(id) ON DELETE CASCADE,
  buyer_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  seller_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  initiator_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount numeric(20,8) NOT NULL CHECK (amount > 0 AND amount < 1000000000),
  price numeric(20,2) NOT NULL CHECK (price > 0 AND price < 1000000000),
  method text NOT NULL CHECK (method IN ('sham', 'cash')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'done', 'reported')),
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);
GRANT SELECT ON public.trades TO authenticated;
GRANT ALL ON public.trades TO service_role;
ALTER TABLE public.trades ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Participants can view their trades" ON public.trades
  FOR SELECT TO authenticated USING (
    initiator_id = (select auth.uid()) OR buyer_id = (select auth.uid()) OR seller_id = (select auth.uid())
  );
CREATE INDEX trades_offer_idx ON public.trades (offer_id);
CREATE INDEX trades_buyer_created_idx ON public.trades (buyer_id, created_at DESC);
CREATE INDEX trades_seller_created_idx ON public.trades (seller_id, created_at DESC);
CREATE INDEX trades_initiator_created_idx ON public.trades (initiator_id, created_at DESC);

CREATE TABLE public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id uuid NOT NULL REFERENCES public.offers(id) ON DELETE CASCADE,
  participant_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (offer_id, participant_id)
);
GRANT SELECT ON public.conversations TO authenticated;
GRANT ALL ON public.conversations TO service_role;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Conversation participants can view conversations" ON public.conversations
  FOR SELECT TO authenticated USING (
    participant_id = (select auth.uid()) OR EXISTS (
      SELECT 1 FROM public.offers o WHERE o.id = offer_id AND o.owner_id = (select auth.uid())
    )
  );
CREATE INDEX conversations_participant_idx ON public.conversations (participant_id, created_at DESC);

CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.messages TO authenticated;
GRANT ALL ON public.messages TO service_role;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Conversation participants can view messages" ON public.messages
  FOR SELECT TO authenticated USING (EXISTS (
    SELECT 1 FROM public.conversations c
    WHERE c.id = conversation_id AND (
      c.participant_id = (select auth.uid()) OR EXISTS (
        SELECT 1 FROM public.offers o WHERE o.id = c.offer_id AND o.owner_id = (select auth.uid())
      )
    )
  ));
CREATE INDEX messages_conversation_created_idx ON public.messages (conversation_id, created_at);
CREATE INDEX messages_sender_idx ON public.messages (sender_id);

CREATE TABLE public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id uuid NOT NULL REFERENCES public.offers(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (char_length(reason) BETWEEN 3 AND 2000),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewing', 'resolved')),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.reports TO authenticated;
GRANT ALL ON public.reports TO service_role;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Reporters can view their reports" ON public.reports
  FOR SELECT TO authenticated USING (reporter_id = (select auth.uid()));
CREATE INDEX reports_reporter_created_idx ON public.reports (reporter_id, created_at DESC);
CREATE INDEX reports_offer_idx ON public.reports (offer_id);

INSERT INTO public.offers (id, type, price, amount, methods, is_demo, demo_trader_name, demo_rating, demo_trades, created_at) VALUES
  ('00000000-0000-4000-8000-000000000001', 'sell', 13150, 1500, ARRAY['sham','cash'], true, 'أبو خالد الحلبي', 4.9, 312, now() - interval '10 minutes'),
  ('00000000-0000-4000-8000-000000000002', 'sell', 13200, 800, ARRAY['sham'], true, 'رامي الشامي', 4.8, 201, now() - interval '20 minutes'),
  ('00000000-0000-4000-8000-000000000003', 'sell', 13120, 350, ARRAY['cash'], true, 'مازن حمص', 4.6, 97, now() - interval '30 minutes'),
  ('00000000-0000-4000-8000-000000000004', 'sell', 13250, 2200, ARRAY['sham','cash'], true, 'لينا اللاذقية', 5, 154, now() - interval '40 minutes'),
  ('00000000-0000-4000-8000-000000000005', 'sell', 13100, 500, ARRAY['cash'], true, 'سامر درعا', 4.4, 58, now() - interval '50 minutes'),
  ('00000000-0000-4000-8000-000000000006', 'buy', 13050, 2000, ARRAY['sham','cash'], true, 'محمد التاجر', 4.9, 420, now() - interval '60 minutes'),
  ('00000000-0000-4000-8000-000000000007', 'buy', 13020, 600, ARRAY['sham'], true, 'هبة دمشق', 4.7, 133, now() - interval '70 minutes'),
  ('00000000-0000-4000-8000-000000000008', 'buy', 13000, 300, ARRAY['cash'], true, 'عمر حماة', 4.5, 76, now() - interval '80 minutes'),
  ('00000000-0000-4000-8000-000000000009', 'buy', 13080, 1200, ARRAY['sham'], true, 'نور طرطوس', 4.8, 189, now() - interval '90 minutes'),
  ('00000000-0000-4000-8000-000000000010', 'buy', 12980, 450, ARRAY['sham','cash'], true, 'يوسف إدلب', 4.3, 41, now() - interval '100 minutes');

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name text;
  v_phone text;
BEGIN
  v_name := left(trim(COALESCE(new.raw_user_meta_data ->> 'name', 'مستخدم جديد')), 80);
  v_phone := NULLIF(trim(COALESCE(new.raw_user_meta_data ->> 'phone', new.phone, '')), '');
  IF char_length(v_name) < 2 THEN
    RAISE EXCEPTION 'Display name must contain at least two characters';
  END IF;
  INSERT INTO public.profiles (id, display_name) VALUES (new.id, v_name);
  INSERT INTO public.wallets (user_id, usdt, syp, is_demo) VALUES (new.id, 250, 1500000, true);
  IF v_phone IS NOT NULL THEN
    INSERT INTO public.private_phones (user_id, phone) VALUES (new.id, v_phone);
  END IF;
  RETURN new;
END;
$$;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.create_offer(p_type text, p_price numeric, p_amount numeric, p_methods text[])
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_id uuid;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF p_type NOT IN ('sell', 'buy') THEN RAISE EXCEPTION 'Invalid offer type'; END IF;
  IF p_price IS NULL OR p_price <= 0 OR p_price >= 1000000000 THEN RAISE EXCEPTION 'Invalid price'; END IF;
  IF p_amount IS NULL OR p_amount <= 0 OR p_amount >= 1000000000 THEN RAISE EXCEPTION 'Invalid amount'; END IF;
  IF p_methods IS NULL OR cardinality(p_methods) = 0 OR NOT (p_methods <@ ARRAY['sham', 'cash']::text[]) THEN
    RAISE EXCEPTION 'Invalid payment methods';
  END IF;
  INSERT INTO public.offers (owner_id, type, price, amount, methods, is_demo)
  VALUES (v_user, p_type, p_price, p_amount, ARRAY(SELECT DISTINCT unnest(p_methods)), false)
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.start_trade(p_offer_id uuid, p_amount numeric, p_method text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_offer public.offers%ROWTYPE;
  v_id uuid;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF p_amount IS NULL OR p_amount <= 0 OR p_amount >= 1000000000 THEN RAISE EXCEPTION 'Invalid amount'; END IF;
  IF p_method NOT IN ('sham', 'cash') THEN RAISE EXCEPTION 'Invalid payment method'; END IF;
  SELECT * INTO v_offer FROM public.offers WHERE id = p_offer_id FOR UPDATE;
  IF NOT FOUND OR v_offer.status <> 'open' THEN RAISE EXCEPTION 'Offer is not available'; END IF;
  IF v_offer.owner_id IS NOT NULL AND v_offer.owner_id = v_user THEN RAISE EXCEPTION 'Cannot trade on your own offer'; END IF;
  IF p_amount > v_offer.amount THEN RAISE EXCEPTION 'Amount exceeds available quantity'; END IF;
  IF NOT (p_method = ANY(v_offer.methods)) THEN RAISE EXCEPTION 'Payment method is not accepted'; END IF;
  INSERT INTO public.trades (offer_id, buyer_id, seller_id, initiator_id, amount, price, method)
  VALUES (
    p_offer_id,
    CASE WHEN v_offer.type = 'sell' THEN v_user ELSE v_offer.owner_id END,
    CASE WHEN v_offer.type = 'sell' THEN v_offer.owner_id ELSE v_user END,
    v_user, p_amount, v_offer.price, p_method
  ) RETURNING id INTO v_id;
  UPDATE public.offers
  SET amount = amount - p_amount,
      status = CASE WHEN amount - p_amount = 0 THEN 'completed' ELSE 'open' END
  WHERE id = p_offer_id;
  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.confirm_trade(p_trade_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_trade public.trades%ROWTYPE;
  v_wallet public.wallets%ROWTYPE;
  v_total numeric(20,2);
  v_fee numeric(20,8);
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  SELECT * INTO v_trade FROM public.trades WHERE id = p_trade_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Trade not found'; END IF;
  IF NOT (v_user = v_trade.initiator_id OR v_user = v_trade.buyer_id OR v_user = v_trade.seller_id) THEN
    RAISE EXCEPTION 'Only trade participants can confirm';
  END IF;
  IF v_trade.status <> 'pending' THEN RAISE EXCEPTION 'Trade cannot be confirmed in its current state'; END IF;
  v_total := round(v_trade.amount * v_trade.price, 2);
  v_fee := v_trade.amount * 0.005;
  PERFORM 1 FROM public.wallets
    WHERE user_id IN (v_trade.buyer_id, v_trade.seller_id)
    ORDER BY user_id FOR UPDATE;
  IF v_trade.buyer_id IS NOT NULL THEN
    SELECT * INTO v_wallet FROM public.wallets WHERE user_id = v_trade.buyer_id;
    IF v_wallet.syp < v_total THEN RAISE EXCEPTION 'Insufficient SYP balance'; END IF;
    UPDATE public.wallets SET syp = syp - v_total, usdt = usdt + v_trade.amount - v_fee WHERE user_id = v_trade.buyer_id;
  END IF;
  IF v_trade.seller_id IS NOT NULL THEN
    SELECT * INTO v_wallet FROM public.wallets WHERE user_id = v_trade.seller_id;
    IF v_wallet.usdt < v_trade.amount + v_fee THEN RAISE EXCEPTION 'Insufficient USDT balance'; END IF;
    UPDATE public.wallets SET usdt = usdt - v_trade.amount - v_fee, syp = syp + v_total WHERE user_id = v_trade.seller_id;
  END IF;
  UPDATE public.trades SET status = 'done', completed_at = now() WHERE id = p_trade_id;
  UPDATE public.profiles SET successful_trades = successful_trades + 1
  WHERE id IN (v_trade.buyer_id, v_trade.seller_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.send_message(p_offer_id uuid, p_body text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_offer public.offers%ROWTYPE;
  v_conversation uuid;
  v_message uuid;
  v_body text := trim(p_body);
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF v_body IS NULL OR char_length(v_body) < 1 OR char_length(v_body) > 1000 THEN RAISE EXCEPTION 'Invalid message'; END IF;
  SELECT * INTO v_offer FROM public.offers WHERE id = p_offer_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Offer not found'; END IF;
  IF v_offer.owner_id IS NOT NULL AND v_offer.owner_id = v_user THEN RAISE EXCEPTION 'Use your trade list to view customer messages'; END IF;
  INSERT INTO public.conversations (offer_id, participant_id) VALUES (p_offer_id, v_user)
    ON CONFLICT (offer_id, participant_id) DO NOTHING RETURNING id INTO v_conversation;
  IF v_conversation IS NULL THEN
    SELECT id INTO v_conversation FROM public.conversations WHERE offer_id = p_offer_id AND participant_id = v_user;
  END IF;
  INSERT INTO public.messages (conversation_id, sender_id, body) VALUES (v_conversation, v_user, v_body)
    RETURNING id INTO v_message;
  RETURN v_message;
END;
$$;

CREATE OR REPLACE FUNCTION public.report_offer(p_offer_id uuid, p_reason text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_reason text := trim(p_reason);
  v_report uuid;
  v_trade public.trades%ROWTYPE;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF v_reason IS NULL OR char_length(v_reason) < 3 OR char_length(v_reason) > 2000 THEN RAISE EXCEPTION 'Invalid report reason'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.offers WHERE id = p_offer_id) THEN RAISE EXCEPTION 'Offer not found'; END IF;
  INSERT INTO public.reports (offer_id, reporter_id, reason) VALUES (p_offer_id, v_user, v_reason) RETURNING id INTO v_report;
  FOR v_trade IN
    SELECT * FROM public.trades
    WHERE offer_id = p_offer_id AND status = 'pending'
      AND (initiator_id = v_user OR buyer_id = v_user OR seller_id = v_user)
    FOR UPDATE
  LOOP
    UPDATE public.trades SET status = 'reported' WHERE id = v_trade.id;
    UPDATE public.offers SET amount = amount + v_trade.amount, status = 'open' WHERE id = p_offer_id;
  END LOOP;
  RETURN v_report;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_offer(text, numeric, numeric, text[]) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.start_trade(uuid, numeric, text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.confirm_trade(uuid) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.send_message(uuid, text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.report_offer(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_offer(text, numeric, numeric, text[]) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.start_trade(uuid, numeric, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.confirm_trade(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.send_message(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.report_offer(uuid, text) TO authenticated, service_role;