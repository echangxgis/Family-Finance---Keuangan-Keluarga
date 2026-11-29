import { prisma } from "./prisma";
import { TransactionType, TransactionStatus } from "@prisma/client";

const EQUITY_NAME = "Ekuitas Keluarga";

export async function ensureEquityAccount(familyId: string) {
  let acc = await prisma.account.findFirst({ where: { familyId, type: "EQUITY" as any } });
  if (!acc) {
    acc = await prisma.account.create({
      data: { familyId, name: EQUITY_NAME, type: "EQUITY" as any, openingBalance: 0n, isActive: true },
    });
  }
  return acc;
}

export type CreateTransactionInput = {
  familyId: string;
  type: TransactionType;
  description: string;
  amount: bigint;
  transactionDate: Date;
  categoryId?: string | null;
  sourceAccountId?: string | null;
  destinationAccountId?: string | null;
  channel?: any;
  createdByUserId?: string | null;
  idempotencyKey?: string | null;
  whatsappMessageId?: string | null;
  notes?: string | null;
  status?: TransactionStatus;
};

export async function createTransaction(input: CreateTransactionInput) {
  // idempotency check
  if (input.idempotencyKey) {
    const existing = await prisma.transaction.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
    if (existing) return { transaction: existing, duplicate: true };
  }

  const tx = await prisma.$transaction(async (db) => {
    const equity = await db.account.findFirst({ where: { familyId: input.familyId, type: "EQUITY" as any } })
      || await db.account.create({ data: { familyId: input.familyId, name: EQUITY_NAME, type: "EQUITY" as any, openingBalance: 0n } });

    const transaction = await db.transaction.create({
      data: {
        familyId: input.familyId,
        type: input.type,
        status: input.status || "FINAL",
        description: input.description,
        amount: input.amount,
        transactionDate: input.transactionDate,
        categoryId: input.categoryId || null,
        sourceAccountId: input.sourceAccountId || null,
        destinationAccountId: input.destinationAccountId || null,
        channel: input.channel || "DASHBOARD",
        createdByUserId: input.createdByUserId || null,
        idempotencyKey: input.idempotencyKey || null,
        whatsappMessageId: input.whatsappMessageId || null,
        notes: input.notes || null,
      },
    });

    // journal entry
    const entry = await db.journalEntry.create({
      data: {
        familyId: input.familyId,
        transactionId: transaction.id,
        description: input.description,
        entryDate: input.transactionDate,
      },
    });

    const lines: { journalEntryId: string; accountId: string; debit: bigint; credit: bigint; memo?: string }[] = [];
    const amt = input.amount;

    if (input.type === "INCOME") {
      if (!input.destinationAccountId) throw new Error("destination account required for income");
      lines.push({ journalEntryId: entry.id, accountId: input.destinationAccountId, debit: amt, credit: 0n });
      lines.push({ journalEntryId: entry.id, accountId: equity.id, debit: 0n, credit: amt });
    } else if (input.type === "EXPENSE") {
      if (!input.sourceAccountId) throw new Error("source account required for expense");
      lines.push({ journalEntryId: entry.id, accountId: equity.id, debit: amt, credit: 0n });
      lines.push({ journalEntryId: entry.id, accountId: input.sourceAccountId, debit: 0n, credit: amt });
    } else if (input.type === "TRANSFER") {
      if (!input.sourceAccountId || !input.destinationAccountId) throw new Error("both accounts required for transfer");
      lines.push({ journalEntryId: entry.id, accountId: input.destinationAccountId, debit: amt, credit: 0n });
      lines.push({ journalEntryId: entry.id, accountId: input.sourceAccountId, debit: 0n, credit: amt });
    } else if (input.type === "RETURN") {
      if (!input.destinationAccountId) throw new Error("destination account required");
      lines.push({ journalEntryId: entry.id, accountId: input.destinationAccountId, debit: amt, credit: 0n });
      lines.push({ journalEntryId: entry.id, accountId: equity.id, debit: 0n, credit: amt });
    } else if (input.type === "ADJUSTMENT") {
      // amount can be positive (increase) to destination, negative handled by caller passing signed? We assume adjustment increases destination
      if (input.destinationAccountId) {
        lines.push({ journalEntryId: entry.id, accountId: input.destinationAccountId, debit: amt, credit: 0n });
        lines.push({ journalEntryId: entry.id, accountId: equity.id, debit: 0n, credit: amt });
      } else if (input.sourceAccountId) {
        lines.push({ journalEntryId: entry.id, accountId: equity.id, debit: amt, credit: 0n });
        lines.push({ journalEntryId: entry.id, accountId: input.sourceAccountId, debit: 0n, credit: amt });
      } else {
        throw new Error("account required for adjustment");
      }
    }

    if (lines.length) await db.journalLine.createMany({ data: lines });

    return transaction;
  }, { isolationLevel: "Serializable" });

  return { transaction: tx, duplicate: false };
}

export async function accountBalance(accountId: string): Promise<bigint> {
  const acc = await prisma.account.findUnique({ where: { id: accountId } });
  if (!acc) throw new Error("Account not found");
  const agg = await prisma.journalLine.aggregate({
    where: { accountId },
    _sum: { debit: true, credit: true },
  });
  const debit = agg._sum.debit ?? 0n;
  const credit = agg._sum.credit ?? 0n;
  return acc.openingBalance + debit - credit;
}

export async function familyAssetTotal(familyId: string): Promise<bigint> {
  const accounts = await prisma.account.findMany({ where: { familyId, isActive: true } });
  let total = 0n;
  for (const a of accounts) {
    if (a.type === "EQUITY") continue;
    const bal = await accountBalance(a.id);
    total += bal;
  }
  return total;
}

export async function voidTransaction(transactionId: string, reason: string, actorUserId?: string | null) {
  return prisma.$transaction(async (db) => {
    const t = await db.transaction.findUnique({ where: { id: transactionId } });
    if (!t) throw new Error("Transaction not found");
    if (t.status === "VOIDED" || t.status === "CANCELLED") throw new Error("Already voided");
    // mark voided
    await db.transaction.update({
      where: { id: transactionId },
      data: { status: "VOIDED", voidReason: reason },
    });
    // reverse journal: create a reversing entry
    const origEntry = await db.journalEntry.findUnique({ where: { transactionId } });
    if (origEntry) {
      const lines = await db.journalLine.findMany({ where: { journalEntryId: origEntry.id } });
      const revEntry = await db.journalEntry.create({
        data: {
          familyId: t.familyId,
          description: `Pembatalan: ${t.description}`,
          entryDate: new Date(),
        },
      });
      await db.journalLine.createMany({
        data: lines.map((l) => ({
          journalEntryId: revEntry.id,
          accountId: l.accountId,
          debit: l.credit,
          credit: l.debit,
          memo: "reversal",
        })),
      });
    }
    // create a void transaction record for audit
    await db.transaction.create({
      data: {
        familyId: t.familyId,
        type: t.type,
        status: "VOIDED",
        description: `VOID of ${t.id}: ${reason}`,
        amount: t.amount,
        transactionDate: new Date(),
        voidOfTransactionId: t.id,
        voidReason: reason,
        createdByUserId: actorUserId || null,
        channel: "DASHBOARD",
      },
    });
    return t;
  }, { isolationLevel: "Serializable" });
}

export async function correctTransaction(transactionId: string, newAmount: bigint, actorUserId?: string | null) {
  // void old + create new corrected transaction (copy details)
  const t = await prisma.transaction.findUnique({ where: { id: transactionId } });
  if (!t) throw new Error("Transaction not found");
  if (t.status === "VOIDED" || t.status === "CANCELLED") throw new Error("Cannot correct voided transaction");
  await voidTransaction(transactionId, "Koreksi nominal", actorUserId);
  const res = await createTransaction({
    familyId: t.familyId,
    type: t.type,
    description: t.description,
    amount: newAmount,
    transactionDate: t.transactionDate,
    categoryId: t.categoryId,
    sourceAccountId: t.sourceAccountId,
    destinationAccountId: t.destinationAccountId,
    channel: t.channel,
    createdByUserId: actorUserId || t.createdByUserId,
    notes: `Koreksi dari ${transactionId}`,
    status: "FINAL",
  });
  return res.transaction;
}
