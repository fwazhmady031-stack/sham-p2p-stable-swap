import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { TrendingUp, ArrowUpCircle, ArrowDownCircle, Calculator, LogOut, ArrowLeftRight } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { OfferCard } from "@/components/OfferCard";
import { actions, currentUser, fmt, useStore } from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "سعر الدولار الرقمي اليوم | USDT Syria" }, { name: "description", content: "سعر USDT اليوم مقابل الليرة السورية وأحدث عروض البيع والشراء." }, { property: "og:title", content: "سعر الدولار الرقمي اليوم | USDT Syria" }, { property: "og:description", content: "سعر USDT اليوم مقابل الليرة السورية وأحدث عروض البيع والشراء." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Home,
});

function Home() {
  const price = useStore((s) => s.marketPrice);
  const offers = useStore((s) => s.offers);
  const user = useStore(currentUser);
  const latest = [...offers].sort((a, b) => b.createdAt - a.createdAt).slice(0, 5);
  return (
    <AppShell>
      <div className="mb-4 flex items-center justify-between">
        <div><div className="text-sm text-muted-foreground">مرحباً</div><div className="text-xl font-extrabold">{user?.name}</div></div>
        <button aria-label="تسجيل الخروج" onClick={() => actions.logout()} className="grid size-12 place-items-center rounded-full bg-muted"><LogOut className="size-5" /></button>
      </div>
      <section className="rounded-3xl border border-border bg-gradient-card p-6 shadow-glow">
        <div className="flex items-center gap-2 text-muted-foreground"><TrendingUp className="size-5 text-primary" />سعر USDT اليوم</div>
        <div className="mt-2 text-4xl font-extrabold text-primary">{fmt(price)} <span className="text-xl text-foreground">ل.س</span></div>
        <div className="mt-1 text-sm text-muted-foreground">1 USDT = {fmt(price)} ليرة سورية</div>
      </section>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Link to="/buy" className="flex h-28 flex-col items-center justify-center gap-2 rounded-2xl bg-secondary text-xl font-extrabold text-secondary-foreground"><ArrowUpCircle className="size-9" />بيع USDT</Link>
        <Link to="/sell" className="flex h-28 flex-col items-center justify-center gap-2 rounded-2xl bg-gradient-primary text-xl font-extrabold text-primary-foreground shadow-glow"><ArrowDownCircle className="size-9" />شراء USDT</Link>
      </div>
      <Converter price={price} />
      <h2 className="mb-3 mt-6 text-xl font-extrabold">أحدث العروض</h2>
      <div className="space-y-3">{latest.map((o) => <OfferCard key={o.id} offer={o} />)}</div>
    </AppShell>
  );
}

function Converter({ price }: { price: number }) {
  const [v, setV] = useState("100"); const [rev, setRev] = useState(false);
  const n = Number(v) || 0;
  return (
    <section className="mt-4 rounded-2xl border border-border bg-card p-4">
      <div className="mb-3 flex items-center gap-2 font-bold"><Calculator className="size-5 text-primary" />حاسبة التحويل</div>
      <div className="flex items-center gap-2">
        <div className="flex h-14 flex-1 items-center rounded-xl bg-muted px-4">
          <input aria-label="المبلغ" inputMode="decimal" dir="ltr" value={v} onChange={(e) => setV(e.target.value.replace(/[^0-9.]/g, ""))} className="w-full bg-transparent text-xl font-bold outline-hidden" />
          <span className="text-sm font-bold text-muted-foreground">{rev ? "ل.س" : "USDT"}</span>
        </div>
        <button aria-label="عكس التحويل" onClick={() => setRev(!rev)} className="grid size-14 place-items-center rounded-xl bg-accent text-accent-foreground"><ArrowLeftRight className="size-6" /></button>
      </div>
      <div className="mt-3 rounded-xl bg-accent p-4 text-center">
        <div className="text-sm text-muted-foreground">تساوي</div>
        <div className="text-2xl font-extrabold text-primary" data-testid="converted">{rev ? `${fmt(n / price, 2)} USDT` : `${fmt(n * price)} ل.س`}</div>
      </div>
    </section>
  );
}
