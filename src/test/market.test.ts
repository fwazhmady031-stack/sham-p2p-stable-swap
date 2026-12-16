import { describe, expect, it } from "vitest";
import { isStrongPassword, maskAddress, tradeSummary } from "@/lib/market";

describe("market rules", () => {
  it("charges a fixed 0.5 USDT commission whatever the trade size", () => {
    expect(tradeSummary(100, 14200)).toEqual({ total: 1420000, fee: 0.5, buyerReceives: 99.5 });
    expect(tradeSummary(5000, 14200).fee).toBe(0.5);
  });
  it("shows only the first and last 4 characters of a wallet address", () => {
    expect(maskAddress("TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE")).toBe("TQn9••••••bLSE");
  });
  it("requires 8+ characters with a letter and a digit", () => {
    expect(isStrongPassword("abc1234")).toBe(false);
    expect(isStrongPassword("abcdefgh")).toBe(false);
    expect(isStrongPassword("abcd1234")).toBe(true);
  });
});
