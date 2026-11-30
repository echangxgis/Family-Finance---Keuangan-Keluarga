import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";
import { serializeBigInt } from "@/lib/serialize";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const where: any = { familyId: auth.familyId, status: { in: ["FINAL", "CONFIRMED"] } };
  if (from || to) {
    where.transactionDate = {};
    if (from) where.transactionDate.gte = new Date(from);
    if (to) where.transactionDate.lte = new Date(to);
  }
  const txs = await prisma.transaction.findMany({ where, include: { category: true, sourceAccount: true, destinationAccount: true } });

  const byCategory: Record<string, bigint> = {};
  let income = 0n;
  let expense = 0n;
  for (const t of txs) {
    if (t.type === "INCOME" || t.type === "RETURN") income += t.amount;
    else if (t.type === "EXPENSE") {
      expense += t.amount;
      const key = t.category?.name || "Lain-lain";
      byCategory[key] = (byCategory[key] || 0n) + t.amount;
    }
  }

  return NextResponse.json(serializeBigInt({
    income: income.toString(),
    expense: expense.toString(),
    net: (income - expense).toString(),
    byCategory: Object.fromEntries(Object.entries(byCategory).map(([k, v]) => [k, v.toString()])),
    count: txs.length,
    transactions: txs,
  }));
}
