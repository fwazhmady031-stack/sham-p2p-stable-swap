import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

async function ok<T>(p: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data;
}
async function myId() {
  const { data } = await supabase.auth.getSession();
  const u = data.session?.user;
  if (!u) throw new Error("Authentication required");
  return u;
}

export const meQuery = queryOptions({
  queryKey: ["me"],
  queryFn: async () => {
    const u = await myId();
    const [profile, wallet, addr] = await Promise.all([
      ok(supabase.from("profiles").select("display_name,rating,successful_trades").eq("id", u.id).maybeSingle()),
      ok(supabase.from("wallets").select("usdt,usdc_balance,dai_balance,syp,is_demo").eq("user_id", u.id).maybeSingle()),
      ok(supabase.from("wallet_addresses").select("address").eq("user_id", u.id).maybeSingle()),
    ]);
    return {
      id: u.id, email: u.email ?? "", verified: Boolean(u.email_confirmed_at),
      name: profile?.display_name ?? "مستخدم", rating: profile?.rating ?? 5, trades: profile?.successful_trades ?? 0,
      usdt: wallet?.usdt ?? 0, usdc: wallet?.usdc_balance ?? 0, dai: wallet?.dai_balance ?? 0, syp: wallet?.syp ?? 0, isDemo: wallet?.is_demo ?? true, address: addr?.address ?? null,
    };
  },
});

export const priceQuery = queryOptions({
  queryKey: ["price"],
  queryFn: async () => (await ok(supabase.from("market_settings").select("usdt_syp").eq("id", "main").maybeSingle()))?.usdt_syp ?? 0,
});

export type Offer = { id: string; type: string; price: number; amount: number; methods: string[]; name: string; rating: number; trades: number; mine: boolean };
export const offersQuery = queryOptions({
  queryKey: ["offers"],
  queryFn: async (): Promise<Offer[]> => {
    const u = await myId();
    const rows = await ok(supabase.from("offers")
      .select("id,type,price,amount,methods,owner_id,demo_trader_name,demo_rating,demo_trades,owner:profiles!offers_owner_id_fkey(display_name,rating,successful_trades)")
      .eq("status", "open").order("created_at", { ascending: false }).order("id").limit(200));
    return (rows ?? []).map((r) => ({
      id: r.id, type: r.type, price: r.price, amount: r.amount, methods: r.methods,
      name: r.demo_trader_name ?? r.owner?.display_name ?? "تاجر",
      rating: r.demo_rating ?? r.owner?.rating ?? 5, trades: r.demo_trades ?? r.owner?.successful_trades ?? 0,
      mine: r.owner_id === u.id,
    }));
  },
});

export type Trade = { id: string; offerId: string; side: "buy" | "sell"; counterparty: string; amount: number; price: number; method: string; status: string; createdAt: string };
export const tradesQuery = queryOptions({
  queryKey: ["trades"],
  refetchInterval: 20_000,
  queryFn: async (): Promise<Trade[]> => {
    const u = await myId();
    const rows = await ok(supabase.from("trades")
      .select("id,offer_id,buyer_id,amount,price,method,status,created_at,offer:offers!trades_offer_id_fkey(demo_trader_name),buyer:profiles!trades_buyer_id_fkey(display_name),seller:profiles!trades_seller_id_fkey(display_name)")
      .order("created_at", { ascending: false }).order("id").limit(100));
    return (rows ?? []).map((r) => {
      const side = r.buyer_id === u.id ? "buy" : "sell";
      const other = side === "buy" ? r.seller?.display_name : r.buyer?.display_name;
      return { id: r.id, offerId: r.offer_id, side, counterparty: other ?? r.offer?.demo_trader_name ?? "تاجر",
        amount: r.amount, price: r.price, method: r.method, status: r.status, createdAt: r.created_at };
    });
  },
});

export const transactionsQuery = queryOptions({
  queryKey: ["transactions"],
  queryFn: async () => (await ok(supabase.from("transactions").select("id,kind,amount,note,created_at")
    .order("created_at", { ascending: false }).order("id").limit(50))) ?? [],
});

export const messagesQuery = (offerId: string) => queryOptions({
  queryKey: ["messages", offerId],
  refetchInterval: 8_000,
  queryFn: async () => {
    const u = await myId();
    const conv = await ok(supabase.from("conversations").select("id").eq("offer_id", offerId).eq("participant_id", u.id).maybeSingle());
    if (!conv) return [];
    const rows = await ok(supabase.from("messages").select("id,sender_id,body,created_at").eq("conversation_id", conv.id)
      .order("created_at").order("id").limit(200));
    return (rows ?? []).map((m) => ({ id: m.id, mine: m.sender_id === u.id, body: m.body, at: m.created_at }));
  },
});

export const api = {
  walletMove: (kind: "deposit" | "withdraw", amount: number) => ok(supabase.rpc("wallet_move", { p_kind: kind, p_amount: amount })),
  createOffer: (type: string, price: number, amount: number, methods: string[]) =>
    ok(supabase.rpc("create_offer", { p_type: type, p_price: price, p_amount: amount, p_methods: methods })),
  startTrade: (offerId: string, amount: number, method: string) =>
    ok(supabase.rpc("start_trade", { p_offer_id: offerId, p_amount: amount, p_method: method })),
  confirmTrade: (id: string) => ok(supabase.rpc("confirm_trade", { p_trade_id: id })),
  sendMessage: (offerId: string, body: string) => ok(supabase.rpc("send_message", { p_offer_id: offerId, p_body: body })),
  report: (offerId: string, reason: string) => ok(supabase.rpc("report_offer", { p_offer_id: offerId, p_reason: reason })),
  saveAddress: async (address: string) => {
    const u = await myId();
    return ok(supabase.from("wallet_addresses").upsert({ user_id: u.id, address, updated_at: new Date().toISOString() }));
  },
};
