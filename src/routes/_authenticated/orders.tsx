import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { cls, Modal, PageError, PageNotFound, Row } from "@/components/kit";
import { api, messagesQuery, tradesQuery, type Trade } from "@/lib/data";
import { arError, fmt, payLabel, tradeSummary } from "@/lib/market";

export const Route = createFileRoute("/_authenticated/orders")({
  head: () => ({ meta: [{ title: "الطلبات | Shamp2p" }, { name: "description", content: "تابع صفقاتك في Shamp2p: المحادثة مع التاجر وتأكيد الاستلام والإبلاغ عن مشكلة." }, { property: "og:title", content: "الطلبات | Shamp2p" }, { property: "og:description", content: "تابع صفقاتك في Shamp2p: المحادثة مع التاجر وتأكيد الاستلام والإبلاغ عن مشكلة." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context: { queryClient } }) => queryClient.ensureQueryData(tradesQuery),
  component: Orders,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});

const STATUS: Record<string, string> = { pending: "نشط", done: "تمت بنجاح", reported: "تم الإبلاغ" };

function Orders() {
  const { data: trades } = useSuspenseQuery(tradesQuery);
  const [open, setOpen] = useState<{ trade: Trade; panel: "chat" | "confirm" | "report" } | null>(null);
  return (
    <div className={cls.card}>
      <h3 className="text-lg font-bold">📦 الطلبات</h3>
      {trades.length === 0 && <p className="mt-2 text-muted-foreground">ما عندك صفقات بعد. اختر عرض من السوق لتبدأ.</p>}
      {trades.map((t) => (
        <div key={t.id} className="mt-3 rounded-2xl bg-background p-4" data-testid="trade">
          <div>صفقة #{t.id.slice(0, 6)} - {t.side === "buy" ? "شراء" : "بيع"} {fmt(t.amount, 2)} USDT - ⏰ {new Date(t.createdAt).toLocaleTimeString("ar-SY", { hour: "2-digit", minute: "2-digit" })} - <span className={cls.badge}>{STATUS[t.status] ?? t.status}</span></div>
          <div className="mt-1 text-sm text-muted-foreground">{t.counterparty} · {fmt(t.price)} ل.س · {payLabel(t.method)}</div>
          <div className="mt-2 flex flex-wrap gap-2">
            <button className={cls.btn2} onClick={() => setOpen({ trade: t, panel: "chat" })}>💬 دردشة</button>
            {t.status === "pending" && <button className={cls.btn2} onClick={() => setOpen({ trade: t, panel: "confirm" })}>✅ تأكيد</button>}
            <button className={cls.btn2} onClick={() => setOpen({ trade: t, panel: "report" })}>🚩 إبلاغ</button>
          </div>
        </div>
      ))}
      {open?.panel === "chat" && <Chat trade={open.trade} onClose={() => setOpen(null)} />}
      {open?.panel === "confirm" && <Confirm trade={open.trade} onClose={() => setOpen(null)} />}
      {open?.panel === "report" && <Report trade={open.trade} onClose={() => setOpen(null)} />}
    </div>
  );
}

function Confirm({ trade, onClose }: { trade: Trade; onClose: () => void }) {
  const qc = useQueryClient();
  const s = tradeSummary(trade.amount, trade.price); const buying = trade.side === "buy";
  const confirm = useMutation({
    mutationFn: () => api.confirmTrade(trade.id),
    onSuccess: async () => { await qc.invalidateQueries(); toast.success("تمت العملية بنجاح"); onClose(); },
    onError: (e) => toast.error(arError(e)),
  });
  return (
    <Modal title="تأكيد التحويل" onClose={onClose}>
      <div className="mt-2">
        <Row k="الطرف الآخر" v={trade.counterparty} />
        <Row k="الكمية" v={`${fmt(trade.amount, 2)} USDT`} />
        <Row k="السعر" v={`${fmt(trade.price)} ل.س`} />
        <Row k={buying ? "بتدفع" : "بتستلم"} v={`${fmt(s.total)} ل.س`} />
        <Row k="العمولة الثابتة" v={`${s.fee} USDT`} />
        <Row k={buying ? "بيوصلك" : "بتحوّل"} v={`${fmt(buying ? s.buyerReceives : trade.amount, 2)} USDT`} />
        <Row k="طريقة الدفع" v={payLabel(trade.method)} />
      </div>
      <p className="mt-2 text-sm text-muted-foreground">لا تأكد إلا بعد ما تتأكد إنو المبلغ وصلك فعلاً. التأكيد نهائي.</p>
      <button className={cls.btn} disabled={confirm.isPending} onClick={() => confirm.mutate()}>تأكيد استلام المبلغ</button>
    </Modal>
  );
}

function Chat({ trade, onClose }: { trade: Trade; onClose: () => void }) {
  const qc = useQueryClient();
  const { data: msgs = [], isLoading } = useQuery(messagesQuery(trade.offerId));
  const [text, setText] = useState("");
  const send = useMutation({
    mutationFn: () => api.sendMessage(trade.offerId, text.trim()),
    onSuccess: async () => { setText(""); await qc.invalidateQueries({ queryKey: ["messages", trade.offerId] }); },
    onError: (e) => toast.error(arError(e)),
  });
  return (
    <Modal title={`دردشة مع ${trade.counterparty}`} onClose={onClose}>
      <div className="mt-3 flex max-h-72 min-h-24 flex-col gap-2 overflow-y-auto">
        {!isLoading && msgs.length === 0 && <p className="text-muted-foreground">ما في رسائل بعد. اكتب أول رسالة.</p>}
        {msgs.map((m) => <div key={m.id} className={`max-w-[85%] rounded-xl px-3 py-2 break-words ${m.mine ? "self-start bg-primary text-primary-foreground" : "self-end bg-background"}`}>{m.body}</div>)}
      </div>
      <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) send.mutate(); }}>
        <input aria-label="رسالة" className={cls.input} maxLength={1000} placeholder="اكتب رسالتك" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="shrink-0 cursor-pointer rounded-[10px] bg-primary p-3 font-extrabold text-primary-foreground disabled:opacity-60" disabled={send.isPending || !text.trim()}>إرسال</button>
      </form>
    </Modal>
  );
}

function Report({ trade, onClose }: { trade: Trade; onClose: () => void }) {
  const qc = useQueryClient();
  const [reason, setReason] = useState("");
  const report = useMutation({
    mutationFn: () => api.report(trade.offerId, reason.trim()),
    onSuccess: async () => { await qc.invalidateQueries(); toast.success("وصل بلاغك وتم إيقاف الصفقة"); onClose(); },
    onError: (e) => toast.error(arError(e)),
  });
  return (
    <Modal title="إبلاغ عن احتيال أو مشكلة" onClose={onClose}>
      <textarea aria-label="سبب البلاغ" className={cls.input} rows={4} maxLength={2000} placeholder="اشرح شو صار" value={reason} onChange={(e) => setReason(e.target.value)} />
      <p className="mt-2 text-sm text-muted-foreground">إذا الصفقة لسا نشطة رح تتوقف وما بينخصم منك شي.</p>
      <button className={cls.btn} disabled={report.isPending || reason.trim().length < 3} onClick={() => report.mutate()}>إرسال البلاغ</button>
    </Modal>
  );
}
