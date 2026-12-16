import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { cls } from "@/components/kit";
import { tradesQuery } from "@/lib/data";
import { fmt, INACTIVITY_MS } from "@/lib/market";

// ssr: false because the session lives in the browser; the server cannot read it.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  component: Shell,
});

const nav = [
  { to: "/market", label: "🏠 السوق" },
  { to: "/wallet", label: "💰 المحفظة" },
  { to: "/orders", label: "📦 الطلبات" },
  { to: "/profile", label: "👤 حسابي" },
] as const;

function Shell() {
  const { data: trades = [] } = useQuery(tradesQuery);
  const pending = trades.filter((t) => t.status === "pending");

  // Auto sign-out after a period with no activity.
  useEffect(() => {
    let timer = window.setTimeout(expire, INACTIVITY_MS);
    function expire() { toast.info("تم تسجيل خروجك تلقائياً بسبب عدم النشاط"); void supabase.auth.signOut(); }
    const bump = () => { window.clearTimeout(timer); timer = window.setTimeout(expire, INACTIVITY_MS); };
    const events = ["pointerdown", "keydown", "scroll"] as const;
    events.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    return () => { window.clearTimeout(timer); events.forEach((e) => window.removeEventListener(e, bump)); };
  }, []);

  return (
    <div className="mx-auto min-h-screen max-w-xl pb-[90px]">
      <header className="flex items-center justify-between p-3.5">
        <div className="text-[22px] font-black text-primary">Shamp2p</div>
        <div className="flex items-center gap-2">
          <Link to="/orders" aria-label="الإشعارات">🔔 {pending.length}</Link><span>|</span><Link to="/profile" aria-label="الإعدادات">⚙️</Link>
        </div>
      </header>
      <Outlet />
      <div className={cls.card}>
        <h3 className="text-lg font-bold">🔔 إشعارات</h3>
        {pending.length === 0 ? <p className="mt-2 text-muted-foreground">ما في إشعارات جديدة</p> : pending.slice(0, 3).map((t) => (
          <Link key={t.id} to="/orders" className="mt-2 block">صفقة {t.side === "buy" ? "شراء" : "بيع"} {fmt(t.amount, 2)} USDT مع {t.counterparty} بانتظار التأكيد</Link>
        ))}
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-30 bg-card">
        <div className="mx-auto flex max-w-xl justify-around p-3">
          {nav.map((n) => <Link key={n.to} to={n.to} className="data-[status=active]:font-black data-[status=active]:text-primary">{n.label}</Link>)}
        </div>
      </nav>
    </div>
  );
}
