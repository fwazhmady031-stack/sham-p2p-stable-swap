import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Home, ArrowDownCircle, ArrowUpCircle, PlusCircle, Wallet, ArrowRight } from "lucide-react";
import { useStore, useHydratedStore } from "@/lib/store";

const nav = [
  { to: "/", label: "الرئيسية", icon: Home },
  { to: "/sell", label: "عروض البيع", icon: ArrowUpCircle },
  { to: "/create", label: "عرض جديد", icon: PlusCircle },
  { to: "/buy", label: "عروض الشراء", icon: ArrowDownCircle },
  { to: "/wallet", label: "محفظتي", icon: Wallet },
] as const;

export function AppShell({ title, back, children }: { title?: string; back?: boolean; children: ReactNode }) {
  const session = useStore((s) => s.session);
  const hydrated = useHydratedStore();
  const navigate = useNavigate();
  useEffect(() => { if (hydrated && !session) void navigate({ to: "/login" }); }, [hydrated, session, navigate]);
  if (!hydrated || !session) return <div className="min-h-screen bg-background" />;
  return (
    <div className="mx-auto min-h-screen max-w-xl bg-background pb-28">
      {title && (
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-border bg-background/90 px-4 py-4 backdrop-blur">
          {back && (
            <button aria-label="رجوع" onClick={() => window.history.back()} className="grid size-11 place-items-center rounded-full bg-muted">
              <ArrowRight className="size-5" />
            </button>
          )}
          <h1 className="text-xl font-extrabold">{title}</h1>
        </header>
      )}
      <main className="px-4 pt-4">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur">
        <div className="mx-auto grid max-w-xl grid-cols-5">
          {nav.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} activeOptions={{ exact: true }} className="flex flex-col items-center gap-1 py-3 text-xs font-semibold text-muted-foreground data-[status=active]:text-primary">
              <Icon className="size-6" />{label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
