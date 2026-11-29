import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";
import { z } from "zod";

export async function GET() {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;
  const list = await prisma.whatsappAccount.findMany({ where: { familyId: auth.familyId } });
  return NextResponse.json({ accounts: list });
}

const schema = z.object({
  phoneE164: z.string().min(8),
  displayName: z.string().optional(),
  userId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;
  try {
    const data = schema.parse(await req.json());
    const acc = await prisma.whatsappAccount.create({
      data: {
        familyId: auth.familyId,
        phoneE164: data.phoneE164.startsWith("+") ? data.phoneE164 : "+" + data.phoneE164,
        displayName: data.displayName,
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
