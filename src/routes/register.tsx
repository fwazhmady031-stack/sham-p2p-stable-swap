import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Phone, Lock, User, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { actions } from "@/lib/store";
import { AuthLayout, Field } from "@/components/AuthLayout";

export const Route = createFileRoute("/register")({
  head: () => ({ meta: [{ title: "إنشاء حساب | USDT Syria" }, { name: "description", content: "أنشئ حسابك في USDT Syria وابدأ ببيع وشراء USDT." }, { property: "og:title", content: "إنشاء حساب | USDT Syria" }, { property: "og:description", content: "أنشئ حسابك في USDT Syria وابدأ ببيع وشراء USDT." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Register,
});

function Register() {
  const [name, setName] = useState(""); const [phone, setPhone] = useState(""); const [pw, setPw] = useState("");
  const navigate = useNavigate();
  return (
    <AuthLayout title="حساب جديد" subtitle="انضم لأكبر سوق USDT في سوريا">
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault();
        if (name.trim().length < 2) { toast.error("اكتب اسمك"); return; }
        if (!/^09\d{8}$/.test(phone.trim())) { toast.error("رقم الموبايل لازم يبدأ بـ 09 ويكون 10 أرقام"); return; }
        if (pw.length < 6) { toast.error("كلمة السر 6 أحرف على الأقل"); return; }
        if (actions.register(name.trim(), phone.trim(), pw)) { toast.success("تم إنشاء الحساب"); void navigate({ to: "/" }); } else toast.error("هذا الرقم مسجّل مسبقاً"); }}>
        <Field icon={User} label="الاسم الكامل" value={name} onChange={setName} placeholder="مثلاً: أحمد" />
        <Field icon={Phone} label="رقم الموبايل" value={phone} onChange={setPhone} type="tel" placeholder="09xxxxxxxx" />
        <Field icon={Lock} label="كلمة السر" value={pw} onChange={setPw} type="password" placeholder="6 أحرف على الأقل" />
        <button className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-gradient-primary text-lg font-extrabold text-primary-foreground shadow-glow"><UserPlus className="size-5" />إنشاء الحساب</button>
      </form>
      <Link to="/login" className="mt-4 block text-center font-semibold text-primary">عندي حساب، تسجيل الدخول</Link>
    </AuthLayout>
  );
}
