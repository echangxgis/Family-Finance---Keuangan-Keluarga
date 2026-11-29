import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";

export async function GET() {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;
  const members = await prisma.familyMember.findMany({ where: { familyId: auth.familyId }, include: { user: true } });
  return NextResponse.json({ members });
}
