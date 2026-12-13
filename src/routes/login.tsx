import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Phone, Lock, LogIn, UserPlus, Coins } from "lucide-react";
import { toast } from "sonner";
import { actions } from "@/lib/store";
import { AuthLayout, Field } from "@/components/AuthLayout";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "تسجيل الدخول | USDT Syria" }, { name: "description", content: "سجّل دخولك إلى سوق USDT Syria برقم موبايلك." }, { property: "og:title", content: "تسجيل الدخول | USDT Syria" }, { property: "og:description", content: "سجّل دخولك إلى سوق USDT Syria برقم موبايلك." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Login,
});

function Login() {
  const [phone, setPhone] = useState(""); const [pw, setPw] = useState("");
  const navigate = useNavigate();
  return (
    <AuthLayout title="أهلاً بعودتك" subtitle="سجّل دخولك لمتابعة التداول">
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault();
        if (actions.login(phone.trim(), pw)) { toast.success("تم تسجيل الدخول"); void navigate({ to: "/" }); } else toast.error("رقم الموبايل أو كلمة السر غير صحيحة"); }}>
        <Field icon={Phone} label="رقم الموبايل" value={phone} onChange={setPhone} type="tel" placeholder="09xxxxxxxx" />
        <Field icon={Lock} label="كلمة السر" value={pw} onChange={setPw} type="password" placeholder="••••••" />
        <button className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-gradient-primary text-lg font-extrabold text-primary-foreground shadow-glow"><LogIn className="size-5" />تسجيل الدخول</button>
      </form>
      <Link to="/register" className="mt-3 flex h-14 w-full items-center justify-center gap-2 rounded-xl border-2 border-secondary text-lg font-bold"><UserPlus className="size-5" />إنشاء حساب جديد</Link>
      <p className="mt-6 flex items-center justify-center gap-2 text-center text-sm text-muted-foreground"><Coins className="size-4" />حساب تجريبي: 0999999999 / 123456</p>
    </AuthLayout>
  );
}
