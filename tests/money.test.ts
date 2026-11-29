import { describe, it, expect } from "vitest";
import { formatRupiah, parseAmount, toBigInt } from "../src/lib/money";

describe("Money", () => {
  it("formats rupiah", () => {
    expect(formatRupiah(1250000n)).toBe("Rp1.250.000");
    expect(formatRupiah(-500n)).toBe("-Rp500");
  });
  it("parses amount from text", () => {
    expect(parseAmount("Pengeluaran belanja Rp250.000")).toBe(250000n);
    expect(parseAmount("no amount")).toBeNull();
  });
  it("converts to bigint", () => {
    expect(toBigInt("1.250.000")).toBe(1250000n);
  });
});
