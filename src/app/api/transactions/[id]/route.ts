import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";
import { voidTransaction, correctTransaction } from "@/lib/finance";
import { z } from "zod";
import { serializeBigInt } from "@/lib/serialize";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;
  const { id } = await params;
  const t = await prisma.transaction.findFirst({
    where: { id, familyId: auth.familyId },
    include: { category: true, sourceAccount: true, destinationAccount: true, attachments: true, journalEntry: { include: { lines: true } } },
  });
  if (!t) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(serializeBigInt({ transaction: t }));
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;
  const { id } = await params;
  const t = await prisma.transaction.findFirst({ where: { id, familyId: auth.familyId } });
  if (!t) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = await req.json();
  if (body.action === "void") {
    await voidTransaction(id, body.reason || "Voided", auth.session.userId);
    return NextResponse.json({ ok: true });
  }
  if (body.action === "correct") {
    const schema = z.object({ amount: z.union([z.string(), z.number()]) });
    const data = schema.parse(body);
    const amt = typeof data.amount === "string" ? BigInt(data.amount.replace(/[^\d-]/g, "")) : BigInt(Math.round(data.amount));
    const newTx = await correctTransaction(id, amt, auth.session.userId);
    return NextResponse.json(serializeBigInt({ transaction: newTx }));
  }
  // generic update of description/category/status
  const updated = await prisma.transaction.update({
    where: { id },
    data: {
      description: body.description ?? t.description,
      categoryId: body.categoryId ?? t.categoryId,
      status: body.status ?? t.status,
      notes: body.notes ?? t.notes,
    },
  });
  return NextResponse.json({ transaction: updated });
}
