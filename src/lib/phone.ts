export function normalizePhone(raw: string): string {
  const digits = raw.replace(/[^\d]/g, "");
  if (raw.startsWith("+")) return "+" + digits;
  // assume international without +; prepend +
  return "+" + digits;
}
