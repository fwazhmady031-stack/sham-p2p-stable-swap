import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { cls, Modal } from "@/components/kit";
import { api } from "@/lib/data";
import { arError } from "@/lib/market";

export function MoneyModal({ kind, onClose }: { kind: "deposit" | "withdraw"; onClose: () => void }) {
  const qc = useQueryClient();
  const [v, setV] = useState("");
  const n = Number(v) || 0;
  const label = kind === "deposit" ? "إيداع" : "سحب";
  const move = useMutation({
    mutationFn: () => api.walletMove(kind, n),
    onSuccess: async () => {
      await Promise.all([qc.invalidateQueries({ queryKey: ["me"] }), qc.invalidateQueries({ queryKey: ["transactions"] })]);
      toast.success(kind === "deposit" ? "تم الشحن" : "تم السحب"); onClose();
    },
    onError: (e) => toast.error(arError(e)),
  });
  return (
    <Modal title={`${label} USDT`} onClose={onClose}>
      <input aria-label="المبلغ" className={cls.input} inputMode="decimal" dir="ltr" placeholder="المبلغ USDT" value={v} onChange={(e) => setV(e.target.value.replace(/[^0-9.]/g, ""))} />
      <p className="mt-2 text-sm text-muted-foreground">رصيد تجريبي: ما في تحويل أموال حقيقي حالياً.{kind === "withdraw" ? " حد السحب اليومي 10,000 دولار." : ""}</p>
      <button className={cls.btn} disabled={move.isPending || !(n > 0)} onClick={() => move.mutate()}>تأكيد {label} {n > 0 ? `${v} USDT` : ""}</button>
    </Modal>
  );
}
