import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";
import { createTransaction } from "@/lib/finance";
import { z } from "zod";
import { TransactionType } from "@prisma/client";
import { serializeBigInt } from "@/lib/serialize";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const accountId = searchParams.get("accountId");
  const categoryId = searchParams.get("categoryId");
  const status = searchParams.get("status");
  const search = searchParams.get("search");

  const where: any = { familyId: auth.familyId };
  if (type) where.type = type;
  if (status) where.status = status;
  if (categoryId) where.categoryId = categoryId;
  if (from || to) {
    where.transactionDate = {};
    if (from) where.transactionDate.gte = new Date(from);
    if (to) where.transactionDate.lte = new Date(to);
  }
  if (accountId) {
    where.OR = [{ sourceAccountId: accountId }, { destinationAccountId: accountId }];
  }
  if (search) {
    where.description = { contains: search, mode: "insensitive" };
  }

  const transactions = await prisma.transaction.findMany({
    where,
    orderBy: { transactionDate: "desc" },
    include: { category: true, sourceAccount: true, destinationAccount: true, createdBy: true, attachments: true },
    take: 200,
  });
  return NextResponse.json(serializeBigInt({ transactions }));
}

const schema = z.object({
  type: z.enum(["INCOME", "EXPENSE", "TRANSFER", "ADJUSTMENT", "RETURN"]),
  description: z.string().min(1),
  amount: z.union([z.string(), z.number()]),
  transactionDate: z.string(),
  categoryId: z.string().optional().nullable(),
  sourceAccountId: z.string().optional().nullable(),
  destinationAccountId: z.string().optional().nullable(),
  status: z.string().optional(),
  notes: z.string().optional().nullable(),
  idempotencyKey: z.string().optional().nullable(),
});

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;
  try {
    const data = schema.parse(await req.json());
    const amount = typeof data.amount === "string" ? BigInt(data.amount.replace(/[^\d-]/g, "")) : BigInt(Math.round(data.amount));
    const res = await createTransaction({
      familyId: auth.familyId,
      type: data.type as TransactionType,
      description: data.description,
      amount,
      transactionDate: new Date(data.transactionDate),
      categoryId: data.categoryId,
      sourceAccountId: data.sourceAccountId,
      destinationAccountId: data.destinationAccountId,
      channel: "DASHBOARD",
      createdByUserId: auth.session.userId,
      notes: data.notes,
      status: (data.status as any) || "FINAL",
      idempotencyKey: data.idempotencyKey,
    });
    return NextResponse.json(serializeBigInt({ transaction: res.transaction, duplicate: res.duplicate }));
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "error" }, { status: 400 });
  }
}
