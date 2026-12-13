import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { OfferCard } from "@/components/OfferCard";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/buy")({
  head: () => ({ meta: [{ title: "عروض الشراء | USDT Syria" }, { name: "description", content: "عروض شراء USDT مقابل الليرة السورية — بِع لمشترين موثوقين." }, { property: "og:title", content: "عروض الشراء | USDT Syria" }, { property: "og:description", content: "عروض شراء USDT مقابل الليرة السورية — بِع لمشترين موثوقين." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const offers = useStore((s) => s.offers).filter((o) => o.type === "buy" && o.amount > 0).sort((a, b) => b.createdAt - a.createdAt);
  return (
    <AppShell title="عروض الشراء">
      <p className="mb-4 text-muted-foreground">بِع USDT لهؤلاء المشترين</p>
      <div className="space-y-3">{offers.map((o) => <OfferCard key={o.id} offer={o} />)}</div>
      {offers.length === 0 && <p className="py-10 text-center text-muted-foreground">لا توجد عروض حالياً</p>}
    </AppShell>
  );
}
