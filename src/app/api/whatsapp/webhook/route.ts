import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { normalizePhone } from "@/lib/phone";
import { rateLimit } from "@/lib/rate-limit";
import { handleWhatsappMessage } from "@/lib/whatsapp-handler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");
  if (mode === "subscribe" && token && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new NextResponse(challenge || "", { status: 200 });
  }
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

function verifySignature(raw: string, signature: string | null): boolean {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret) return true; // allow in dev if not configured
  if (!signature) return false;
  const expected = "sha256=" + crypto.createHmac("sha256", secret).update(raw).digest("hex");
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "unknown";
  if (!rateLimit(`wh:${ip}`, 60, 60000)) {
    return NextResponse.json({ error: "Rate limited" }, { status: 429 });
  }
  const raw = await req.text();
  const signature = req.headers.get("x-hub-signature-256");
  if (!verifySignature(raw, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let body: any;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  // Process entries
  try {
    const entries = body?.entry || [];
    for (const entry of entries) {
      const changes = entry?.changes || [];
      for (const change of changes) {
        const value = change?.value;
        const messages = value?.messages || [];
        for (const msg of messages) {
          const externalId = msg.id;
          // idempotency
          const existing = await prisma.webhookEvent.findUnique({ where: { externalId } });
          if (existing) {
            await prisma.webhookEvent.update({ where: { externalId }, data: { status: "DUPLICATE" } });
            continue;
          }
          const phone = normalizePhone(msg.from);
          const waAcc = await prisma.whatsappAccount.findUnique({ where: { phoneE164: phone } });
          // normalize: store phone as given maybe with +
          const familyId = waAcc?.familyId || null;
          const userId = null;

          const event = await prisma.webhookEvent.create({
            data: {
              familyId,
              externalId,
              payload: msg,
              status: "RECEIVED",
            },
          });

          // Process (inline). For production use queue.
          try {
            await handleWhatsappMessage({ msg, value, waAcc, familyId, eventId: event.id });
            await prisma.webhookEvent.update({ where: { id: event.id }, data: { status: "PROCESSED", processedAt: new Date() } });
          } catch (err: any) {
            await prisma.webhookEvent.update({ where: { id: event.id }, data: { status: "FAILED", errorMessage: String(err?.message || err) } });
          }
        }
      }
    }
  } catch (e) {
    console.error("webhook processing error", e);
  }

  // Always return 200 to Meta
  return NextResponse.json({ ok: true });
}
