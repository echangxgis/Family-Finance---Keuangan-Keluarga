import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";
import { z } from "zod";
import { serializeBigInt } from "@/lib/serialize";

export async function GET() {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;
  const accounts = await prisma.account.findMany({ where: { familyId: auth.familyId }, orderBy: { createdAt: "asc" } });
  return NextResponse.json(serializeBigInt({ accounts }));
}

const schema = z.object({
  name: z.string().min(1),
  type: z.enum(["BANK", "CASH", "E_WALLET", "SAVINGS", "INVESTMENT", "CREDIT"]),
  openingBalance: z.union([z.string(), z.number()]).optional(),
  openingDate: z.string().optional(),
  notes: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;
  try {
    const data = schema.parse(await req.json());
    const acc = await prisma.account.create({
      data: {
        familyId: auth.familyId,
        name: data.name,
        type: data.type as any,
        openingBalance: data.openingBalance ? BigInt(String(data.openingBalance).replace(/[^\d-]/g, "")) : 0n,
        openingDate: data.openingDate ? new Date(data.openingDate) : new Date(),
        notes: data.notes,
      },
    });
    return NextResponse.json(serializeBigInt({ account: acc }));
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "error" }, { status: 400 });
  }
}
