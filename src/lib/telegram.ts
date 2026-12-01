const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const BASE = "https://api.telegram.org";

export async function sendTelegramText(chatId: string | number, text: string, replyMarkup?: any) {
  if (!TOKEN) {
    console.log("[TG MOCK] to", chatId, ":", text);
    return { mock: true };
  }
  const body: any = { chat_id: chatId, text, parse_mode: "HTML" };
  if (replyMarkup) body.reply_markup = replyMarkup;
  const res = await fetch(`${BASE}/bot${TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.text();
    console.error("TG send error", err);
    throw new Error("TG send failed");
  }
  return res.json();
}

export async function getTelegramFileUrl(fileId: string): Promise<string | null> {
  if (!TOKEN) return null;
  const res = await fetch(`${BASE}/bot${TOKEN}/getFile?file_id=${fileId}`);
  const json = await res.json();
  if (!json.ok) return null;
  return `${BASE}/file/bot${TOKEN}/${json.result.file_path}`;
}

export async function downloadTelegramFile(fileId: string): Promise<{ buffer: Buffer; mimeType: string } | null> {
  const url = await getTelegramFileUrl(fileId);
  if (!url) return null;
  const res = await fetch(url);
  const buf = Buffer.from(await res.arrayBuffer());
  const mimeType = res.headers.get("content-type") || "application/octet-stream";
  return { buffer: buf, mimeType };
}

export async function setTelegramWebhook(url: string) {
  if (!TOKEN) return { mock: true };
  const res = await fetch(`${BASE}/bot${TOKEN}/setWebhook`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  return res.json();
}
