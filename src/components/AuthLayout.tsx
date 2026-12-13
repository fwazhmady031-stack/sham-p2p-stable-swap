import type { ReactNode, ComponentType } from "react";
import { Coins } from "lucide-react";

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10">
      <div className="mb-8 text-center">
        <div className="mx-auto grid size-20 place-items-center rounded-3xl bg-gradient-primary shadow-glow"><Coins className="size-10 text-primary-foreground" /></div>
        <div className="mt-4 text-3xl font-extrabold">USDT <span className="text-primary">Syria</span></div>
        <h1 className="mt-6 text-2xl font-bold">{title}</h1>
        <p className="mt-1 text-muted-foreground">{subtitle}</p>
      </div>
      <div className="rounded-3xl border border-border bg-card p-5">{children}</div>
    </div>
  );
}

export function Field({ icon: Icon, label, value, onChange, type = "text", placeholder }: {
  icon: ComponentType<{ className?: string }>; label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block font-semibold">{label}</span>
      <span className="flex h-14 items-center gap-3 rounded-xl border border-input bg-muted px-4 focus-within:ring-2 focus-within:ring-ring">
        <Icon className="size-5 shrink-0 text-primary" />
        <input aria-label={label} dir={type === "tel" ? "ltr" : undefined} className="h-full w-full bg-transparent text-lg outline-hidden placeholder:text-muted-foreground" type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      </span>
    </label>
  );
}
