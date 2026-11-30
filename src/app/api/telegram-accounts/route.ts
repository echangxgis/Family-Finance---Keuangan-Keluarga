import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";
import { z } from "zod";

export async function GET() {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;
  const list = await prisma.telegramAccount.findMany({ where: { familyId: auth.familyId } });
  return NextResponse.json({ accounts: list });
}

const schema = z.object({
  telegramUserId: z.string().min(1),
  displayName: z.string().optional(),
  username: z.string().optional(),
  userId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;
  try {
    const data = schema.parse(await req.json());
    const acc = await prisma.telegramAccount.create({
      data: {
        familyId: auth.familyId,
        telegramUserId: data.telegramUserId,
        displayName: data.displayName,
        username: data.username,
        userId: data.userId,
        verified: true,
        verifiedAt: new Date(),
      },
    });
    return NextResponse.json({ account: acc });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "error" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  await prisma.telegramAccount.deleteMany({ where: { id, familyId: auth.familyId } });
  return NextResponse.json({ ok: true });
}
