import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";
import { z } from "zod";
import { serializeBigInt } from "@/lib/serialize";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;
  const { searchParams } = new URL(req.url);
  const year = Number(searchParams.get("year") || new Date().getFullYear());
  const month = Number(searchParams.get("month") || new Date().getMonth() + 1);
  const budgets = await prisma.budget.findMany({
    where: { familyId: auth.familyId, periodYear: year, periodMonth: month },
    include: { category: true, account: true },
  });
  return NextResponse.json(serializeBigInt({ budgets }));
}

const schema = z.object({
  categoryId: z.string(),
  accountId: z.string().optional().nullable(),
  periodYear: z.number(),
  periodMonth: z.number(),
  amount: z.union([z.string(), z.number()]),
  alertAt: z.number().optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;
  try {
    const data = schema.parse(await req.json());
    const amount = typeof data.amount === "string" ? BigInt(data.amount.replace(/[^\d-]/g, "")) : BigInt(Math.round(data.amount));
    const b = await prisma.budget.upsert({
      where: { familyId_categoryId_periodYear_periodMonth: { familyId: auth.familyId, categoryId: data.categoryId, periodYear: data.periodYear, periodMonth: data.periodMonth } },
      create: { familyId: auth.familyId, categoryId: data.categoryId, accountId: data.accountId, periodYear: data.periodYear, periodMonth: data.periodMonth, amount, alertAt: data.alertAt || 80 },
      update: { amount, accountId: data.accountId, alertAt: data.alertAt || 80 },
    });
    return NextResponse.json(serializeBigInt({ budget: b }));
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "error" }, { status: 400 });
  }
}
