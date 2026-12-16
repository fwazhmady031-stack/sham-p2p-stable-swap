import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { cls, Modal, PageError, PageNotFound, Row } from "@/components/kit";
import { MoneyModal } from "@/components/MoneyModal";
import { WalletAddress } from "@/components/WalletAddress";
import { api, meQuery, offersQuery, priceQuery, type Offer } from "@/lib/data";
import { arError, fmt, PAY_KEYS, payLabel, tradeSummary } from "@/lib/market";

export const Route = createFileRoute("/_authenticated/market")({
  head: () => ({ meta: [{ title: "السوق | Shamp2p" }, { name: "description", content: "أحدث عروض بيع وشراء USDT مقابل الليرة السورية مع حاسبة تحويل فورية." }, { property: "og:title", content: "السوق | Shamp2p" }, { property: "og:description", content: "أحدث عروض بيع وشراء USDT مقابل الليرة السورية مع حاسبة تحويل فورية." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context: { queryClient } }) => Promise.all([queryClient.ensureQueryData(meQuery), queryClient.ensureQueryData(priceQuery), queryClient.ensureQueryData(offersQuery)]),
  component: Market,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});

const num = (s: string) => s.replace(/[^0-9.]/g, "");

function Market() {
  const { data: me } = useSuspenseQuery(meQuery);
  const { data: price } = useSuspenseQuery(priceQuery);
  const { data: offers } = useSuspenseQuery(offersQuery);
  const [money, setMoney] = useState<null | "deposit" | "withdraw">(null);
  const [calc, setCalc] = useState(""); const [showQr, setShowQr] = useState(false); const [showFilter, setShowFilter] = useState(false);
  const [pay, setPay] = useState(""); const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"buy" | "sell">("buy");
  const [picked, setPicked] = useState<Offer | null>(null); const [creating, setCreating] = useState(false);
  // "شراء" lists people selling USDT; "بيع" lists people buying it.
  const list = offers.filter((o) => o.type === (tab === "buy" ? "sell" : "buy") && (!pay || o.methods.includes(pay)) && o.name.includes(search.trim()));

  return (
    <div>
      <div className={cls.card}>
        <div>رصيدك</div>
        <div className="text-[30px] font-black"><span data-testid="balance">{fmt(me.usdt, 2)}</span> USDT</div>
        <p className="my-3">SYP: {fmt(me.syp)}</p>
        <div className="flex gap-2"><button className={cls.btn2} onClick={() => setMoney("deposit")}>+ إيداع</button><button className={cls.btn2} onClick={() => setMoney("withdraw")}>- سحب</button></div>
      </div>
      <div className={cls.card}>
        <h3 className="text-lg font-bold">🧮 حاسبة</h3>
        <input aria-label="حاسبة USDT" className={cls.input} inputMode="decimal" dir="ltr" placeholder="USDT" value={calc} onChange={(e) => setCalc(num(e.target.value))} />
        <div className="mt-2">بيطلع: <b data-testid="converted">{fmt((Number(calc) || 0) * price)}</b> ل.س <span className="text-sm text-muted-foreground">(1 USDT = {fmt(price)} ل.س)</span></div>
        <div className="mt-2 flex gap-2"><button className={cls.btn2} aria-expanded={showQr} onClick={() => setShowQr(!showQr)}>📷 QR</button><button className={cls.btn2} aria-expanded={showFilter} onClick={() => setShowFilter(!showFilter)}>🔍 فلترة</button></div>
        {showQr && <WalletAddress />}
        {showFilter && (
          <div>
            <select aria-label="طريقة الدفع" className={cls.input} value={pay} onChange={(e) => setPay(e.target.value)}>
              <option value="">كل الدفع</option>{PAY_KEYS.map((k) => <option key={k} value={k}>{payLabel(k)}</option>)}
            </select>
            <input aria-label="ابحث تاجر" className={cls.input} placeholder="ابحث تاجر" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        )}
      </div>
      <div className="m-3 flex gap-2" role="tablist">
        {(["buy", "sell"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`flex-1 cursor-pointer rounded-xl p-3 text-center ${tab === t ? "bg-primary font-black text-primary-foreground" : "bg-card"}`}>{t === "buy" ? "شراء" : "بيع"}</button>
        ))}
      </div>
      <div className="mx-3"><button className={`${cls.btn2} w-full`} onClick={() => setCreating(true)}>➕ نشر عرض جديد</button></div>
      {list.length === 0 && <div className={cls.card}>ما في عروض مطابقة حالياً</div>}
      {list.map((o) => (
        <div key={o.id} className="m-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-card p-3.5" data-testid="offer">
          <div className="min-w-0">
            <b>{o.name}</b> ⭐ {o.rating.toFixed(1)} {o.mine && <span className={cls.badge}>عرضك</span>}<br />
            {fmt(o.price)} ل.س | متاح {fmt(o.amount, 2)} USDT<br />💳 {o.methods.map(payLabel).join("، ")}
          </div>
          {!o.mine && <button className={`${cls.btn2} shrink-0 px-5`} onClick={() => setPicked(o)}>{tab === "buy" ? "شراء" : "بيع"}</button>}
        </div>
      ))}
      {money && <MoneyModal kind={money} onClose={() => setMoney(null)} />}
      {picked && <TradeModal offer={picked} onClose={() => setPicked(null)} />}
      {creating && <CreateModal price={price} onClose={() => setCreating(false)} onDone={(t) => setTab(t === "sell" ? "buy" : "sell")} />}
    </div>
  );
}

function TradeModal({ offer, onClose }: { offer: Offer; onClose: () => void }) {
  const qc = useQueryClient(); const navigate = useNavigate();
  const buying = offer.type === "sell";
  const [v, setV] = useState(""); const [method, setMethod] = useState(offer.methods[0] ?? "");
  const n = Number(v) || 0; const s = tradeSummary(n, offer.price);
  const start = useMutation({
    mutationFn: () => api.startTrade(offer.id, n, method),
    onSuccess: async () => {
      await Promise.all([qc.invalidateQueries({ queryKey: ["offers"] }), qc.invalidateQueries({ queryKey: ["trades"] })]);
      toast.success("تم فتح الصفقة، تابعها من الطلبات"); onClose(); await navigate({ to: "/orders" });
    },
    onError: (e) => toast.error(arError(e)),
  });
  const valid = n > 0.5 && n <= offer.amount;
  return (
    <Modal title={`${buying ? "شراء من" : "بيع إلى"} ${offer.name}`} onClose={onClose}>
      <input aria-label="الكمية USDT" className={cls.input} inputMode="decimal" dir="ltr" placeholder={`الكمية USDT (حتى ${fmt(offer.amount, 2)})`} value={v} onChange={(e) => setV(num(e.target.value))} />
      <select aria-label="طريقة الدفع" className={cls.input} value={method} onChange={(e) => setMethod(e.target.value)}>
        {offer.methods.map((k) => <option key={k} value={k}>{payLabel(k)}</option>)}
      </select>
      <div className="mt-3">
        <Row k="السعر" v={`${fmt(offer.price)} ل.س`} />
        <Row k={buying ? "بتدفع" : "بتستلم"} v={`${fmt(s.total)} ل.س`} />
        <Row k="العمولة الثابتة" v={`${s.fee} USDT`} />
        <Row k={buying ? "بيوصلك" : "بتحوّل"} v={`${fmt(buying ? s.buyerReceives : n, 2)} USDT`} />
      </div>
      {n > offer.amount && <p className="mt-2 text-sm text-destructive">الكمية أكبر من المتاحة</p>}
      <button className={cls.btn} disabled={!valid || start.isPending} onClick={() => start.mutate()}>تأكيد {buying ? "الشراء" : "البيع"}</button>
    </Modal>
  );
}

function CreateModal({ price, onClose, onDone }: { price: number; onClose: () => void; onDone: (type: "sell" | "buy") => void }) {
  const qc = useQueryClient();
  const [type, setType] = useState<"sell" | "buy">("sell");
  const [amount, setAmount] = useState(""); const [p, setP] = useState(String(price)); const [methods, setMethods] = useState<string[]>(["sham"]);
  const [confirm, setConfirm] = useState(false);
  const a = Number(amount) || 0; const pr = Number(p) || 0;
  const create = useMutation({
    mutationFn: () => api.createOffer(type, pr, a, methods),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["offers"] }); toast.success("تم نشر العرض"); onDone(type); onClose(); },
    onError: (e) => toast.error(arError(e)),
  });
  const valid = a > 0.5 && pr > 0 && methods.length > 0;
  return (
    <Modal title="نشر عرض جديد" onClose={onClose}>
      <div className="mt-2 flex gap-2">
        {(["sell", "buy"] as const).map((t) => <button key={t} aria-pressed={type === t} onClick={() => { setType(t); setConfirm(false); }} className={`flex-1 cursor-pointer rounded-xl p-3 ${type === t ? "bg-primary font-black text-primary-foreground" : "bg-background"}`}>{t === "sell" ? "بدي بيع USDT" : "بدي اشتري USDT"}</button>)}
      </div>
      <input aria-label="كمية USDT" className={cls.input} inputMode="decimal" dir="ltr" placeholder="كمية USDT" value={amount} onChange={(e) => { setAmount(num(e.target.value)); setConfirm(false); }} />
      <input aria-label="السعر بالليرة" className={cls.input} inputMode="decimal" dir="ltr" placeholder="سعر 1 USDT بالليرة" value={p} onChange={(e) => { setP(num(e.target.value)); setConfirm(false); }} />
      <div className="mt-3 grid grid-cols-2 gap-2">
        {PAY_KEYS.map((k) => (
          <label key={k} className="flex cursor-pointer items-center gap-2 rounded-[10px] bg-background p-3">
            <input type="checkbox" className="size-5 accent-primary" checked={methods.includes(k)} onChange={(e) => setMethods(e.target.checked ? [...methods, k] : methods.filter((m) => m !== k))} />{payLabel(k)}
          </label>
        ))}
      </div>
      {confirm && <p className="mt-3">رح ينشر عرض {type === "sell" ? "بيع" : "شراء"} {fmt(a, 2)} USDT بسعر {fmt(pr)} ل.س. متأكد؟</p>}
      <button className={cls.btn} disabled={!valid || create.isPending} onClick={() => (confirm ? create.mutate() : setConfirm(true))}>{confirm ? "نعم، انشر العرض" : "نشر العرض"}</button>
    </Modal>
  );
}
