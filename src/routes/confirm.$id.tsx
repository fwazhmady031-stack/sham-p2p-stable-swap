import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Clock, Receipt, Wallet, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { actions, FEE_RATE, fmt, PAY_LABEL, useStore } from "@/lib/store";

export const Route = createFileRoute("/confirm/$id")({
  head: () => ({ meta: [{ title: "تأكيد التحويل | USDT Syria" }, { name: "description", content: "ملخص عملية USDT والعمولة وتأكيد الاستلام." }, { property: "og:title", content: "تأكيد التحويل | USDT Syria" }, { property: "og:description", content: "ملخص عملية USDT والعمولة وتأكيد الاستلام." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: Confirm,
});

function Confirm() {
  const { id } = Route.useParams();
  const t = useStore((s) => s.trades.find((x) => x.id === id));
  if (!t) return <AppShell title="العملية غير موجودة" back><Link to="/wallet" className="text-primary">محفظتي</Link></AppShell>;
  const syp = t.amount * t.price, fee = t.amount * FEE_RATE;
  const done = t.status === "done";
  const rows: [string, string][] = [
    ["نوع العملية", t.side === "buy" ? "شراء USDT" : "بيع USDT"], ["الطرف الآخر", t.counterparty],
    ["الكمية", `${fmt(t.amount, 2)} USDT`], ["السعر", `${fmt(t.price)} ل.س`], ["طريقة الدفع", PAY_LABEL[t.method]],
    ["المبلغ الإجمالي", `${fmt(syp)} ل.س`], ["العمولة (0.5%)", `${fmt(fee, 2)} USDT`],
    [t.side === "buy" ? "ستستلم" : "سيُخصم منك", `${fmt(t.side === "buy" ? t.amount - fee : t.amount + fee, 2)} USDT`],
  ];
  return (
    <AppShell title="تأكيد التحويل" back>
      <div className={`flex items-center gap-3 rounded-2xl p-4 font-bold ${done ? "bg-accent text-primary" : t.status === "reported" ? "bg-destructive/15 text-destructive" : "bg-warning/15 text-warning"}`}>
        {done ? <CheckCircle2 className="size-7" /> : t.status === "reported" ? <AlertTriangle className="size-7" /> : <Clock className="size-7" />}
        <span className="text-lg" data-testid="trade-status">{done ? "تمت بنجاح" : t.status === "reported" ? "قيد المراجعة (بلاغ)" : "قيد الانتظار"}</span>
      </div>
      <section className="mt-4 rounded-2xl border border-border bg-card p-4">
        <div className="mb-3 flex items-center gap-2 text-lg font-extrabold"><Receipt className="size-5 text-primary" />ملخص العملية</div>
        <dl className="divide-y divide-border">
          {rows.map(([k, v]) => <div key={k} className="flex justify-between py-3"><dt className="text-muted-foreground">{k}</dt><dd className="font-bold">{v}</dd></div>)}
        </dl>
      </section>
      {done ? (
        <Link to="/wallet" className="mt-4 flex h-14 items-center justify-center gap-2 rounded-xl bg-secondary text-lg font-bold text-secondary-foreground"><Wallet className="size-5" />الذهاب إلى محفظتي</Link>
      ) : (
        <button onClick={() => { actions.confirmTrade(id); toast.success("تمت العملية بنجاح"); }} className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-gradient-primary text-lg font-extrabold text-primary-foreground shadow-glow"><CheckCircle2 className="size-6" />تأكيد استلام المبلغ</button>
      )}
    </AppShell>
  );
}
