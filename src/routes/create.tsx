import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowUpCircle, ArrowDownCircle, Smartphone, Banknote, Send, Check } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { actions, fmt, PAY_LABEL, useStore, type OfferType, type PayMethod } from "@/lib/store";

export const Route = createFileRoute("/create")({
  head: () => ({ meta: [{ title: "إنشاء عرض جديد | USDT Syria" }, { name: "description", content: "انشر عرض بيع أو شراء USDT بسعرك وطريقة الدفع اللي بتناسبك." }, { property: "og:title", content: "إنشاء عرض جديد | USDT Syria" }, { property: "og:description", content: "انشر عرض بيع أو شراء USDT بسعرك وطريقة الدفع اللي بتناسبك." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Create,
});

function Create() {
  const market = useStore((s) => s.marketPrice);
  const [type, setType] = useState<OfferType>("sell");
  const [amount, setAmount] = useState(""); const [price, setPrice] = useState("");
  const [methods, setMethods] = useState<PayMethod[]>(["sham"]);
  const navigate = useNavigate();
  const total = (Number(amount) || 0) * (Number(price) || 0);
  const toggle = (m: PayMethod) => setMethods((p) => (p.includes(m) ? p.filter((x) => x !== m) : [...p, m]));
  return (
    <AppShell title="إنشاء عرض جديد" back>
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault();
        if (!(Number(amount) > 0)) { toast.error("اكتب كمية USDT"); return; }
        if (!(Number(price) > 0)) { toast.error("اكتب سعر الليرة"); return; }
        if (!methods.length) { toast.error("اختر طريقة دفع واحدة على الأقل"); return; }
        actions.createOffer({ type, amount: Number(amount), price: Number(price), methods });
        toast.success("تم نشر العرض"); void navigate({ to: type === "sell" ? "/sell" : "/buy" }); }}>
        <div className="grid grid-cols-2 gap-3">
          {(["sell", "buy"] as const).map((t) => (
            <button type="button" key={t} onClick={() => setType(t)} aria-pressed={type === t}
              className={`flex h-20 flex-col items-center justify-center gap-1 rounded-2xl border-2 text-lg font-extrabold ${type === t ? "border-primary bg-accent text-primary" : "border-border bg-card"}`}>
              {t === "sell" ? <ArrowUpCircle className="size-7" /> : <ArrowDownCircle className="size-7" />}{t === "sell" ? "بيع" : "شراء"}
            </button>
          ))}
        </div>
        <Num label="كمية USDT" value={amount} onChange={setAmount} unit="USDT" />
        <Num label="سعر الـ USDT بالليرة" value={price} onChange={setPrice} unit="ل.س" hint={`سعر السوق: ${fmt(market)} ل.س`} />
        <div>
          <div className="mb-2 font-semibold">طريقة الدفع</div>
          <div className="grid grid-cols-2 gap-3">
            {(["sham", "cash"] as const).map((m) => (
              <button type="button" key={m} onClick={() => toggle(m)} aria-pressed={methods.includes(m)}
                className={`flex h-14 items-center justify-center gap-2 rounded-xl border-2 font-bold ${methods.includes(m) ? "border-primary bg-accent text-primary" : "border-border bg-card"}`}>
                {methods.includes(m) ? <Check className="size-5" /> : m === "sham" ? <Smartphone className="size-5" /> : <Banknote className="size-5" />}{PAY_LABEL[m]}
              </button>
            ))}
          </div>
        </div>
        <div className="rounded-2xl bg-accent p-4 text-center"><div className="text-sm text-muted-foreground">إجمالي العرض</div><div className="text-2xl font-extrabold text-primary">{fmt(total)} ل.س</div></div>
        <button className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-gradient-primary text-lg font-extrabold text-primary-foreground shadow-glow"><Send className="size-5" />نشر العرض</button>
      </form>
    </AppShell>
  );
}

function Num({ label, value, onChange, unit, hint }: { label: string; value: string; onChange: (v: string) => void; unit: string; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-2 block font-semibold">{label}</span>
      <span className="flex h-14 items-center rounded-xl border border-input bg-muted px-4 focus-within:ring-2 focus-within:ring-ring">
        <input aria-label={label} inputMode="decimal" dir="ltr" value={value} onChange={(e) => onChange(e.target.value.replace(/[^0-9.]/g, ""))} className="w-full bg-transparent text-xl font-bold outline-hidden" placeholder="0" />
        <span className="font-bold text-muted-foreground">{unit}</span>
      </span>
      {hint && <span className="mt-1 block text-sm text-muted-foreground">{hint}</span>}
    </label>
  );
}
