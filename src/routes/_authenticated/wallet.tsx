import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { cls, PageError, PageNotFound } from "@/components/kit";
import { MoneyModal } from "@/components/MoneyModal";
import { WalletAddress } from "@/components/WalletAddress";
import { meQuery, transactionsQuery } from "@/lib/data";
import { fmt } from "@/lib/market";

export const Route = createFileRoute("/_authenticated/wallet")({
  head: () => ({ meta: [{ title: "المحفظة | Shamp2p" }, { name: "description", content: "رصيدك من USDT والليرة السورية وسجل معاملاتك في Shamp2p." }, { property: "og:title", content: "المحفظة | Shamp2p" }, { property: "og:description", content: "رصيدك من USDT والليرة السورية وسجل معاملاتك في Shamp2p." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context: { queryClient } }) => Promise.all([queryClient.ensureQueryData(meQuery), queryClient.ensureQueryData(transactionsQuery)]),
  component: Wallet,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});

const KIND: Record<string, string> = { deposit: "شحن", withdraw: "سحب", buy: "شراء", sell: "بيع" };

function Wallet() {
  const { data: me } = useSuspenseQuery(meQuery);
  const { data: tx } = useSuspenseQuery(transactionsQuery);
  const [money, setMoney] = useState<null | "deposit" | "withdraw">(null);
  return (
    <div>
      <div className={cls.card}>
        <h3 className="text-lg font-bold">💰 المحفظة</h3>
        <p className="my-3">USDT: <b data-testid="wallet-usdt">{fmt(me.usdt, 2)}</b></p>
        <p className="my-3">USDC: <b>{fmt(me.usdc, 2)}</b></p>
        <p className="my-3">DAI: <b>{fmt(me.dai, 2)}</b></p>
        <p className="my-3">SYP: <b>{fmt(me.syp)}</b></p>
        {me.isDemo && <p className="text-sm text-muted-foreground">رصيد تجريبي</p>}
        <button className={cls.btn} onClick={() => setMoney("deposit")}>شحن</button>
        <button className={`${cls.btn2} mt-2 w-full`} onClick={() => setMoney("withdraw")}>سحب</button>
      </div>
      <div className={cls.card}>
        <h3 className="text-lg font-bold">🔗 عنوان محفظتي</h3>
        <WalletAddress />
      </div>
      <div className={cls.card}>
        <h3 className="text-lg font-bold">سجل المعاملات</h3>
        {tx.length === 0 && <p className="mt-2 text-muted-foreground">ما في معاملات بعد</p>}
        {tx.map((t) => (
          <div key={t.id} className="flex justify-between gap-3 border-b border-border py-2 last:border-0">
            <span>{KIND[t.kind] ?? t.kind} <b dir="ltr">{fmt(t.amount, 2)}</b> USDT{t.note ? ` · ${t.note}` : ""}</span>
            <span className="shrink-0 text-sm text-muted-foreground">{new Date(t.created_at).toLocaleDateString("ar-SY")}</span>
          </div>
        ))}
      </div>
      {money && <MoneyModal kind={money} onClose={() => setMoney(null)} />}
    </div>
  );
}
