import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";
import { z } from "zod";
import { serializeBigInt } from "@/lib/serialize";

export async function GET() {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;
  const goals = await prisma.savingsGoal.findMany({ where: { familyId: auth.familyId }, include: { account: true, contributions: true } });
  return NextResponse.json(serializeBigInt({ goals }));
}

const schema = z.object({
  name: z.string().min(1),
  targetAmount: z.union([z.string(), z.number()]),
  accountId: z.string().optional().nullable(),
  targetDate: z.string().optional().nullable(),
});

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;
  try {
    const data = schema.parse(await req.json());
    const amt = typeof data.targetAmount === "string" ? BigInt(data.targetAmount.replace(/[^\d-]/g, "")) : BigInt(Math.round(data.targetAmount));
    const g = await prisma.savingsGoal.create({
      data: {
        familyId: auth.familyId,
        name: data.name,
        targetAmount: amt,
        accountId: data.accountId,
        targetDate: data.targetDate ? new Date(data.targetDate) : null,
      },
    });
    return NextResponse.json(serializeBigInt({ goal: g }));
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "error" }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;
  const body = await req.json();
  if (body.action === "contribute") {
    const goal = await prisma.savingsGoal.findFirst({ where: { id: body.goalId, familyId: auth.familyId } });
    if (!goal) return NextResponse.json({ error: "not found" }, { status: 404 });
    const amt = BigInt(String(body.amount).replace(/[^\d-]/g, ""));
    await prisma.savingsContribution.create({ data: { savingsGoalId: goal.id, amount: amt, note: body.note } });
    await prisma.savingsGoal.update({ where: { id: goal.id }, data: { currentAmount: { increment: amt } } });
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "unknown action" }, { status: 400 });
}
