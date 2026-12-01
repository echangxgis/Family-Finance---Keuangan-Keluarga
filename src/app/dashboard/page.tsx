"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { formatRupiah } from "@/lib/money";

export default function DashboardPage() {
  const [balances, setBalances] = useState<any>(null);
  const [summary, setSummary] = useState<any>(null);
  const [recent, setRecent] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  async function load() {
    const [b, s, t] = await Promise.all([
      fetch("/api/balances").then((r) => r.json()),
      fetch("/api/reports/summary").then((r) => r.json()),
      fetch("/api/transactions").then((r) => r.json()),
    ]);
    setBalances(b);
    setSummary(s);
    setRecent((t.transactions || []).slice(0, 8));
    setLoading(false);
    setLastUpdated(new Date());
  }
  useEffect(() => {
    load();
    const interval = setInterval(load, 15000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return <div className="p-8 text-center">Memuat...</div>;

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto p-4 space-y-6">
        <div className="flex justify-between items-center flex-wrap gap-2">
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <div className="flex gap-2">
            <a href="/transactions/new?type=TRANSFER" className="bg-purple-600 text-white px-3 py-1.5 rounded text-sm hover:bg-purple-700">⇄ Transfer</a>
            <a href="/transactions/new?type=EXPENSE" className="bg-red-600 text-white px-3 py-1.5 rounded text-sm hover:bg-red-700">- Pengeluaran</a>
            <a href="/transactions/new?type=INCOME" className="bg-green-600 text-white px-3 py-1.5 rounded text-sm hover:bg-green-700">+ Pemasukan</a>
            <span className="text-xs text-gray-500 self-center">Diperbarui {lastUpdated ? lastUpdated.toLocaleTimeString("id-ID") : "-"} · auto-refresh 15s</span>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card title="Total Aset Kas" value={formatRupiah(BigInt(balances?.total || "0"))} />
          <Card title="Pemasukan Bulan Ini" value={formatRupiah(BigInt(summary?.income || "0"))} />
          <Card title="Pengeluaran Bulan Ini" value={formatRupiah(BigInt(summary?.expense || "0"))} />
          <Card title="Selisih" value={formatRupiah(BigInt(summary?.net || "0"))} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-xl shadow p-4">
            <h2 className="font-semibold mb-3">Rekening</h2>
            <ul className="divide-y">
              {(balances?.accounts || []).map((a: any) => (
                <li key={a.id} className="py-2 flex justify-between">
                  <span>{a.name} <span className="text-xs text-gray-500">({a.type})</span></span>
                  <span className="font-medium">{formatRupiah(BigInt(a.balance))}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-white rounded-xl shadow p-4">
            <h2 className="font-semibold mb-3">Transaksi Terbaru</h2>
            <ul className="divide-y">
              {recent.map((t: any) => (
                <li key={t.id} className="py-2 flex justify-between text-sm">
                  <span>{t.description}</span>
                  <span className={t.type === "EXPENSE" ? "text-red-600" : "text-green-600"}>{formatRupiah(BigInt(t.amount))}</span>
                </li>
              ))}
              {recent.length === 0 && <li className="py-2 text-gray-500">Belum ada transaksi</li>}
            </ul>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function Card({ title, value }: { title: string; value: string }) {
  return (
    <div className="bg-white rounded-xl shadow p-4">
      <div className="text-sm text-gray-500">{title}</div>
      <div className="text-xl font-bold mt-1">{value}</div>
    </div>
  );
}
