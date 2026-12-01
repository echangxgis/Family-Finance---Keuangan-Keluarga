import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";

export async function GET() {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;
  let family = await prisma.family.findUnique({ where: { id: auth.familyId }, select: { inviteCode: true, name: true } });
  if (family && !family.inviteCode) {
    const code = (await import("crypto")).randomUUID();
    family = await prisma.family.update({ where: { id: auth.familyId }, data: { inviteCode: code }, select: { inviteCode: true, name: true } });
  }
  return NextResponse.json({ inviteCode: family?.inviteCode, familyName: family?.name });
}
