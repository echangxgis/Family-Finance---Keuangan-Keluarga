import { createWorker } from "tesseract.js";

export type OcrResult = { text: string; amount: bigint | null };

export async function runOcr(buffer: Buffer, mimeType: string): Promise<OcrResult> {
  try {
    const worker = await createWorker("ind+eng");
    const { data } = await worker.recognize(buffer);
    await worker.terminate();
    const text = data?.text || "";
    const m = text.match(/Rp\s?([\d.,]+)/i) || text.match(/(\d[\d.,]*)/);
    let amount: bigint | null = null;
    if (m) {
      const raw = m[1].replace(/\./g, "").replace(/,/g, "");
      try { amount = BigInt(raw); } catch { amount = null; }
    }
    return { text, amount };
  } catch {
    return { text: "", amount: null };
  }
}
