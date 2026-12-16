import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { cls } from "@/components/kit";
import { arError, isStrongPassword } from "@/lib/market";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "كلمة سر جديدة | Shamp2p" }, { name: "description", content: "اختر كلمة سر جديدة لحسابك في Shamp2p." }, { property: "og:title", content: "كلمة سر جديدة | Shamp2p" }, { property: "og:description", content: "اختر كلمة سر جديدة لحسابك في Shamp2p." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: ResetPage,
});

function ResetPage() {
  const navigate = useNavigate();
  const [pass, setPass] = useState(""); const [busy, setBusy] = useState(false);
  async function submit() {
    if (!isStrongPassword(pass)) { toast.error("كلمة السر لازم 8 أحرف على الأقل وفيها حروف وأرقام"); return; }
    setBusy(true);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) { toast.error("الرابط منتهي، اطلب رابط جديد"); return; }
      const { error } = await supabase.auth.updateUser({ password: pass });
      if (error) throw error;
      toast.success("تم تغيير كلمة السر"); await navigate({ to: "/market", replace: true });
    } catch (e) { toast.error(arError(e)); } finally { setBusy(false); }
  }
  return (
    <div className="mx-auto min-h-screen max-w-xl">
      <header className="flex justify-between p-3.5"><div className="text-[22px] font-black text-primary">Shamp2p</div></header>
      <form className={cls.card} onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <h1 className="text-2xl font-bold">كلمة سر جديدة</h1>
        <input aria-label="كلمة السر الجديدة" className={cls.input} type="password" dir="ltr" autoComplete="new-password" placeholder="كلمة السر الجديدة" value={pass} onChange={(e) => setPass(e.target.value)} />
        <button className={cls.btn} disabled={busy}>حفظ</button>
      </form>
    </div>
  );
}
