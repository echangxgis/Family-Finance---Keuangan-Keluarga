import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";

export async function GET() {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;
  const logs = await prisma.auditLog.findMany({ where: { familyId: auth.familyId }, orderBy: { createdAt: "desc" }, take: 100 });
  return NextResponse.json({ logs });
}
