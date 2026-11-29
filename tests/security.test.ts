import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "../src/lib/prisma";

describe("Security", () => {
  let familyA: string;
  let familyB: string;
  let userA: string;

  beforeAll(async () => {
    const ua = await prisma.user.create({ data: { name: "A", email: `a${Date.now()}@x.com`, passwordHash: "x" } });
    const ub = await prisma.user.create({ data: { name: "B", email: `b${Date.now()}@x.com`, passwordHash: "x" } });
    userA = ua.id;
    const fa = await prisma.family.create({ data: { name: "Fam A" } });
    const fb = await prisma.family.create({ data: { name: "Fam B" } });
    familyA = fa.id;
    familyB = fb.id;
    await prisma.familyMember.create({ data: { familyId: familyA, userId: ua.id, role: "OWNER" } });
    await prisma.familyMember.create({ data: { familyId: familyB, userId: ub.id, role: "OWNER" } });
  });

  afterAll(async () => {
    await prisma.family.deleteMany({ where: { id: { in: [familyA, familyB] } } });
    await prisma.user.deleteMany({ where: { id: userA } });
  });

  it("unregistered phone has no WhatsappAccount", async () => {
    const acc = await prisma.whatsappAccount.findUnique({ where: { phoneE164: "+628999999999" } });
    expect(acc).toBeNull();
  });

  it("transactions are isolated by family", async () => {
    const accA = await prisma.account.create({ data: { familyId: familyA, name: "BankA", type: "BANK", openingBalance: 0n } });
    await prisma.transaction.create({ data: { familyId: familyA, type: "INCOME", status: "FINAL", description: "secret", amount: 100n, transactionDate: new Date(), destinationAccountId: accA.id } });
    const txsB = await prisma.transaction.findMany({ where: { familyId: familyB } });
    expect(txsB.length).toBe(0);
    await prisma.account.delete({ where: { id: accA.id } });
  });
});
