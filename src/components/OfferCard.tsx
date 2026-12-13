import { Link } from "@tanstack/react-router";
import { Star, Banknote, Smartphone, ShieldCheck } from "lucide-react";
import { PAY_LABEL, fmt, type Offer } from "@/lib/store";

export function OfferCard({ offer }: { offer: Offer }) {
  const isSell = offer.type === "sell";
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-lg font-bold text-accent-foreground">{offer.trader.charAt(0)}</div>
          <div className="min-w-0">
            <div className="flex items-center gap-1 truncate font-bold">{offer.trader}{offer.trades > 100 && <ShieldCheck className="size-4 shrink-0 text-primary" />}</div>
            <div className="flex items-center gap-1 text-sm text-muted-foreground"><Star className="size-4 fill-warning text-warning" />{offer.rating.toFixed(1)} · {offer.trades} عملية{offer.mine && " · عرضي"}</div>
          </div>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${isSell ? "bg-accent text-accent-foreground" : "bg-secondary text-secondary-foreground"}`}>{isSell ? "بيع" : "شراء"}</span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-muted p-3"><div className="text-xs text-muted-foreground">السعر</div><div className="text-lg font-extrabold text-primary">{fmt(offer.price)} ل.س</div></div>
        <div className="rounded-xl bg-muted p-3"><div className="text-xs text-muted-foreground">الكمية المتاحة</div><div className="text-lg font-extrabold">{fmt(offer.amount)} USDT</div></div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {offer.methods.map((m) => (
          <span key={m} className="flex items-center gap-1 rounded-full border border-border px-3 py-1 text-sm">
            {m === "sham" ? <Smartphone className="size-4 text-primary" /> : <Banknote className="size-4 text-primary" />}{PAY_LABEL[m]}
          </span>
        ))}
      </div>
      <Link to="/offer/$id" params={{ id: offer.id }} className="mt-4 flex h-13 items-center justify-center rounded-xl bg-gradient-primary text-lg font-extrabold text-primary-foreground shadow-glow">
        {isSell ? "شراء الآن" : "بيع الآن"}
      </Link>
    </div>
  );
}
