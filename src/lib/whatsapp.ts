const TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
const PHONE_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
const BASE = "https://graph.facebook.com/v20.0";

export async function sendWhatsappText(to: string, text: string) {
  if (!TOKEN || !PHONE_ID) {
    console.log("[WA MOCK] to", to, ":", text);
    return { mock: true };
  }
  const res = await fetch(`${BASE}/${PHONE_ID}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: to.replace(/^\+/, ""),
      type: "text",
      text: { body: text },
    }),
  });
  if (!res.ok) {
    const err = await res.text();
    console.error("WA send error", err);
    throw new Error("WA send failed");
  }
  return res.json();
}

export async function getMediaUrl(mediaId: string): Promise<string> {
  const res = await fetch(`${BASE}/${mediaId}`, {
    headers: { Authorization: `Bearer ${TOKEN}` },
  });
  const json = await res.json();
  return json.url;
}

export async function downloadMedia(mediaId: string): Promise<{ buffer: Buffer; mimeType: string }> {
  const url = await getMediaUrl(mediaId);
  const res = await fetch(url, { headers: { Authorization: `Bearer ${TOKEN}` } });
  const buf = Buffer.from(await res.arrayBuffer());
  const mimeType = res.headers.get("content-type") || "application/octet-stream";
  return { buffer: buf, mimeType };
}
