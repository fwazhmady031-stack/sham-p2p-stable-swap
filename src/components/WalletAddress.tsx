import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { cls } from "@/components/kit";
import { api, meQuery } from "@/lib/data";
import { arError, isWalletAddress, maskAddress } from "@/lib/market";

/** The user's own wallet address: masked by default, full address and QR only after two confirmations. */
export function WalletAddress() {
  const qc = useQueryClient();
  const { data: me } = useSuspenseQuery(meQuery);
  const [draft, setDraft] = useState(""); const [editing, setEditing] = useState(false);
  const [step, setStep] = useState(0); // 0 hidden, 1 first confirm, 2 second confirm, 3 shown
  const [qr, setQr] = useState("");
  const address = me.address;

  useEffect(() => {
    if (step !== 3 || !address) { setQr(""); return; }
    let live = true;
    void import("qrcode").then((m) => m.toDataURL(address, { width: 640, margin: 2 })).then((url) => { if (live) setQr(url); });
    return () => { live = false; };
  }, [step, address]);

  const save = useMutation({
    mutationFn: () => api.saveAddress(draft.trim()),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["me"] }); toast.success("تم حفظ عنوان المحفظة"); setEditing(false); setDraft(""); setStep(0); },
    onError: (e) => toast.error(arError(e)),
  });

  if (!address || editing) {
    return (
      <div>
        <input aria-label="عنوان المحفظة" className={cls.input} dir="ltr" placeholder="عنوان محفظتك USDT" value={draft} onChange={(e) => setDraft(e.target.value)} />
        <button className={cls.btn} disabled={save.isPending} onClick={() => { if (!isWalletAddress(draft.trim())) { toast.error("عنوان المحفظة غير صحيح (حروف وأرقام إنكليزية فقط، 20 حرف على الأقل)"); return; } save.mutate(); }}>حفظ العنوان</button>
        {editing && <button className={`${cls.btn2} mt-2 w-full`} onClick={() => setEditing(false)}>إلغاء</button>}
      </div>
    );
  }
  return (
    <div>
      <p className="mt-2">العنوان: <b dir="ltr" data-testid="masked-address">{maskAddress(address)}</b></p>
      {step === 0 && <div className="mt-2 flex gap-2"><button className={cls.btn2} onClick={() => setStep(1)}>👁 إظهار العنوان و QR</button><button className={cls.btn2} onClick={() => setEditing(true)}>✏️ تعديل</button></div>}
      {step === 1 && <div className="mt-2"><p>بدك تظهر عنوان محفظتك الكامل على الشاشة؟</p><div className="mt-2 flex gap-2"><button className={cls.btn2} onClick={() => setStep(2)}>نعم، متابعة</button><button className={cls.btn2} onClick={() => setStep(0)}>إلغاء</button></div></div>}
      {step === 2 && <div className="mt-2"><p>تأكيد أخير: تأكد إنو ما حدا غريب شايف شاشتك.</p><div className="mt-2 flex gap-2"><button className={cls.btn2} onClick={() => setStep(3)}>تأكيد الإظهار</button><button className={cls.btn2} onClick={() => setStep(0)}>إلغاء</button></div></div>}
      {step === 3 && (
        <div className="mt-3 text-center">
          {qr ? <img src={qr} alt="رمز QR لعنوان المحفظة" width={320} height={320} className="mx-auto w-full max-w-80 rounded-xl bg-white" /> : <div className="mx-auto aspect-square w-full max-w-80 rounded-xl bg-background" />}
          <p dir="ltr" className="mt-3 break-all font-bold" data-testid="full-address">{address}</p>
          <div className="mt-2 flex gap-2">
            <button className={cls.btn2} onClick={() => { void navigator.clipboard.writeText(address).then(() => toast.success("تم نسخ العنوان"), () => toast.error("ما قدرنا ننسخ، انسخه يدوياً")); }}>📋 نسخ العنوان</button>
            {qr && <a className={cls.btn2} href={qr} download="shamp2p-wallet-qr.png">⬇️ تحميل QR</a>}
          </div>
          <button className={`${cls.btn2} mt-2 w-full`} onClick={() => setStep(0)}>🙈 إخفاء</button>
        </div>
      )}
    </div>
  );
}
