import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";
import fs from "fs";
import path from "path";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;
  const { id } = await params;
  const att = await prisma.transactionAttachment.findFirst({ where: { id, familyId: auth.familyId } });
  if (!att) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const filePath = path.join(process.cwd(), "public", att.storagePath);
  if (!fs.existsSync(filePath)) return NextResponse.json({ error: "File missing" }, { status: 404 });
  const buf = fs.readFileSync(filePath);
  return new NextResponse(buf, {
    headers: {
      "Content-Type": att.mimeType,
      "Content-Disposition": `inline; filename="${att.originalName || "proof"}"`,
      "Cache-Control": "private, max-age=300",
    },
  });
}
