import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Star, Phone, ShieldCheck, MessageCircle, CheckCircle2, AlertTriangle, Send, Smartphone, Banknote, X } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { actions, fmt, PAY_LABEL, useStore, type PayMethod } from "@/lib/store";

export const Route = createFileRoute("/offer/$id")({
  head: () => ({ meta: [{ title: "تفاصيل العرض | USDT Syria" }, { name: "description", content: "تفاصيل عرض USDT ومعلومات التاجر." }, { property: "og:title", content: "تفاصيل العرض | USDT Syria" }, { property: "og:description", content: "تفاصيل عرض USDT ومعلومات التاجر." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: OfferPage,
});

function OfferPage() {
  const { id } = Route.useParams();
  const offer = useStore((s) => s.offers.find((o) => o.id === id));
  const allMsgs = useStore((s) => s.messages);
  const navigate = useNavigate();
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PayMethod | null>(null);
  const [panel, setPanel] = useState<null | "chat" | "report">(null);
  const [text, setText] = useState(""); const [reason, setReason] = useState("");
  if (!offer) return <AppShell title="العرض غير موجود" back><Link to="/" className="text-primary">العودة للرئيسية</Link></AppShell>;
  const msgs = allMsgs.filter((m) => m.offerId === id);
  const isSell = offer.type === "sell";
  const n = Number(amount) || 0;
  const m = method ?? offer.methods[0] ?? "cash";
  const start = () => {
    if (offer.mine) { toast.error("هذا عرضك، لا يمكنك التداول عليه"); return; }
    if (!(n > 0)) { toast.error("اكتب الكمية"); return; }
    if (n > offer.amount) { toast.error("الكمية أكبر من المتاحة"); return; }
    const tid = actions.startTrade(offer, n, m);
    void navigate({ to: "/confirm/$id", params: { id: tid } });
  };
  return (
    <AppShell title="تفاصيل العرض" back>
      <section className="rounded-3xl border border-border bg-gradient-card p-5">
        <div className="flex items-center gap-4">
          <div className="grid size-16 shrink-0 place-items-center rounded-full bg-gradient-primary text-2xl font-extrabold text-primary-foreground">{offer.trader.charAt(0)}</div>
          <div className="min-w-0">
            <div className="flex items-center gap-1 truncate text-xl font-extrabold">{offer.trader}<ShieldCheck className="size-5 shrink-0 text-primary" /></div>
            <div className="flex items-center gap-1 text-muted-foreground"><Star className="size-4 fill-warning text-warning" />{offer.rating.toFixed(1)} · {offer.trades} عملية ناجحة</div>
            <div dir="ltr" className="flex items-center justify-end gap-1 text-sm text-muted-foreground">{offer.phone}<Phone className="size-4" /></div>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Info k={isSell ? "سعر البيع" : "سعر الشراء"} v={`${fmt(offer.price)} ل.س`} primary />
          <Info k="الكمية المتاحة" v={`${fmt(offer.amount)} USDT`} />
        </div>
      </section>
      <section className="mt-4 space-y-4 rounded-2xl border border-border bg-card p-4">
        <label className="block"><span className="mb-2 block font-semibold">{isSell ? "كم USDT بدك تشتري؟" : "كم USDT بدك تبيع؟"}</span>
          <span className="flex h-14 items-center rounded-xl bg-muted px-4"><input aria-label="الكمية" inputMode="decimal" dir="ltr" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} className="w-full bg-transparent text-xl font-bold outline-hidden" placeholder="0" /><span className="font-bold text-muted-foreground">USDT</span></span>
        </label>
        <div className="grid grid-cols-2 gap-3">
          {offer.methods.map((pm) => (
            <button key={pm} onClick={() => setMethod(pm)} aria-pressed={m === pm} className={`flex h-13 items-center justify-center gap-2 rounded-xl border-2 font-bold ${m === pm ? "border-primary bg-accent text-primary" : "border-border"}`}>
              {pm === "sham" ? <Smartphone className="size-5" /> : <Banknote className="size-5" />}{PAY_LABEL[pm]}
            </button>
          ))}
        </div>
        <div className="flex justify-between rounded-xl bg-accent p-4 font-bold"><span>المبلغ بالليرة</span><span className="text-primary">{fmt(n * offer.price)} ل.س</span></div>
      </section>
      <div className="mt-4 space-y-3">
        <button onClick={start} className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-gradient-primary text-lg font-extrabold text-primary-foreground shadow-glow"><CheckCircle2 className="size-6" />تأكيد التحويل</button>
        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => setPanel("chat")} className="flex h-14 items-center justify-center gap-2 rounded-xl bg-secondary text-lg font-bold text-secondary-foreground"><MessageCircle className="size-5" />محادثة</button>
          <button onClick={() => setPanel("report")} className="flex h-14 items-center justify-center gap-2 rounded-xl border-2 border-destructive text-lg font-bold text-destructive"><AlertTriangle className="size-5" />الإبلاغ عن مشكلة</button>
        </div>
      </div>
      {panel && (
        <div className="fixed inset-0 z-40 flex items-end bg-background/70 backdrop-blur-sm" onClick={() => setPanel(null)}>
          <div role="dialog" aria-label={panel === "chat" ? "المحادثة" : "الإبلاغ عن مشكلة"} className="mx-auto w-full max-w-xl rounded-t-3xl border border-border bg-card p-4 pb-8" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-extrabold">{panel === "chat" ? `محادثة مع ${offer.trader}` : "الإبلاغ عن مشكلة"}</h2>
              <button aria-label="إغلاق" onClick={() => setPanel(null)} className="grid size-10 place-items-center rounded-full bg-muted"><X className="size-5" /></button></div>
            {panel === "chat" ? (<>
              <div className="h-72 space-y-2 overflow-y-auto rounded-xl bg-muted p-3">
                {msgs.length === 0 && <p className="pt-24 text-center text-muted-foreground">ابدأ المحادثة مع التاجر</p>}
                {msgs.map((x) => <div key={x.id} className={`max-w-[80%] rounded-2xl px-4 py-2 ${x.from === "me" ? "mr-auto bg-gradient-primary text-primary-foreground" : "bg-card"}`}>{x.text}</div>)}
              </div>
              <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { actions.send(id, text.trim()); setText(""); } }}>
                <input aria-label="اكتب رسالة" value={text} onChange={(e) => setText(e.target.value)} placeholder="اكتب رسالة..." className="h-13 flex-1 rounded-xl bg-muted px-4 outline-hidden" />
                <button aria-label="إرسال" className="grid size-13 place-items-center rounded-xl bg-gradient-primary text-primary-foreground"><Send className="size-5" /></button>
              </form>
            </>) : (
              <form onSubmit={(e) => { e.preventDefault(); if (!reason.trim()) { toast.error("اكتب وصف المشكلة"); return; } actions.report(id); toast.success("تم إرسال البلاغ، سيتواصل معك فريق الدعم"); setReason(""); setPanel(null); }}>
                <textarea aria-label="وصف المشكلة" value={reason} onChange={(e) => setReason(e.target.value)} rows={5} placeholder="اشرح المشكلة..." className="w-full rounded-xl bg-muted p-4 outline-hidden" />
                <button className="mt-3 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-destructive text-lg font-bold text-destructive-foreground"><AlertTriangle className="size-5" />إرسال البلاغ</button>
              </form>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}

function Info({ k, v, primary }: { k: string; v: string; primary?: boolean }) {
  return <div className="rounded-xl bg-background/40 p-3"><div className="text-xs text-muted-foreground">{k}</div><div className={`text-lg font-extrabold ${primary ? "text-primary" : ""}`}>{v}</div></div>;
}
