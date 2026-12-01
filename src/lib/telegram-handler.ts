import { prisma } from "./prisma";
import { sendTelegramText, downloadTelegramFile } from "./telegram";
import { runOcr } from "./ocr";
import { parseAmount, formatRupiah } from "./money";
import { createTransaction, accountBalance, familyAssetTotal, voidTransaction, correctTransaction } from "./finance";
import { TransactionType } from "@prisma/client";
import fs from "fs";
import path from "path";

type TgMsg = any;

function textOf(msg: TgMsg): string {
  return msg.text || msg.caption || "";
}

function mediaFileId(msg: TgMsg): string | null {
  if (msg.photo && Array.isArray(msg.photo) && msg.photo.length > 0) {
    return msg.photo[msg.photo.length - 1].file_id;
  }
  if (msg.document) return msg.document.file_id;
  return null;
}

export async function handleTelegramUpdate(update: any) {
  const msg = update?.message;
  if (!msg) return;
  const chatId = msg.chat?.id;
  const fromId = msg.from?.id?.toString();
  const fromName = msg.from?.first_name || msg.from?.username || "Pengguna";
  if (!chatId || !fromId) return;

  const replyKeyboard = {
    keyboard: [
      [{ text: "💰 Saldo" }, { text: "📊 Laporan" }],
      [{ text: "📝 Catat" }, { text: "🔗 Hubungkan" }],
      [{ text: "❓ Bantuan" }],
    ],
    resize_keyboard: true,
    one_time_keyboard: false,
  };

  // /start command
  const text = textOf(msg).trim();
  if (text.startsWith("/start") || text === "🏠 Start") {
    await sendTelegramText(chatId, `Halo ${fromName}! 👋\n\nID Telegram Anda: <code>${fromId}</code>\n\nUntuk mencatat keuangan, minta pemilik akun keluarga mendaftarkan ID ini di halaman Pengaturan aplikasi. Setelah terdaftar, gunakan menu di bawah.`, replyKeyboard);
    return;
  }
  if (text.startsWith("/help")) {
    await sendTelegramText(chatId, "Perintah: Saldo, Saldo BCA, Pemasukan ... Rp..., Pengeluaran ... Rp..., Rekap/Laporan bulan ini, Transaksi terakhir, Anggaran bulan ini, Target tabungan, Batalkan <id>, Koreksi <id> menjadi Rp...", replyKeyboard);
    return;
  }

  // authorization
  const tgAcc = await prisma.telegramAccount.findUnique({ where: { telegramUserId: fromId } });
  if (!tgAcc || !tgAcc.verified || !tgAcc.active || !tgAcc.familyId) {
    await sendTelegramText(chatId, "Nomor/akun Anda tidak terdaftar atau belum diverifikasi. Hubungi pemilik akun. ID Anda: " + fromId);
    return;
  }
  const familyId = tgAcc.familyId;
  const userId = tgAcc.userId;
  const family = await prisma.family.findUnique({ where: { id: familyId } });
  if (!family) {
    await sendTelegramText(chatId, "Keluarga tidak ditemukan.");
    return;
  }

  const accounts = await prisma.account.findMany({ where: { familyId, isActive: true } });
  const categories = await prisma.category.findMany({ where: { familyId, isActive: true } });

  // media handling
  let ocrAmount: bigint | null = null;
  let attachmentId: string | null = null;
  const mid = mediaFileId(msg);
  if (mid) {
    try {
      const downloaded = await downloadTelegramFile(mid);
      if (downloaded) {
        const dir = path.join(process.cwd(), "public", "uploads");
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        const filename = `${Date.now()}-${mid}`;
        const storagePath = path.join("uploads", filename);
        fs.writeFileSync(path.join(process.cwd(), "public", storagePath), downloaded.buffer);
        const att = await prisma.transactionAttachment.create({
          data: { familyId, type: "IMAGE", mimeType: downloaded.mimeType, storagePath, originalName: filename, sizeBytes: downloaded.buffer.length },
        });
        attachmentId = att.id;
        const ocr = await runOcr(downloaded.buffer, downloaded.mimeType);
        ocrAmount = ocr.amount;
        await prisma.transactionAttachment.update({ where: { id: att.id }, data: { ocrText: ocr.text, extractedJson: { amount: ocr.amount?.toString() || null } } });
      }
    } catch (e) {
      console.error("media error", e);
    }
  }

  // normalize button text (strip emoji & extra spaces)
  const body = text.replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{27BF}]/gu, "").trim() || text.trim();
  const lower = body.toLowerCase();

  function findAccount(t: string) {
    const l = t.toLowerCase();
    let found = accounts.find((a) => l.includes(a.name.toLowerCase()));
    if (found) return found;
    if (l.includes("tunai") || l.includes("cash")) return accounts.find((a) => a.type === "CASH") || null;
    if (l.includes("bca")) return accounts.find((a) => a.name.toLowerCase().includes("bca")) || null;
    return null;
  }
  function findCategory(t: string, type: "INCOME" | "EXPENSE") {
    const l = t.toLowerCase();
    return categories.find((c) => (c.type === type || c.type === "BOTH") && l.includes(c.name.toLowerCase().split(" ")[0]));
  }

  // catat (prompt)
  if (lower === "catat") {
    await sendTelegramText(chatId, "Ketik transaksi Anda, contoh:\n- Pemasukan gaji Rp8.000.000 masuk BCA\n- Pengeluaran belanja Rp250.000\n- Transfer dari BCA ke Tunai Rp100.000\n\nAnda juga bisa kirim foto nota.", replyKeyboard);
    return;
  }

  // hubungkan
  if (lower === "hubungkan") {
    await sendTelegramText(chatId, `ID Telegram Anda: <code>${fromId}</code>\n\nMinta pemilik akun keluarga mendaftarkan ID ini di halaman Pengaturan aplikasi (menu Akun Telegram Terdaftar).`, replyKeyboard);
    return;
  }

  // bantuan
  if (lower === "bantuan" || lower === "help") {
    await sendTelegramText(chatId, "Perintah:\n- Saldo / Saldo BCA\n- Pemasukan ... Rp... masuk ...\n- Pengeluaran ... Rp...\n- Transfer dari ... ke ... Rp...\n- Rekap / Laporan bulan ini\n- Transaksi terakhir\n- Anggaran bulan ini\n- Target tabungan\n- Batalkan <id>\n- Koreksi <id> menjadi Rp...", replyKeyboard);
    return;
  }

  // saldo
  if (lower.startsWith("saldo")) {
    const acc = findAccount(lower.replace("saldo", ""));
    if (acc) {
      const bal = await accountBalance(acc.id);
      await sendTelegramText(chatId, `Saldo ${acc.name}: ${formatRupiah(bal)}`);
    } else {
      let lines = "Saldo rekening:\n";
      for (const a of accounts) {
        if (a.type === "EQUITY") continue;
        const bal = await accountBalance(a.id);
        lines += `${a.name}: ${formatRupiah(bal)}\n`;
      }
      const total = await familyAssetTotal(familyId);
      lines += `\nTotal aset kas: ${formatRupiah(total)}`;
      await sendTelegramText(chatId, lines);
    }
    return;
  }

  // transaksi terakhir
  if (lower.includes("transaksi terakhir") || lower === "terakhir") {
    const txs = await prisma.transaction.findMany({
      where: { familyId, status: { in: ["FINAL", "CONFIRMED"] } },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { category: true, sourceAccount: true, destinationAccount: true },
    });
    if (txs.length === 0) { await sendTelegramText(chatId, "Belum ada transaksi."); return; }
    let lines = "Transaksi terakhir:\n";
    for (const t of txs) {
      const acc = t.type === "INCOME" ? t.destinationAccount?.name : t.sourceAccount?.name;
      lines += `${t.id} | ${t.type} | ${formatRupiah(t.amount)} | ${t.description} | ${acc || "-"}\n`;
    }
    await sendTelegramText(chatId, lines);
    return;
  }

  // rekap / laporan
  if (lower.includes("pemasukan hari ini") || lower.includes("pengeluaran hari ini") || lower.includes("rekap") || lower.includes("bulan ini") || lower.includes("minggu ini") || lower.includes("laporan")) {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const txs = await prisma.transaction.findMany({ where: { familyId, status: { in: ["FINAL", "CONFIRMED"] }, transactionDate: { gte: start, lt: end } } });
    let income = 0n, expense = 0n;
    for (const t of txs) {
      if (t.type === "INCOME" || t.type === "RETURN") income += t.amount;
      else if (t.type === "EXPENSE") expense += t.amount;
    }
    await sendTelegramText(chatId, `Rekap bulan ini:\nPemasukan: ${formatRupiah(income)}\nPengeluaran: ${formatRupiah(expense)}\nSelisih: ${formatRupiah(income - expense)}`);
    return;
  }

  // batalkan
  if (lower.startsWith("batalkan") || lower.startsWith("ya batalkan")) {
    const idMatch = body.match(/TRX-[A-Za-z0-9-]+/i);
    let trxId = idMatch ? idMatch[0] : body.split(" ").pop()!;
    // also handle direct id
    const t = await prisma.transaction.findFirst({ where: { familyId, id: trxId } });
    if (!t) { await sendTelegramText(chatId, "Transaksi tidak ditemukan."); return; }
    if (lower.startsWith("batalkan")) {
      await sendTelegramText(chatId, `Konfirmasi pembatalan ${t.id}? Balas "YA BATALKAN ${t.id}"`);
      return;
    }
    await voidTransaction(t.id, "Dibatalkan via Telegram", userId);
    const total = await familyAssetTotal(familyId);
    await sendTelegramText(chatId, `Transaksi ${t.id} dibatalkan.\nTotal aset kas: ${formatRupiah(total)}`);
    return;
  }

  // koreksi
  if (lower.startsWith("koreksi")) {
    const idMatch = body.match(/TRX-[A-Za-z0-9-]+/i) || body.match(/\S+/);
    const amt = parseAmount(body);
    if (!amt) { await sendTelegramText(chatId, "Format: Koreksi <id> menjadi Rp275.000"); return; }
    const t = await prisma.transaction.findFirst({ where: { familyId, id: idMatch ? idMatch[0] : "" } });
    if (!t) { await sendTelegramText(chatId, "Transaksi tidak ditemukan."); return; }
    const newTx = await correctTransaction(t.id, amt, userId);
    await sendTelegramText(chatId, `Transaksi dikoreksi.\nID baru: ${newTx.id}\nNominal: ${formatRupiah(amt)}`);
    return;
  }

  // anggaran
  if (lower.startsWith("anggaran") || lower.includes("sisa anggaran")) {
    const now = new Date();
    const budgets = await prisma.budget.findMany({ where: { familyId, periodYear: now.getFullYear(), periodMonth: now.getMonth() + 1 }, include: { category: true } });
    if (budgets.length === 0) { await sendTelegramText(chatId, "Belum ada anggaran bulan ini."); return; }
    let lines = "Anggaran bulan ini:\n";
    for (const b of budgets) {
      const spent = await prisma.transaction.aggregate({ where: { familyId, categoryId: b.categoryId, type: "EXPENSE", status: { in: ["FINAL", "CONFIRMED"] }, transactionDate: { gte: new Date(now.getFullYear(), now.getMonth(), 1), lt: new Date(now.getFullYear(), now.getMonth() + 1, 1) } }, _sum: { amount: true } });
      const used = spent._sum.amount || 0n;
      lines += `${b.category.name}: ${formatRupiah(used)} / ${formatRupiah(b.amount)} (sisa ${formatRupiah(b.amount - used)})\n`;
    }
    await sendTelegramText(chatId, lines);
    return;
  }

  // buat anggaran
  if (lower.startsWith("buat anggaran")) {
    const amt = parseAmount(body);
    const catMatch = body.match(/anggaran\s+(.+?)\s+Rp/i);
    const catName = catMatch ? catMatch[1].trim() : null;
    const now = new Date();
    if (!amt || !catName) { await sendTelegramText(chatId, "Format: Buat anggaran makan Rp2.000.000"); return; }
    let category = categories.find((c) => c.name.toLowerCase().includes(catName.toLowerCase()));
    if (!category) category = await prisma.category.create({ data: { familyId, name: catName, type: "EXPENSE" } });
    await prisma.budget.upsert({
      where: { familyId_categoryId_periodYear_periodMonth: { familyId, categoryId: category.id, periodYear: now.getFullYear(), periodMonth: now.getMonth() + 1 } },
      create: { familyId, categoryId: category.id, periodYear: now.getFullYear(), periodMonth: now.getMonth() + 1, amount: amt },
      update: { amount: amt },
    });
    await sendTelegramText(chatId, `Anggaran ${category.name} diset ${formatRupiah(amt)}.`);
    return;
  }

  // target tabungan
  if (lower.startsWith("target") || lower.includes("target tabungan")) {
    const goals = await prisma.savingsGoal.findMany({ where: { familyId } });
    if (goals.length === 0) { await sendTelegramText(chatId, "Belum ada target tabungan."); return; }
    let lines = "Target tabungan:\n";
    for (const g of goals) {
      const pct = g.targetAmount > 0n ? Number((g.currentAmount * 100n) / g.targetAmount) : 0;
      lines += `${g.name}: ${formatRupiah(g.currentAmount)} / ${formatRupiah(g.targetAmount)} (${pct}%)\n`;
    }
    await sendTelegramText(chatId, lines);
    return;
  }

  // transaction creation
  const isIn = lower.startsWith("pemasukan");
  const isOut = lower.startsWith("pengeluaran");
  const isTransfer = lower.startsWith("transfer");

  if (isIn || isOut || isTransfer) {
    const amount = parseAmount(body) || ocrAmount;
    if (!amount) { await sendTelegramText(chatId, "Nominal tidak terbaca. Mohon ketik nominal."); return; }
    if (ocrAmount && parseAmount(body) && ocrAmount !== parseAmount(body)) {
      await sendTelegramText(chatId, `Nominal pesan ${formatRupiah(parseAmount(body)!)} berbeda dengan bukti ${formatRupiah(ocrAmount)}. Mohon konfirmasi.`);
      return;
    }
    let type: TransactionType = "EXPENSE";
    if (isIn) type = "INCOME";
    if (isTransfer) type = "TRANSFER";
    const acc = findAccount(body);
    let sourceAccountId: string | null = null;
    let destinationAccountId: string | null = null;
    if (type === "INCOME") destinationAccountId = acc?.id || accounts.find((a) => a.type === "BANK")?.id || null;
    else if (type === "EXPENSE") sourceAccountId = acc?.id || accounts.find((a) => a.type === "BANK")?.id || null;
    else {
      const fromMatch = body.match(/dari\s+(\w+)/i);
      const toMatch = body.match(/ke\s+(\w+)/i);
      const fromAcc = fromMatch ? accounts.find((a) => a.name.toLowerCase().includes(fromMatch[1].toLowerCase())) : null;
      const toAcc = toMatch ? accounts.find((a) => a.name.toLowerCase().includes(toMatch[1].toLowerCase())) : null;
      sourceAccountId = fromAcc?.id || null;
      destinationAccountId = toAcc?.id || null;
    }
    if ((type === "INCOME" && !destinationAccountId) || (type === "EXPENSE" && !sourceAccountId) || (type === "TRANSFER" && (!sourceAccountId || !destinationAccountId))) {
      await sendTelegramText(chatId, "Rekening tidak teridentifikasi. Sebutkan nama rekening.");
      return;
    }
    const catType = type === "INCOME" ? "INCOME" : "EXPENSE";
    const cat = findCategory(body, catType as any);
    const categoryId = cat?.id || null;
    const desc = body.replace(/Rp[\s\d.,]+/gi, "").replace(/\s+/g, " ").trim().slice(0, 120) || (type === "INCOME" ? "Pemasukan" : type === "EXPENSE" ? "Pengeluaran" : "Transfer");
    const trxDate = new Date();
    const res = await createTransaction({ familyId, type, description: desc, amount, transactionDate: trxDate, categoryId, sourceAccountId, destinationAccountId, channel: "WHATSAPP", createdByUserId: userId, whatsappMessageId: msg.message_id?.toString(), idempotencyKey: `tg-${msg.message_id}`, status: "FINAL" });
    if (res.duplicate) { await sendTelegramText(chatId, "Transaksi sudah tercatat sebelumnya (duplikat)."); return; }
    const trx = res.transaction;
    if (attachmentId) await prisma.transactionAttachment.update({ where: { id: attachmentId }, data: { transactionId: trx.id } });
    await prisma.auditLog.create({ data: { familyId, actorUserId: userId, action: "CREATE_TRANSACTION", entityType: "Transaction", entityId: trx.id, after: { type, amount: amount.toString(), description: desc } } });
    let acctName = "", acctBal = 0n;
    if (type === "INCOME" && destinationAccountId) { const a = accounts.find((x) => x.id === destinationAccountId)!; acctName = a.name; acctBal = await accountBalance(destinationAccountId); }
    else if (type === "EXPENSE" && sourceAccountId) { const a = accounts.find((x) => x.id === sourceAccountId)!; acctName = a.name; acctBal = await accountBalance(sourceAccountId); }
    else if (type === "TRANSFER" && destinationAccountId) { const a = accounts.find((x) => x.id === destinationAccountId)!; acctName = a.name; acctBal = await accountBalance(destinationAccountId); }
    const total = await familyAssetTotal(familyId);
    await sendTelegramText(chatId, `Transaksi berhasil dicatat.\n\nJenis: ${type === "INCOME" ? "Pemasukan" : type === "EXPENSE" ? "Pengeluaran" : "Transfer"}\nTanggal: ${trxDate.toLocaleDateString("id-ID")}\nKeterangan: ${desc}\nNominal: ${formatRupiah(amount)}\nRekening: ${acctName}\n\nSaldo rekening: ${formatRupiah(acctBal)}\nSaldo seluruh aset kas: ${formatRupiah(total)}\n\nID Transaksi: ${trx.id}`);
    return;
  }

  await sendTelegramText(chatId, "Perintah tidak dikenali. Ketik /help untuk daftar perintah.");
}
