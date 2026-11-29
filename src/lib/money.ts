// Money helpers. All amounts are stored as integer Rupiah (BigInt).

export function toBigInt(value: string | number | bigint): bigint {
  if (typeof value === "bigint") return value;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("Invalid number");
    return BigInt(Math.round(value));
  }
  const cleaned = value.replace(/[^\d-]/g, "");
  if (cleaned === "" || cleaned === "-") throw new Error("Invalid amount");
  return BigInt(cleaned);
}

export function formatRupiah(value: bigint | number | string): string {
  let n: bigint;
  if (typeof value === "bigint") n = value;
  else if (typeof value === "number") n = BigInt(Math.round(value));
  else n = toBigInt(value);
  const negative = n < 0n;
  const abs = negative ? -n : n;
  const str = abs.toString();
  // group thousands with dots (Indonesian)
  const grouped = str.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${negative ? "-" : ""}Rp${grouped}`;
}

export function parseAmount(text: string): bigint | null {
  // Extracts first rupiah-like amount from text
  const m = text.match(/Rp\s?([\d.,]+)/i) || text.match(/(\d[\d.,]*)/);
  if (!m) return null;
  const raw = m[1].replace(/\./g, "").replace(/,/g, "");
  if (raw === "") return null;
  try {
    return BigInt(raw);
  } catch {
    return null;
  }
}
