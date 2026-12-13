import { useEffect, useSyncExternalStore } from "react";

export type PayMethod = "sham" | "cash";
export type OfferType = "sell" | "buy";
export const PAY_LABEL: Record<PayMethod, string> = { sham: "شام كاش", cash: "كاش باليد" };
export const FEE_RATE = 0.005;

export interface Offer {
  id: string; type: OfferType; trader: string; phone: string; rating: number; trades: number;
  price: number; amount: number; methods: PayMethod[]; createdAt: number; mine?: boolean;
}
export interface Trade {
  id: string; offerId: string; side: OfferType; counterparty: string; amount: number; price: number;
  method: PayMethod; status: "pending" | "done" | "reported"; createdAt: number;
}
export interface Message { id: string; offerId: string; from: "me" | "them"; text: string; at: number }
export interface User { name: string; phone: string; password: string }
interface State {
  users: User[]; session: string | null; offers: Offer[]; trades: Trade[]; messages: Message[];
  usdt: number; syp: number; marketPrice: number;
}

const T0 = 1765627200000;
const seedOffers: Offer[] = [
  ["s1","sell","أبو خالد الحلبي","0944111222",4.9,312,13150,1500,["sham","cash"]],
  ["s2","sell","رامي الشامي","0933222333",4.8,201,13200,800,["sham"]],
  ["s3","sell","مازن حمص","0955333444",4.6,97,13120,350,["cash"]],
  ["s4","sell","لينا اللاذقية","0988444555",5,154,13250,2200,["sham","cash"]],
  ["s5","sell","سامر درعا","0966555666",4.4,58,13100,500,["cash"]],
  ["b1","buy","محمد التاجر","0944666777",4.9,420,13050,2000,["sham","cash"]],
  ["b2","buy","هبة دمشق","0933777888",4.7,133,13020,600,["sham"]],
  ["b3","buy","عمر حماة","0955888999",4.5,76,13000,300,["cash"]],
  ["b4","buy","نور طرطوس","0988999000",4.8,189,13080,1200,["sham"]],
  ["b5","buy","يوسف إدلب","0966000111",4.3,41,12980,450,["sham","cash"]],
].map((r, i) => ({ id: r[0] as string, type: r[1] as OfferType, trader: r[2] as string, phone: r[3] as string,
  rating: r[4] as number, trades: r[5] as number, price: r[6] as number, amount: r[7] as number,
  methods: r[8] as PayMethod[], createdAt: T0 - i * 600000 }));

const initial: State = {
  users: [{ name: "مستخدم تجريبي", phone: "0999999999", password: "123456" }],
  session: null, offers: seedOffers, messages: [], usdt: 250, syp: 1500000, marketPrice: 13150,
  trades: [
    { id: "t1", offerId: "s2", side: "buy", counterparty: "رامي الشامي", amount: 100, price: 13200, method: "sham", status: "done", createdAt: T0 - 86400000 * 2 },
    { id: "t2", offerId: "b2", side: "sell", counterparty: "هبة دمشق", amount: 50, price: 13020, method: "sham", status: "done", createdAt: T0 - 86400000 },
  ],
};

const KEY = "usdt-syria-v1";
let state: State = initial;
const listeners = new Set<() => void>();
const emit = () => { if (typeof window !== "undefined") localStorage.setItem(KEY, JSON.stringify(state)); listeners.forEach((l) => l()); };
let hydrated = false;
export function set(fn: (s: State) => Partial<State>) { state = { ...state, ...fn(state) }; emit(); }
export const uid = () => Math.random().toString(36).slice(2, 9);

export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => sel(state), () => sel(initial));
}
export function useHydratedStore() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => hydrated, () => false);
}
export function StoreHydrator() {
  useEffect(() => {
    try { const raw = localStorage.getItem(KEY); if (raw) state = { ...initial, ...(JSON.parse(raw) as State) }; } catch { /* ignore */ }
    hydrated = true; listeners.forEach((l) => l());
  }, []);
  return null;
}
export const currentUser = (s: State) => s.users.find((u) => u.phone === s.session) ?? null;

export const actions = {
  login(phone: string, password: string) {
    const u = state.users.find((x) => x.phone === phone && x.password === password);
    if (!u) return false; set(() => ({ session: phone })); return true;
  },
  register(name: string, phone: string, password: string) {
    if (state.users.some((u) => u.phone === phone)) return false;
    set((s) => ({ users: [...s.users, { name, phone, password }], session: phone })); return true;
  },
  logout() { set(() => ({ session: null })); },
  createOffer(o: Pick<Offer, "type" | "price" | "amount" | "methods">) {
    const u = currentUser(state);
    const offer: Offer = { ...o, id: uid(), trader: u?.name ?? "أنا", phone: u?.phone ?? "", rating: 5, trades: 0, createdAt: Date.now(), mine: true };
    set((s) => ({ offers: [offer, ...s.offers] })); return offer.id;
  },
  startTrade(offer: Offer, amount: number, method: PayMethod) {
    const t: Trade = { id: uid(), offerId: offer.id, side: offer.type === "sell" ? "buy" : "sell", counterparty: offer.trader,
      amount, price: offer.price, method, status: "pending", createdAt: Date.now() };
    set((s) => ({ trades: [t, ...s.trades] })); return t.id;
  },
  confirmTrade(id: string) {
    const t = state.trades.find((x) => x.id === id); if (!t || t.status === "done") return;
    const syp = t.amount * t.price, fee = t.amount * FEE_RATE;
    set((s) => ({
      trades: s.trades.map((x) => (x.id === id ? { ...x, status: "done" } : x)),
      offers: s.offers.map((o) => (o.id === t.offerId ? { ...o, amount: Math.max(0, o.amount - t.amount) } : o)),
      usdt: t.side === "buy" ? s.usdt + t.amount - fee : s.usdt - t.amount - fee,
      syp: t.side === "buy" ? s.syp - syp : s.syp + syp,
    }));
  },
  report(offerId: string) {
    set((s) => ({ trades: s.trades.map((x) => (x.offerId === offerId && x.status === "pending" ? { ...x, status: "reported" } : x)) }));
  },
  send(offerId: string, text: string) {
    set((s) => ({ messages: [...s.messages, { id: uid(), offerId, from: "me", text, at: Date.now() }] }));
    setTimeout(() => set((s) => ({ messages: [...s.messages, { id: uid(), offerId, from: "them", text: "أهلاً، تمام. جاهز للتحويل 👍", at: Date.now() }] })), 1200);
  },
};

export const fmt = (n: number, d = 0) => n.toLocaleString("en-US", { maximumFractionDigits: d });
