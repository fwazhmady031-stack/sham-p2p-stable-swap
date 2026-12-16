import { useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import type { ReactNode } from "react";

export const cls = {
  card: "mx-3 my-3 rounded-2xl bg-card p-4",
  btn: "mt-2 w-full cursor-pointer rounded-xl bg-primary p-3 font-extrabold text-primary-foreground disabled:opacity-60",
  btn2: "flex-1 cursor-pointer rounded-[10px] border border-primary bg-secondary p-2.5 text-secondary-foreground disabled:opacity-60",
  input: "mt-2 w-full rounded-[10px] bg-background p-3 text-foreground placeholder:text-muted-foreground outline-hidden focus:ring-2 focus:ring-ring",
  badge: "rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground",
};

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-2xl border border-primary/40 bg-card p-4 sm:rounded-2xl">
        <div className="flex items-center justify-between gap-3">
          <h3 className="min-w-0 truncate text-lg font-extrabold">{title}</h3>
          <button aria-label="إغلاق" onClick={onClose} className="shrink-0 cursor-pointer px-2 text-xl">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Row({ k, v }: { k: string; v: ReactNode }) {
  return <div className="flex justify-between gap-3 border-b border-border py-2 last:border-0"><span className="text-muted-foreground">{k}</span><b dir="auto">{v}</b></div>;
}

export function PageError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className={cls.card}>
      <h2 className="font-extrabold">ما قدرنا نحمّل الصفحة</h2>
      <p className="mt-1 text-muted-foreground">تأكد من اتصالك بالإنترنت وجرّب مرة تانية.</p>
      <button className={cls.btn} onClick={() => { void router.invalidate(); reset(); }}>إعادة المحاولة</button>
    </div>
  );
}
export function PageNotFound() {
  return <div className={cls.card}>الصفحة غير موجودة</div>;
}
