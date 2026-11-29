export type OcrResult = { text: string; amount: bigint | null };

export async function runOcr(buffer: Buffer, mimeType: string): Promise<OcrResult> {
  // OCR is pluggable. In production, integrate tesseract.js or an AI vision provider.
  // This build keeps OCR optional to avoid hard dependency; returns empty text so the
  // handler asks the user to confirm/enter the amount when unclear.
  return { text: "", amount: null };
}
