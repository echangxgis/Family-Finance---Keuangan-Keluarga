import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleTelegramUpdate } from "@/lib/telegram-handler";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ ok: true, message: "Telegram webhook endpoint" });
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "unknown";
  if (!rateLimit(`tg:${ip}`, 60, 60000)) {
    return NextResponse.json({ error: "Rate limited" }, { status: 429 });
  }
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  // Process (inline for simplicity; use queue in production)
  try {
    await handleTelegramUpdate(body);
  } catch (e) {
    console.error("telegram handler error", e);
  }
  return NextResponse.json({ ok: true });
}
