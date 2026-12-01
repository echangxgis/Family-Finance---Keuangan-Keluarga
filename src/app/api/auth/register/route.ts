import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, createSession } from "@/lib/auth";
import { z } from "zod";
import crypto from "crypto";

const schema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  familyName: z.string().min(2).optional(),
  inviteCode: z.string().optional(),
});

const DEFAULT_EXPENSE_CATEGORIES = [
  "Makanan dan kebutuhan dapur",
  "Belanja rumah tangga",
  "Listrik, air, dan internet",
  "Pendidikan",
  "Transportasi dan BBM",
  "Kesehatan",
  "Tempat tinggal",
  "Anak dan keluarga",
  "Cicilan dan utang",
  "Hiburan dan rekreasi",
  "Persembahan dan donasi",
  "Tabungan dan investasi",
  "Lain-lain",
];

const DEFAULT_INCOME_CATEGORIES = [
  "Gaji",
  "Usaha atau bisnis",
  "Pendapatan tambahan",
  "Bonus",
  "Hadiah",
  "Pengembalian dana",
  "Lain-lain",
];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = schema.parse(body);

    const exists = await prisma.user.findUnique({ where: { email: data.email } });
    if (exists) return NextResponse.json({ error: "Email sudah terdaftar" }, { status: 409 });

    const passwordHash = await hashPassword(data.password);

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { name: data.name, email: data.email, passwordHash },
      });

      let family: any;
      let role: "OWNER" | "MEMBER" = "OWNER";

      if (data.inviteCode) {
        family = await tx.family.findUnique({ where: { inviteCode: data.inviteCode } });
        if (!family) throw new Error("Kode undangan tidak valid");
        role = "MEMBER";
        await tx.familyMember.create({ data: { familyId: family.id, userId: user.id, role } });
      } else {
        family = await tx.family.create({ data: { name: data.familyName || `Keluarga ${data.name}`, inviteCode: crypto.randomUUID() } });
        await tx.familyMember.create({ data: { familyId: family.id, userId: user.id, role: "OWNER" } });
        // default accounts
        await tx.account.createMany({
          data: [
            { familyId: family.id, name: "BCA", type: "BANK", openingBalance: 0n },
            { familyId: family.id, name: "Tunai", type: "CASH", openingBalance: 0n },
            { familyId: family.id, name: "E-Wallet", type: "E_WALLET", openingBalance: 0n },
          ],
        });
        // default categories
        await tx.category.createMany({
          data: [
            ...DEFAULT_EXPENSE_CATEGORIES.map((n) => ({ familyId: family.id, name: n, type: "EXPENSE" as const, isDefault: true })),
            ...DEFAULT_INCOME_CATEGORIES.map((n) => ({ familyId: family.id, name: n, type: "INCOME" as const, isDefault: true })),
          ],
        });
      }
      return { user, family, role };
    });

    await createSession({ userId: result.user.id, email: result.user.email });
    return NextResponse.json({ ok: true, userId: result.user.id, familyId: result.family.id });
  } catch (e: any) {
    if (e?.issues) return NextResponse.json({ error: e.issues }, { status: 400 });
    return NextResponse.json({ error: e?.message || "Server error" }, { status: 500 });
  }
}
