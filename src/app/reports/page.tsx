"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { formatRupiah } from "@/lib/money";

export default function ReportsPage() {
  const [data, setData] = useState<any>(null);
  const [transfers, setTransfers] = useState<any[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  async function load() {
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    const [r1, r2] = await Promise.all([
      fetch(`/api/reports/summary?${params.toString()}`).then((r) => r.json()),
      fetch(`/api/transactions?type=TRANSFER${from ? `&from=${from}` : ""}${to ? `&to=${to}` : ""}`).then((r) => r.json()),
    ]);
    setData(r1);
    setTransfers(r2.transactions || []);
  }
  useEffect(() => { load(); }, []);

  async function exportPdf() {
    if (!data) return;
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("Laporan Keuangan Keluarga", 14, 20);
    doc.setFontSize(11);
    doc.text(`Pemasukan: ${formatRupiah(BigInt(data.income))}`, 14, 32);
    doc.text(`Pengeluaran: ${formatRupiah(BigInt(data.expense))}`, 14, 40);
    doc.text(`Selisih: ${formatRupiah(BigInt(data.net))}`, 14, 48);
    let y = 60;
    doc.text("Pengeluaran per Kategori", 14, y); y += 8;
    if (data.byCategory) {
      for (const [k, v] of Object.entries(data.byCategory)) {
        doc.text(`${k}: ${formatRupiah(BigInt(v as string))}`, 14, y); y += 7;
      }
    }
    doc.save("laporan.pdf");
  }

  function exportCsv() {
    if (!data?.transactions) return;
    const rows = [["Tanggal", "Jenis", "Keterangan", "Kategori", "Nominal", "Rekening"]];
    for (const t of data.transactions) {
      rows.push([
        new Date(t.transactionDate).toLocaleDateString("id-ID"),
        t.type,
        t.description,
        t.category?.name || "",
        t.amount,
        t.sourceAccount?.name || t.destinationAccount?.name || "",
      ]);
    }
    const csv = rows.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "laporan.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto p-4 space-y-4">
        <h1 className="text-2xl font-bold">Laporan</h1>
        <div className="flex gap-2 flex-wrap">
          <input type="date" className="border rounded px-3 py-2" value={from} onChange={(e) => setFrom(e.target.value)} />
          <input type="date" className="border rounded px-3 py-2" value={to} onChange={(e) => setTo(e.target.value)} />
          <button onClick={load} className="bg-blue-600 text-white px-4 py-2 rounded">Terapkan</button>
          <button onClick={exportCsv} className="bg-green-600 text-white px-4 py-2 rounded">Ekspor CSV</button>
          <button onClick={exportPdf} className="bg-purple-600 text-white px-4 py-2 rounded">Ekspor PDF</button>
        </div>
        {data && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card title="Pemasukan" value={formatRupiah(BigInt(data.income))} />
            <Card title="Pengeluaran" value={formatRupiah(BigInt(data.expense))} />
            <Card title="Selisih" value={formatRupiah(BigInt(data.net))} />
          </div>
        )}
        {data?.byCategory && (
          <div className="bg-white rounded-xl shadow p-4">
            <h2 className="font-semibold mb-3">Pengeluaran per Kategori</h2>
            <ul className="divide-y">
              {Object.entries(data.byCategory).map(([k, v]) => (
                <li key={k} className="py-2 flex justify-between">
                  <span>{k}</span>
                  <span>{formatRupiah(BigInt(v as string))}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="bg-white rounded-xl shadow p-4">
          <h2 className="font-semibold mb-3">Riwayat Kas Berpindah (Transfer)</h2>
          {transfers.length === 0 ? (
            <p className="text-gray-500 text-sm">Belum ada transfer.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="p-2 text-left">Tanggal</th>
                  <th className="p-2 text-left">Dari</th>
                  <th className="p-2 text-left">Ke</th>
                  <th className="p-2 text-right">Nominal</th>
                </tr>
              </thead>
              <tbody>
                {transfers.map((t: any) => (
                  <tr key={t.id} className="border-t">
                    <td className="p-2">{new Date(t.transactionDate).toLocaleDateString("id-ID")}</td>
                    <td className="p-2">{t.sourceAccount?.name || "-"}</td>
                    <td className="p-2">{t.destinationAccount?.name || "-"}</td>
                    <td className="p-2 text-right font-medium text-purple-600">{formatRupiah(BigInt(t.amount))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AppShell>
  );
}

function Card({ title, value }: { title: string; value: string }) {
  return <div className="bg-white rounded-xl shadow p-4"><div className="text-sm text-gray-500">{title}</div><div className="text-xl font-bold mt-1">{value}</div></div>;
}
