import { describe, expect, it } from "vitest";
import { hashAdmin, PBKDF2_ITERATIONS, sha256Hex, verifyAdmin } from "@/lib/admin-crypto";

describe("admin credentials", () => {
  it("uses PBKDF2 with 100000 rounds, then SHA-256 twice", async () => {
    expect(PBKDF2_ITERATIONS).toBe(100000);
    const h = await hashAdmin("Boss@Example.com", "abcd1234", "salt-1");
    expect(h.email).toBe("boss@example.com");
    expect(h.email_hash).toBe(await sha256Hex("boss@example.com"));
    expect(h.double_hash).toBe(await sha256Hex(await sha256Hex(h.pbkdf2_hash)));
    expect(h.pbkdf2_hash).toMatch(/^[0-9a-f]{64}$/);
  });
  it("accepts only the right password", async () => {
    const h = await hashAdmin("a@b.co", "abcd1234", "salt-1");
    expect(await verifyAdmin("abcd1234", h)).toBe(true);
    expect(await verifyAdmin("abcd1235", h)).toBe(false);
    expect(await verifyAdmin("abcd1234", { ...h, salt: "salt-2" })).toBe(false);
  });
});
