import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { cls } from "@/components/kit";
import { arError, isStrongPassword } from "@/lib/market";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Shamp2p | بيع وشراء USDT بالليرة" }, { name: "description", content: "سجّل دخولك إلى Shamp2p لبيع وشراء USDT مقابل الليرة السورية بأمان." }, { property: "og:title", content: "Shamp2p | بيع وشراء USDT بالليرة" }, { property: "og:description", content: "سجّل دخولك إلى Shamp2p لبيع وشراء USDT مقابل الليرة السورية بأمان." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up" | "forgot">("in");
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [pass, setPass] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => { if (data.session) void navigate({ to: "/market", replace: true }); });
  }, [navigate]);

  async function submit() {
    const mail = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(mail)) { toast.error("اكتب إيميل صحيح"); return; }
    setBusy(true);
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(mail, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        toast.success("إذا الإيميل مسجّل عنا، رح يوصلك رابط لتغيير كلمة السر"); setMode("in");
      } else if (mode === "in") {
        if (!pass) { toast.error("اكتب كلمة السر"); return; }
        const { error } = await supabase.auth.signInWithPassword({ email: mail, password: pass });
        if (error) throw error;
        await navigate({ to: "/market", replace: true });
      } else {
        if (name.trim().length < 2) { toast.error("اكتب اسمك"); return; }
        if (!isStrongPassword(pass)) { toast.error("كلمة السر لازم 8 أحرف على الأقل وفيها حروف وأرقام"); return; }
        const { data, error } = await supabase.auth.signUp({ email: mail, password: pass,
          options: { emailRedirectTo: window.location.origin, data: { name: name.trim() } } });
        if (error) throw error;
        if (data.session) await navigate({ to: "/market", replace: true });
        else { toast.success("تم إنشاء الحساب. افتح إيميلك واضغط رابط التأكيد، وبعدها سجّل دخول"); setMode("in"); }
      }
    } catch (e) { toast.error(arError(e)); } finally { setBusy(false); }
  }

  return (
    <div className="mx-auto min-h-screen max-w-xl">
      <header className="flex justify-between p-3.5"><div className="text-[22px] font-black text-primary">Shamp2p</div></header>
      <form className={cls.card} onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <h1 className="text-2xl font-bold">{mode === "in" ? "دخول Shamp2p" : mode === "up" ? "حساب جديد" : "نسيت كلمة السر"}</h1>
        {mode === "up" && <input aria-label="الاسم" className={cls.input} placeholder="الاسم" value={name} onChange={(e) => setName(e.target.value)} />}
        <input aria-label="ايميل" className={cls.input} type="email" dir="ltr" autoComplete="email" placeholder="ايميل" value={email} onChange={(e) => setEmail(e.target.value)} />
        {mode !== "forgot" && <input aria-label="كلمة سر" className={cls.input} type="password" dir="ltr" autoComplete={mode === "in" ? "current-password" : "new-password"} placeholder="كلمة سر" value={pass} onChange={(e) => setPass(e.target.value)} />}
        {mode === "up" && <p className="mt-2 text-sm text-muted-foreground">8 أحرف على الأقل، فيها حروف وأرقام. رح يوصلك إيميل لتأكيد الحساب.</p>}
        <button className={cls.btn} disabled={busy}>{mode === "in" ? "دخول" : mode === "up" ? "إنشاء الحساب" : "إرسال رابط التغيير"}</button>
        <div className="mt-3 flex gap-2">
          <button type="button" className={cls.btn2} onClick={() => setMode(mode === "up" ? "in" : "up")}>{mode === "up" ? "عندي حساب" : "إنشاء حساب جديد"}</button>
          <button type="button" className={cls.btn2} onClick={() => setMode(mode === "forgot" ? "in" : "forgot")}>{mode === "forgot" ? "رجوع للدخول" : "نسيت كلمة السر"}</button>
        </div>
      </form>
    </div>
  );
}
