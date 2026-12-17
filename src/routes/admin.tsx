import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { cls, Modal } from "@/components/kit";
import { adminLogin, adminLogout, adminSetControls, adminSetup, adminState } from "@/lib/admin.functions";
import { fmt, isStrongPassword } from "@/lib/market";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "لوحة المشرف | Shamp2p" }, { name: "description", content: "لوحة تحكم مشرف Shamp2p." }, { property: "og:title", content: "لوحة المشرف | Shamp2p" }, { property: "og:description", content: "لوحة تحكم مشرف Shamp2p." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: AdminPage,
});

const danger = "mt-2 w-full cursor-pointer rounded-xl bg-destructive p-3 font-extrabold text-foreground disabled:opacity-60";
const ACTIONS = [
  { key: "freeze", label: "🚨 تجميد الكل", style: danger, patch: { frozen: true }, done: "تم تجميد الكل" },
  { key: "unfreeze", label: "✅ فك تجميد الكل", style: cls.btn, patch: { frozen: false }, done: "تم فك تجميد الكل" },
  { key: "pause", label: "⏸️ ايقاف سحب الكل", style: danger, patch: { paused: true }, done: "تم ايقاف سحب الكل" },
  { key: "resume", label: "▶️ تشغيل سحب الكل", style: cls.btn, patch: { paused: false }, done: "تم تشغيل سحب الكل" },
] as const;

function AdminPage() {
  const qc = useQueryClient();
  const getState = useServerFn(adminState); const login = useServerFn(adminLogin); const setup = useServerFn(adminSetup);
  const logout = useServerFn(adminLogout); const setControls = useServerFn(adminSetControls);
  const state = useQuery({ queryKey: ["admin"], queryFn: () => getState() });
  const [email, setEmail] = useState(""); const [pass, setPass] = useState(""); const [err, setErr] = useState("");
  const [ask, setAsk] = useState<(typeof ACTIONS)[number] | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin"] });

  const enter = useMutation({
    mutationFn: async (mode: "login" | "setup") => {
      if (mode === "setup") {
        if (!isStrongPassword(pass)) return "كلمة السر لازم 8 أحرف على الأقل وفيها حروف وأرقام";
        const r = await setup({ data: { email, password: pass } });
        return r.ok ? "" : r.reason === "not-owner" ? "الإعداد لأول مرة مسموح فقط لأول حساب مسجّل بالتطبيق" : "المشرف معيّن مسبقاً";
      }
      const r = await login({ data: { email, password: pass } });
      return r.ok ? "" : r.lockedSeconds > 0 ? `⛔ الدخول مقفول، جرّب بعد ${r.lockedSeconds} ثانية` : "بيانات غلط ❌ بعد 3 محاولات غلط بينقفل الدخول دقيقة";
    },
    onSuccess: async (message) => { setErr(message); if (!message) { setPass(""); await refresh(); } },
    onError: (e) => setErr(e instanceof Error && e.message.includes("Unauthorized") ? "سجّل دخول بحسابك بالتطبيق أولاً، وبعدها ارجع لهون" : "صار خطأ، جرّب مرة تانية"),
  });
  const act = useMutation({
    mutationFn: (a: (typeof ACTIONS)[number]) => setControls({ data: a.patch }),
    onSuccess: async (_d, a) => { toast.success(a.done); setAsk(null); await refresh(); },
    onError: async () => { toast.error("ما قدرنا ننفّذ الأمر، سجّل دخول من جديد"); setAsk(null); await refresh(); },
  });
  const leave = useMutation({ mutationFn: () => logout(), onSuccess: refresh });

  const s = state.data;
  return (
    <div className="mx-auto min-h-screen max-w-xl pb-6">
      <header className="flex items-center justify-between p-3.5">
        <div className="text-[22px] font-black text-primary">Shamp2p</div>
        <Link to="/market">🏠 السوق</Link>
      </header>
      {state.isPending && <div className={cls.card}>جاري التحميل…</div>}
      {state.isError && <div className={cls.card}>ما قدرنا نحمّل لوحة المشرف. <button className={cls.btn} onClick={() => void state.refetch()}>إعادة المحاولة</button></div>}
      {s && s.status !== "ok" && (
        <form className={cls.card} onSubmit={(e) => { e.preventDefault(); enter.mutate(s.status); }}>
          <h1 className="text-2xl font-bold">{s.status === "setup" ? "🔐 إعداد المشرف لأول مرة" : "🔒 دخول المشرف"}</h1>
          {s.status === "setup" && <p className="mt-2 text-sm text-muted-foreground">اختار إيميل وكلمة سر للمشرف. بينحفظوا مشفّرين بقاعدة البيانات، مو بالكود.</p>}
          <input aria-label="إيميل المشرف" className={cls.input} type="email" dir="ltr" autoComplete="off" placeholder="ايميل" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input aria-label="كلمة سر المشرف" className={cls.input} type="password" dir="ltr" autoComplete="off" placeholder="كلمة السر" value={pass} onChange={(e) => setPass(e.target.value)} />
          <button className={cls.btn} disabled={enter.isPending || !email || !pass}>{enter.isPending ? "⏳ جاري التحقق…" : s.status === "setup" ? "حفظ ودخول" : "🔓 دخول آمن"}</button>
          {err && <p role="alert" className="mt-2 text-center text-destructive">{err}</p>}
        </form>
      )}
      {s?.status === "ok" && (
        <div>
          <div className={cls.card}>
            <h1 className="text-2xl font-bold">🛡️ لوحة المشرف</h1>
            <div className="mt-3 rounded-xl bg-background p-3 text-center font-bold">حد أقصى للسحب باليوم: <span dir="ltr">{fmt(s.panel.limit)}</span> دولار لكل حساب</div>
            <p className="mt-3">الحسابات: <b data-testid="frozen-state">{s.panel.frozen ? "🚨 مجمّدة" : "✅ شغالة"}</b></p>
            <p className="mt-1">السحب: <b data-testid="paused-state">{s.panel.paused ? "⏸️ واقف" : "✅ شغال"}</b></p>
            <p className="mt-1 text-sm text-muted-foreground">عدد الحسابات: {s.panel.users}</p>
            {ACTIONS.map((a) => <button key={a.key} className={a.style} onClick={() => setAsk(a)}>{a.label}</button>)}
          </div>
          <div className={cls.card}>
            <h3 className="text-lg font-bold">سجل محاولات دخول المشرف</h3>
            {s.panel.attempts.map((a) => (
              <div key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-b border-border py-2 last:border-0">
                <span className="min-w-0 truncate" dir="ltr">{a.success ? "✅" : "❌"} {a.email}</span>
                <span className="shrink-0 text-sm text-muted-foreground">{new Date(a.at).toLocaleString("ar-SY")}</span>
              </div>
            ))}
          </div>
          <div className="mx-3"><button className={danger} disabled={leave.isPending} onClick={() => leave.mutate()}>🔒 خروج آمن</button></div>
        </div>
      )}
      {ask && (
        <Modal title="تأكيد" onClose={() => setAsk(null)}>
          <p className="mt-3">متأكد بدك تنفّذ: {ask.label}؟</p>
          <button className={ask.style} disabled={act.isPending} onClick={() => act.mutate(ask)}>نعم، نفّذ</button>
        </Modal>
      )}
    </div>
  );
}
