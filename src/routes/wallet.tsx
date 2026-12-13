import { createFileRoute, Link } from "@tanstack/react-router";
import { Wallet, Coins, Banknote, CheckCircle2, Clock, AlertTriangle, ArrowDownCircle, ArrowUpCircle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { fmt, useStore } from "@/lib/store";

export const Route = createFileRoute("/wallet")({
  head: () => ({ meta: [{ title: "محفظتي | USDT Syria" }, { name: "description", content: "رصيدك من USDT والليرة السورية وسجل عملياتك." }, { property: "og:title", content: "محفظتي | USDT Syria" }, { property: "og:description", content: "رصيدك من USDT والليرة السورية وسجل عملياتك." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: WalletPage,
});

function WalletPage() {
  const usdt = useStore((s) => s.usdt); const syp = useStore((s) => s.syp); const trades = useStore((s) => s.trades);
  return (
    <AppShell title="محفظتي">
      <section className="rounded-3xl border border-border bg-gradient-card p-6 shadow-glow">
        <div className="flex items-center gap-2 text-muted-foreground"><Coins className="size-5 text-primary" />رصيد USDT</div>
        <div className="mt-1 text-4xl font-extrabold text-primary" data-testid="usdt-balance">{fmt(usdt, 2)}</div>
        <div className="mt-5 flex items-center gap-2 text-muted-foreground"><Banknote className="size-5 text-primary" />رصيد الليرة</div>
        <div className="mt-1 text-2xl font-extrabold">{fmt(syp)} ل.س</div>
      </section>
      <h2 className="mb-3 mt-6 flex items-center gap-2 text-xl font-extrabold"><Wallet className="size-5 text-primary" />سجل العمليات</h2>
      <div className="space-y-3">
        {trades.length === 0 && <p className="py-8 text-center text-muted-foreground">لا توجد عمليات بعد</p>}
        {[...trades].sort((a, b) => b.createdAt - a.createdAt).map((t) => (
          <Link key={t.id} to="/confirm/$id" params={{ id: t.id }} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-card p-4">
            <div className="grid size-12 place-items-center rounded-full bg-accent text-primary">{t.side === "buy" ? <ArrowDownCircle className="size-6" /> : <ArrowUpCircle className="size-6" />}</div>
            <div className="min-w-0"><div className="truncate font-bold">{t.side === "buy" ? "شراء" : "بيع"} {fmt(t.amount, 2)} USDT</div><div className="truncate text-sm text-muted-foreground">{t.counterparty} · {fmt(t.price)} ل.س</div></div>
            <span className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${t.status === "done" ? "bg-accent text-primary" : t.status === "reported" ? "bg-destructive/15 text-destructive" : "bg-warning/15 text-warning"}`}>
              {t.status === "done" ? <CheckCircle2 className="size-4" /> : t.status === "reported" ? <AlertTriangle className="size-4" /> : <Clock className="size-4" />}
              {t.status === "done" ? "ناجحة" : t.status === "reported" ? "بلاغ" : "قيد الانتظار"}
            </span>
          </Link>
        ))}
      </div>
    </AppShell>
  );
}
