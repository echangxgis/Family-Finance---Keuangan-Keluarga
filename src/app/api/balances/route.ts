import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";
import { accountBalance, familyAssetTotal } from "@/lib/finance";
import { serializeBigInt } from "@/lib/serialize";

export async function GET() {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;
  const accounts = await prisma.account.findMany({ where: { familyId: auth.familyId, isActive: true } });
  const withBal = await Promise.all(accounts.map(async (a) => ({ ...a, balance: (await accountBalance(a.id)).toString() })));
  const total = await familyAssetTotal(auth.familyId);
  return NextResponse.json(serializeBigInt({ accounts: withBal, total }));
}
