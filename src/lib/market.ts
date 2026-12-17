// Pure rules and labels shared by the screens (no network here, so they are unit-testable).
export const FEE_USDT = 0.5;
export const INACTIVITY_MS = 15 * 60 * 1000;
export const PAY_LABEL: Record<string, string> = { sham: "شام كاش", syriatel: "سيرياتيل كاش", bank: "بنك سوريا", cash: "كاش باليد" };
export const PAY_KEYS = ["sham", "syriatel", "bank", "cash"] as const;
export const payLabel = (k: string) => PAY_LABEL[k] ?? k;

export const fmt = (n: number, d = 0) => n.toLocaleString("en-US", { maximumFractionDigits: d });

/** Fixed 0.5 USDT commission on every completed trade, taken from the USDT the buyer receives. */
export function tradeSummary(amount: number, price: number) {
  return { total: Math.round(amount * price * 100) / 100, fee: FEE_USDT, buyerReceives: Math.max(0, amount - FEE_USDT) };
}

/** Public places show only the first and last 4 characters of a wallet address. */
export function maskAddress(a: string) {
  return a.length <= 8 ? "••••" : `${a.slice(0, 4)}••••••${a.slice(-4)}`;
}
export const isWalletAddress = (a: string) => /^[A-Za-z0-9]{20,120}$/.test(a);

/** Strong password: 8+ characters with at least one letter and one digit. */
export const isStrongPassword = (p: string) => p.length >= 8 && /[A-Za-z\u0600-\u06FF]/.test(p) && /\d/.test(p);

const ERRORS: [string, string][] = [
  ["Insufficient SYP", "رصيد الليرة غير كافٍ لإتمام العملية"],
  ["Insufficient USDT", "رصيد USDT غير كافٍ"],
  ["exceeds available", "الكمية أكبر من المتاحة"],
  ["own offer", "هذا عرضك، لا يمكنك التداول عليه"],
  ["not available", "العرض لم يعد متاحاً"],
  ["Invalid amount", "الكمية غير صحيحة (لازم تكون أكبر من 0.5)"],
  ["Invalid price", "السعر غير صحيح"],
  ["Invalid login credentials", "الإيميل أو كلمة السر غير صحيحة"],
  ["Email not confirmed", "أكّد إيميلك أولاً من الرابط يلي وصلك"],
  ["already registered", "هذا الإيميل مسجّل مسبقاً"],
  ["Use your trade list", "هذا عرضك، لا يمكنك مراسلة نفسك"],
  ["cannot be confirmed", "هذه العملية لا يمكن تأكيدها بحالتها الحالية"],
  ["Accounts are frozen", "الحسابات مجمّدة مؤقتاً من الإدارة، جرّب لاحقاً"],
  ["Withdrawals are paused", "السحب متوقف مؤقتاً من الإدارة"],
  ["Daily withdrawal limit", "تجاوزت حد السحب اليومي (10,000 دولار)"],
  ["rate limit", "محاولات كتيرة، انتظر شوي وجرّب مرة تانية"],
  ["weak", "كلمة السر ضعيفة أو معروفة، اختر كلمة أقوى"],
  ["should be different", "كلمة السر الجديدة لازم تكون مختلفة عن القديمة"],
];
export function arError(e: unknown) {
  const m = e instanceof Error ? e.message : "";
  return ERRORS.find(([k]) => m.toLowerCase().includes(k.toLowerCase()))?.[1] ?? "صار خطأ، جرّب مرة تانية";
}
