export function serializeBigInt<T>(value: T): T {
  if (typeof value === "bigint") return value.toString() as any;
  if (value instanceof Date) return value.toISOString() as any;
  if (Array.isArray(value)) return value.map(serializeBigInt) as any;
  if (value && typeof value === "object") {
    const out: any = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = serializeBigInt(v);
    }
    return out;
  }
  return value;
}
