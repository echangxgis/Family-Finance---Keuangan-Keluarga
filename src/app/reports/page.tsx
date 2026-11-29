"use client";
import { useEffect, useState } from "react";
import Nav from "@/components/Nav";
import { formatRupiah } from "@/lib/money";

export default function ReportsPage() {
  const [data, setData] = useState<any>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  async function load() {
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    const res = await fetch(`/api/reports/summary?${params.toString()}`);
    setData(await res.json());
  }
  useEffect(() => { load(); }, []);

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
    <div>
      <Nav />
      <main className="max-w-6xl mx-auto p-4 space-y-4">
        <h1 className="text-2xl font-bold">Laporan</h1>
        <div className="flex gap-2 flex-wrap">
          <input type="date" className="border rounded px-3 py-2" value={from} onChange={(e) => setFrom(e.target.value)} />
          <input type="date" className="border rounded px-3 py-2" value={to} onChange={(e) => setTo(e.target.value)} />
          <button onClick={load} className="bg-blue-600 text-white px-4 py-2 rounded">Terapkan</button>
          <button onClick={exportCsv} className="bg-green-600 text-white px-4 py-2 rounded">Ekspor CSV</button>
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
      </main>
    </div>
  );
}

function Card({ title, value }: { title: string; value: string }) {
  return <div className="bg-white rounded-xl shadow p-4"><div className="text-sm text-gray-500">{title}</div><div className="text-xl font-bold mt-1">{value}</div></div>;
}
