// Admin credential hashing (Web Crypto, so it runs on the server runtime and in tests).
// Stored per admin: PBKDF2-SHA256 x100000 of the password, SHA-256 applied twice over that, and a SHA-256 of the email.
export const PBKDF2_ITERATIONS = 100_000;
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

export const normEmail = (e: string) => e.trim().toLowerCase();
export const newSalt = () => hex(crypto.getRandomValues(new Uint8Array(16)).buffer);
export async function sha256Hex(text: string) {
  return hex(await crypto.subtle.digest("SHA-256", enc.encode(text)));
}
export async function pbkdf2Hex(password: string, salt: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: PBKDF2_ITERATIONS }, key, 256));
}
export async function hashAdmin(email: string, password: string, salt: string) {
  const pbkdf2_hash = await pbkdf2Hex(password, salt);
  return { email: normEmail(email), email_hash: await sha256Hex(normEmail(email)), pbkdf2_hash, double_hash: await sha256Hex(await sha256Hex(pbkdf2_hash)), salt };
}
/** Compares without stopping at the first different character. */
export function safeEqual(a: string, b: string) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1));
  return diff === 0;
}
export async function verifyAdmin(password: string, row: { pbkdf2_hash: string; double_hash: string; salt: string }) {
  const h = await hashAdmin("", password, row.salt);
  return safeEqual(h.pbkdf2_hash, row.pbkdf2_hash) && safeEqual(h.double_hash, row.double_hash);
}
