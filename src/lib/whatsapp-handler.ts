import { prisma } from "./prisma";
import { normalizePhone } from "./phone";
import { sendWhatsappText, downloadMedia } from "./whatsapp";
import { runOcr } from "./ocr";
import { parseAmount, formatRupiah } from "./money";
import { createTransaction, accountBalance, familyAssetTotal, voidTransaction, correctTransaction } from "./finance";
import { TransactionType } from "@prisma/client";
import fs from "fs";
import path from "path";

type Msg = any;

function textOf(msg: Msg): string {
  if (msg.type === "text") return msg.text?.body || "";
  if (msg.type === "image") return msg.image?.caption || "";
  if (msg.type === "document") return msg.document?.caption || "";
  return "";
}

function mediaIdOf(msg: Msg): string | null {
  if (msg.type === "image") return msg.image?.id || null;
  if (msg.type === "document") return msg.document?.id || null;
  return null;
}

export async function handleWhatsappMessage(ctx: {
  msg: Msg;
  value: any;
  waAcc: any;
  familyId: string | null;
  eventId: string;
}) {
  const { msg, waAcc, familyId } = ctx;
  const fromPhone = normalizePhone(msg.from);

  // authorization
  if (!waAcc || !waAcc.verified || !waAcc.active || !familyId) {
    await sendWhatsappText(fromPhone, "Nomor Anda tidak terdaftar atau belum diverifikasi. Hubungi pemilik akun.");
    return;
  }

  const family = await prisma.family.findUnique({ where: { id: familyId } });
  if (!family) {
    await sendWhatsappText(fromPhone, "Keluarga tidak ditemukan.");
    return;
  }

  const userId = waAcc.userId;
  const accounts = await prisma.account.findMany({ where: { familyId, isActive: true } });
  const categories = await prisma.category.findMany({ where: { familyId, isActive: true } });

  const body = textOf(msg).trim();
  const lower = body.toLowerCase();

  // media handling
  let ocrText = "";
  let ocrAmount: bigint | null = null;
  let attachmentId: string | null = null;
  const mid = mediaIdOf(msg);
  if (mid) {
    try {
      const { buffer, mimeType } = await downloadMedia(mid);
      const dir = path.join(process.cwd(), "public", "uploads");
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      const filename = `${Date.now()}-${mid}`;
      const storagePath = path.join("uploads", filename);
      fs.writeFileSync(path.join(process.cwd(), "public", storagePath), buffer);
      const att = await prisma.transactionAttachment.create({
        data: {
          familyId,
          type: "IMAGE",
          mimeType,
          storagePath,
          originalName: filename,
          sizeBytes: buffer.length,
        },
      });
      attachmentId = att.id;
      const ocr = await runOcr(buffer, mimeType);
      ocrText = ocr.text;
      ocrAmount = ocr.amount;
      await prisma.transactionAttachment.update({
        where: { id: att.id },
        data: { ocrText: ocr.text, extractedJson: { amount: ocr.amount?.toString() || null } },
      });
    } catch (e) {
      console.error("media download/ocr error", e);
    }
  }

  // helper to find account by name in text
  function findAccount(text: string) {
    const t = text.toLowerCase();
    // try exact contains
    let found = accounts.find((a) => t.includes(a.name.toLowerCase()));
    if (found) return found;
    // aliases
    if (t.includes("tunai") || t.includes("cash")) return accounts.find((a) => a.type === "CASH") || null;
    if (t.includes("bca")) return accounts.find((a) => a.name.toLowerCase().includes("bca")) || null;
    return null;
  }

  function findCategory(text: string, type: "INCOME" | "EXPENSE") {
    const t = text.toLowerCase();
    return categories.find((c) => c.type === type || c.type === "BOTH") && categories.find((c) => t.includes(c.name.toLowerCase().split(" ")[0]));
  }

  // Command: help
  if (lower === "help" || lower === "bantuan" || lower === "") {
    await sendWhatsappText(fromPhone, "Perintah: Saldo, Saldo BCA, Pemasukan hari ini, Pengeluaran hari ini, Rekap bulan ini, Transaksi terakhir, Anggaran bulan ini, Target tabungan, Batalkan TRX-..., Koreksi TRX-... menjadi Rp...");
    return;
  }

  // Command: saldo
  if (lower.startsWith("saldo")) {
    const acc = findAccount(lower.replace("saldo", ""));
    if (acc) {
      const bal = await accountBalance(acc.id);
      await sendWhatsappText(fromPhone, `Saldo ${acc.name}: ${formatRupiah(bal)}`);
    } else {
      const total = await familyAssetTotal(familyId);
      // per account list
      let lines = "Saldo rekening:\n";
      for (const a of accounts) {
        if (a.type === "EQUITY") continue;
        const bal = await accountBalance(a.id);
        lines += `${a.name}: ${formatRupiah(bal)}\n`;
      }
      lines += `\nTotal aset kas: ${formatRupiah(total)}`;
      await sendWhatsappText(fromPhone, lines);
    }
    return;
  }

  // Command: transaksi terakhir
  if (lower.includes("transaksi terakhir") || lower === "terakhir") {
    const txs = await prisma.transaction.findMany({
      where: { familyId, status: { in: ["FINAL", "CONFIRMED"] } },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { category: true, sourceAccount: true, destinationAccount: true },
    });
    if (txs.length === 0) {
      await sendWhatsappText(fromPhone, "Belum ada transaksi.");
      return;
    }
    let lines = "Transaksi terakhir:\n";
    for (const t of txs) {
      const acc = t.type === "INCOME" ? t.destinationAccount?.name : t.sourceAccount?.name;
      lines += `${t.id} | ${t.type} | ${formatRupiah(t.amount)} | ${t.description} | ${acc || "-"}\n`;
    }
    await sendWhatsappText(fromPhone, lines);
    return;
  }

  // Command: rekap / pemasukan hari ini / pengeluaran hari ini / bulan ini
  if (lower.includes("pemasukan hari ini") || lower.includes("pengeluaran hari ini") || lower.includes("rekap") || lower.includes("bulan ini") || lower.includes("minggu ini")) {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const txs = await prisma.transaction.findMany({
      where: { familyId, status: { in: ["FINAL", "CONFIRMED"] }, transactionDate: { gte: start, lt: end } },
    });
    let income = 0n;
    let expense = 0n;
    for (const t of txs) {
      if (t.type === "INCOME" || t.type === "RETURN") income += t.amount;
      else if (t.type === "EXPENSE") expense += t.amount;
    }
    const net = income - expense;
    await sendWhatsappText(fromPhone, `Rekap bulan ini:\nPemasukan: ${formatRupiah(income)}\nPengeluaran: ${formatRupiah(expense)}\nSelisih: ${formatRupiah(net)}`);
    return;
  }

  // Command: batalkan
  if (lower.startsWith("batalkan")) {
    const m = body.match(/TRX-[A-Za-z0-9-]+/i);
    if (!m) {
      await sendWhatsappText(fromPhone, "Sebutkan ID transaksi, contoh: Batalkan TRX-20261129-001");
      return;
    }
    const trxId = m[0];
    // find transaction by id (id field stores TRX? our id is cuid, not TRX code). 
    // We'll treat the provided as transaction.id directly.
    const t = await prisma.transaction.findFirst({ where: { familyId, id: trxId } });
    if (!t) {
      await sendWhatsappText(fromPhone, "Transaksi tidak ditemukan.");
      return;
    }
    await sendWhatsappText(fromPhone, `Konfirmasi pembatalan ${trxId}? Balas "YA BATALKAN ${trxId}"`);
    // store pending? For simplicity, require explicit confirm keyword
    return;
  }
  if (lower.startsWith("ya batalkan")) {
    const m = body.match(/TRX-[A-Za-z0-9-]+/i) || body.match(/\S+$/);
    // try find by id in text
    const idMatch = body.match(/TRX-[A-Za-z0-9-]+/i);
    let trxId = idMatch ? idMatch[0] : body.split(" ").pop()!;
    const t = await prisma.transaction.findFirst({ where: { familyId, id: trxId } });
    if (!t) {
      await sendWhatsappText(fromPhone, "Transaksi tidak ditemukan.");
      return;
    }
    await voidTransaction(t.id, "Dibatalkan via WhatsApp", userId);
    const total = await familyAssetTotal(familyId);
    await sendWhatsappText(fromPhone, `Transaksi ${t.id} dibatalkan.\nTotal aset kas: ${formatRupiah(total)}`);
    return;
  }

  // Command: koreksi
  if (lower.startsWith("koreksi")) {
    const idMatch = body.match(/TRX-[A-Za-z0-9-]+/i);
    const amt = parseAmount(body);
    if (!idMatch || !amt) {
      await sendWhatsappText(fromPhone, "Format: Koreksi TRX-... menjadi Rp275.000");
      return;
    }
    const t = await prisma.transaction.findFirst({ where: { familyId, id: idMatch[0] } });
    if (!t) {
      await sendWhatsappText(fromPhone, "Transaksi tidak ditemukan.");
      return;
    }
    const newTx = await correctTransaction(t.id, amt, userId);
    await sendWhatsappText(fromPhone, `Transaksi dikoreksi.\nID baru: ${newTx.id}\nNominal: ${formatRupiah(amt)}`);
    return;
  }

  // Command: anggaran
  if (lower.startsWith("anggaran") || lower.includes("sisa anggaran")) {
    const now = new Date();
    const budgets = await prisma.budget.findMany({
      where: { familyId, periodYear: now.getFullYear(), periodMonth: now.getMonth() + 1 },
      include: { category: true },
    });
    if (budgets.length === 0) {
      await sendWhatsappText(fromPhone, "Belum ada anggaran bulan ini.");
      return;
    }
    let lines = "Anggaran bulan ini:\n";
    for (const b of budgets) {
      const spent = await prisma.transaction.aggregate({
        where: {
          familyId,
          categoryId: b.categoryId,
          type: "EXPENSE",
          status: { in: ["FINAL", "CONFIRMED"] },
          transactionDate: { gte: new Date(now.getFullYear(), now.getMonth(), 1), lt: new Date(now.getFullYear(), now.getMonth() + 1, 1) },
        },
        _sum: { amount: true },
      });
      const used = spent._sum.amount || 0n;
      const sisa = b.amount - used;
      lines += `${b.category.name}: ${formatRupiah(used)} / ${formatRupiah(b.amount)} (sisa ${formatRupiah(sisa)})\n`;
    }
    await sendWhatsappText(fromPhone, lines);
    return;
  }

  // Command: buat anggaran
  if (lower.startsWith("buat anggaran")) {
    const amt = parseAmount(body);
    // category name: between "anggaran" and amount
    const catMatch = body.match(/anggaran\s+(.+?)\s+Rp/i);
    const catName = catMatch ? catMatch[1].trim() : null;
    const now = new Date();
    const monthMatch = body.match(/untuk\s+(\w+)/i);
    // parse month name -> month number (simple: current month if not found)
    let month = now.getMonth() + 1;
    let year = now.getFullYear();
    if (!amt || !catName) {
      await sendWhatsappText(fromPhone, "Format: Buat anggaran makan Rp2.000.000 untuk Desember");
      return;
    }
    let category = categories.find((c) => c.name.toLowerCase().includes(catName.toLowerCase()));
    if (!category) {
      category = await prisma.category.create({ data: { familyId, name: catName, type: "EXPENSE" } });
    }
    await prisma.budget.upsert({
      where: { familyId_categoryId_periodYear_periodMonth: { familyId, categoryId: category.id, periodYear: year, periodMonth: month } },
      create: { familyId, categoryId: category.id, periodYear: year, periodMonth: month, amount: amt },
      update: { amount: amt },
    });
    await sendWhatsappText(fromPhone, `Anggaran ${category.name} ${month}/${year} diset ${formatRupiah(amt)}.`);
    return;
  }

  // Command: target tabungan
  if (lower.startsWith("target") || lower.includes("target tabungan")) {
    const goals = await prisma.savingsGoal.findMany({ where: { familyId } });
    if (goals.length === 0) {
      await sendWhatsappText(fromPhone, "Belum ada target tabungan.");
      return;
    }
    let lines = "Target tabungan:\n";
    for (const g of goals) {
      const pct = g.targetAmount > 0n ? Number((g.currentAmount * 100n) / g.targetAmount) : 0;
      lines += `${g.name}: ${formatRupiah(g.currentAmount)} / ${formatRupiah(g.targetAmount)} (${pct}%)\n`;
    }
    await sendWhatsappText(fromPhone, lines);
    return;
  }

  // Transaction creation: pemasukan / pengeluaran / transfer
  const isIn = lower.startsWith("pemasukan") || lower.startsWith("pemasukan");
  const isOut = lower.startsWith("pengeluaran") || lower.startsWith("belanja");
  const isTransfer = lower.startsWith("transfer");

  if (isIn || isOut || isTransfer) {
    const amount = parseAmount(body) || ocrAmount;
    if (!amount) {
      // ask
      await sendWhatsappText(fromPhone, "Nominal tidak terbaca. Mohon ketik nominal, contoh: Pengeluaran belanja dapur Rp250.000");
      return;
    }
    // message vs nota mismatch check
    if (ocrAmount && parseAmount(body) && ocrAmount !== parseAmount(body)) {
      await sendWhatsappText(fromPhone, `Nominal pesan ${formatRupiah(parseAmount(body)!)} berbeda dengan nota ${formatRupiah(ocrAmount)}. Mohon konfirmasi nominal yang benar.`);
      // store as pending? We'll not create final. Ask user to resend with correct.
      return;
    }

    let type: TransactionType = "EXPENSE";
    if (isIn) type = "INCOME";
    if (isTransfer) type = "TRANSFER";

    const acc = findAccount(body);
    let sourceAccountId: string | null = null;
    let destinationAccountId: string | null = null;
    if (type === "INCOME") {
      destinationAccountId = acc?.id || accounts.find((a) => a.type === "BANK")?.id || null;
    } else if (type === "EXPENSE") {
      sourceAccountId = acc?.id || accounts.find((a) => a.type === "BANK")?.id || null;
    } else {
      // transfer: parse "dari X ke Y"
      const fromMatch = body.match(/dari\s+(\w+)/i);
      const toMatch = body.match(/ke\s+(\w+)/i);
      const fromAcc = fromMatch ? accounts.find((a) => a.name.toLowerCase().includes(fromMatch[1].toLowerCase())) : null;
      const toAcc = toMatch ? accounts.find((a) => a.name.toLowerCase().includes(toMatch[1].toLowerCase())) : null;
      sourceAccountId = fromAcc?.id || null;
      destinationAccountId = toAcc?.id || null;
    }

    if ((type === "INCOME" && !destinationAccountId) || (type === "EXPENSE" && !sourceAccountId) || (type === "TRANSFER" && (!sourceAccountId || !destinationAccountId))) {
      await sendWhatsappText(fromPhone, "Rekening tidak teridentifikasi. Sebutkan nama rekening, contoh: dari BCA ke Tunai.");
      return;
    }

    // category
    let categoryId: string | null = null;
    const catType = type === "INCOME" ? "INCOME" : "EXPENSE";
    const cat = findCategory(body, catType as any);
    if (cat) categoryId = cat.id;

    // description
    const desc = body.replace(/Rp[\s\d.,]+/gi, "").replace(/\s+/g, " ").trim().slice(0, 120) || (type === "INCOME" ? "Pemasukan" : type === "EXPENSE" ? "Pengeluaran" : "Transfer");

    // transaction date: if user mentions date? default today
    const trxDate = new Date();

    const status = "FINAL";

    const res = await createTransaction({
      familyId,
      type,
      description: desc,
      amount,
      transactionDate: trxDate,
      categoryId,
      sourceAccountId,
      destinationAccountId,
      channel: "WHATSAPP",
      createdByUserId: userId,
      whatsappMessageId: msg.id,
      idempotencyKey: msg.id,
      status,
    });

    if (res.duplicate) {
      await sendWhatsappText(fromPhone, "Transaksi sudah tercatat sebelumnya (duplikat).");
      return;
    }

    const trx = res.transaction;
    // link attachment
    if (attachmentId) {
      await prisma.transactionAttachment.update({ where: { id: attachmentId }, data: { transactionId: trx.id } });
    }

    // audit log
    await prisma.auditLog.create({
      data: {
        familyId,
        actorUserId: userId,
        action: "CREATE_TRANSACTION",
        entityType: "Transaction",
        entityId: trx.id,
        after: { type, amount: amount.toString(), description: desc },
      },
    });

    // balances
    let acctName = "";
    let acctBal = 0n;
    if (type === "INCOME" && destinationAccountId) {
      const a = accounts.find((x) => x.id === destinationAccountId)!;
      acctName = a.name;
      acctBal = await accountBalance(destinationAccountId);
    } else if (type === "EXPENSE" && sourceAccountId) {
      const a = accounts.find((x) => x.id === sourceAccountId)!;
      acctName = a.name;
      acctBal = await accountBalance(sourceAccountId);
    } else if (type === "TRANSFER" && destinationAccountId) {
      const a = accounts.find((x) => x.id === destinationAccountId)!;
      acctName = a.name;
      acctBal = await accountBalance(destinationAccountId);
    }
    const total = await familyAssetTotal(familyId);

    const idLabel = trx.id;
    const typeLabel = type === "INCOME" ? "Pemasukan" : type === "EXPENSE" ? "Pengeluaran" : "Transfer";
    let reply = `Transaksi berhasil dicatat.\n\nJenis: ${typeLabel}\nTanggal: ${trxDate.toLocaleDateString("id-ID")}\nKeterangan: ${desc}\nNominal: ${formatRupiah(amount)}\nRekening: ${acctName}\n\nSaldo rekening: ${formatRupiah(acctBal)}\nSaldo seluruh aset kas: ${formatRupiah(total)}\n\nID Transaksi: ${idLabel}`;
    await sendWhatsappText(fromPhone, reply);
    return;
  }

  // fallback
  await sendWhatsappText(fromPhone, "Perintah tidak dikenali. Ketik 'bantuan' untuk daftar perintah.");
}
