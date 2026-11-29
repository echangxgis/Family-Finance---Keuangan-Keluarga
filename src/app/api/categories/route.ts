import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";
import { z } from "zod";

export async function GET() {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;
  const categories = await prisma.category.findMany({ where: { familyId: auth.familyId, isActive: true }, orderBy: { name: "asc" } });
  return NextResponse.json({ categories });
}

const schema = z.object({
  name: z.string().min(1),
  type: z.enum(["INCOME", "EXPENSE", "BOTH"]),
  color: z.string().optional(),
  icon: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;
  try {
    const data = schema.parse(await req.json());
    const cat = await prisma.category.create({ data: { familyId: auth.familyId, name: data.name, type: data.type as any, color: data.color, icon: data.icon } });
    return NextResponse.json({ category: cat });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "error" }, { status: 400 });
  }
}
