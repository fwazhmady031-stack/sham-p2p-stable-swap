import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { cls, PageError, PageNotFound } from "@/components/kit";
import { meQuery } from "@/lib/data";
import { arError, FEE_USDT, isStrongPassword, PAY_KEYS, payLabel } from "@/lib/market";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: "حسابي | Shamp2p" }, { name: "description", content: "معلومات حسابك وتقييمك وإعدادات الأمان في Shamp2p." }, { property: "og:title", content: "حسابي | Shamp2p" }, { property: "og:description", content: "معلومات حسابك وتقييمك وإعدادات الأمان في Shamp2p." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context: { queryClient } }) => queryClient.ensureQueryData(meQuery),
  component: Profile,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});

function Profile() {
  const { data: me } = useSuspenseQuery(meQuery);
  const qc = useQueryClient(); const navigate = useNavigate();
  const [open, setOpen] = useState<string | null>(null);
  const [pass, setPass] = useState(""); const [busy, setBusy] = useState(false);
  const toggle = (k: string) => setOpen(open === k ? null : k);

  async function changePassword() {
    if (!isStrongPassword(pass)) { toast.error("كلمة السر لازم 8 أحرف على الأقل وفيها حروف وأرقام"); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pass });
    setBusy(false);
    if (error) toast.error(arError(error)); else { toast.success("تم تغيير كلمة السر"); setPass(""); }
  }
  async function signOut() {
    await qc.cancelQueries(); qc.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }
  const item = "block w-full cursor-pointer py-3 text-start";
  return (
    <div>
      <div className={`${cls.card} text-center`}>
        <h3 className="text-lg font-bold">{me.name} {me.verified && <span className={cls.badge}>✓ موثق</span>}</h3>
        <p className="my-3">⭐ {me.rating.toFixed(1)} | {me.trades} صفقة</p>
        <p dir="ltr" className="text-sm text-muted-foreground">{me.email}</p>
      </div>
      <div className={cls.card}>
        <button className={item} aria-expanded={open === "pay"} onClick={() => toggle("pay")}>💳 طرق الدفع</button>
        {open === "pay" && <p className="pb-3 text-muted-foreground">{PAY_KEYS.map(payLabel).join("، ")}. بتختار الطريقة عند كل صفقة أو عرض.</p>}
        <button className={item} aria-expanded={open === "sec"} onClick={() => toggle("sec")}>🔒 الأمان</button>
        {open === "sec" && (
          <div className="pb-3">
            <input aria-label="كلمة سر جديدة" className={cls.input} type="password" dir="ltr" autoComplete="new-password" placeholder="كلمة سر جديدة" value={pass} onChange={(e) => setPass(e.target.value)} />
            <button className={cls.btn} disabled={busy} onClick={() => void changePassword()}>تغيير كلمة السر</button>
            <p className="mt-2 text-sm text-muted-foreground">بيتسجّل خروجك تلقائياً بعد 15 دقيقة بدون نشاط.</p>
          </div>
        )}
        <button className={item} aria-expanded={open === "set"} onClick={() => toggle("set")}>⚙️ الإعدادات</button>
        {open === "set" && <p className="pb-3 text-muted-foreground">العمولة ثابتة: {FEE_USDT} USDT على كل صفقة مكتملة، وبتنخصم تلقائياً.</p>}
        <button className={item} aria-expanded={open === "help"} onClick={() => toggle("help")}>🆘 الدعم</button>
        {open === "help" && <p className="pb-3 text-muted-foreground">إذا صار معك مشكلة بصفقة، افتح الطلبات واضغط "إبلاغ" على الصفقة واشرح شو صار.</p>}
      </div>
      <div className="mx-3"><button className={cls.btn} onClick={() => void signOut()}>تسجيل الخروج</button></div>
    </div>
  );
}
