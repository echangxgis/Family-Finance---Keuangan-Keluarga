"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { formatRupiah } from "@/lib/money";

export default function TransactionsPage() {
  const [txs, setTxs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    const res = await fetch("/api/transactions");
    const json = await res.json();
    setTxs(json.transactions || []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function voidTx(id: string) {
    const reason = prompt("Alasan pembatalan:");
    if (!reason) return;
    await fetch(`/api/transactions/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "void", reason }) });
    load();
  }

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto p-4">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold">Transaksi</h1>
          <a href="/transactions/new" className="bg-blue-600 text-white px-4 py-2 rounded">+ Tambah</a>
        </div>
        {loading ? <div>Memuat...</div> : (
          <div className="bg-white rounded-xl shadow overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="p-3 text-left">Tanggal</th>
                  <th className="p-3 text-left">Keterangan</th>
                  <th className="p-3 text-left">Kategori</th>
                  <th className="p-3 text-left">Rekening</th>
                  <th className="p-3 text-right">Nominal</th>
                  <th className="p-3 text-left">Status</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody>
                {txs.map((t) => (
                  <tr key={t.id} className="border-t">
                    <td className="p-3">{new Date(t.transactionDate).toLocaleDateString("id-ID")}</td>
                    <td className="p-3">{t.description}</td>
                    <td className="p-3">{t.category?.name || "-"}</td>
                    <td className="p-3">{t.sourceAccount?.name || t.destinationAccount?.name || "-"}</td>
                    <td className={`p-3 text-right font-medium ${t.type === "EXPENSE" ? "text-red-600" : "text-green-600"}`}>{formatRupiah(BigInt(t.amount))}</td>
                    <td className="p-3">{t.status}</td>
                    <td className="p-3">
                      {t.status !== "VOIDED" && (
                        <button onClick={() => voidTx(t.id)} className="text-red-600 text-xs">Batalkan</button>
                      )}
                    </td>
                  </tr>
                ))}
                {txs.length === 0 && <tr><td colSpan={7} className="p-4 text-center text-gray-500">Belum ada transaksi</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
