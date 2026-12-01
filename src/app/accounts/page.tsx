"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { formatRupiah } from "@/lib/money";

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<any[]>([]);
  const [form, setForm] = useState({ name: "", type: "BANK", openingBalance: "0" });
  const [loading, setLoading] = useState(true);

  async function load() {
    const res = await fetch("/api/accounts");
    const json = await res.json();
    setAccounts(json.accounts || []);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/accounts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setForm({ name: "", type: "BANK", openingBalance: "0" });
    load();
  }

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto p-4">
        <h1 className="text-2xl font-bold mb-4">Rekening & Dompet</h1>
        <form onSubmit={submit} className="bg-white rounded-xl shadow p-4 mb-4 flex flex-wrap gap-2">
          <input className="border rounded px-3 py-2 flex-1" placeholder="Nama rekening" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <select className="border rounded px-3 py-2" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            <option value="BANK">Bank</option>
            <option value="CASH">Tunai</option>
            <option value="E_WALLET">E-Wallet</option>
            <option value="SAVINGS">Tabungan</option>
            <option value="INVESTMENT">Investasi</option>
            <option value="CREDIT">Kredit</option>
          </select>
          <input className="border rounded px-3 py-2 w-32" placeholder="Saldo awal" value={form.openingBalance} onChange={(e) => setForm({ ...form, openingBalance: e.target.value })} />
          <button className="bg-blue-600 text-white px-4 py-2 rounded">Tambah</button>
        </form>
        {loading ? <div>Memuat...</div> : (
          <div className="bg-white rounded-xl shadow overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr><th className="p-3 text-left">Nama</th><th className="p-3 text-left">Jenis</th><th className="p-3 text-right">Saldo Awal</th></tr>
              </thead>
              <tbody>
                {accounts.map((a) => (
                  <tr key={a.id} className="border-t">
                    <td className="p-3">{a.name}</td>
                    <td className="p-3">{a.type}</td>
                    <td className="p-3 text-right">{formatRupiah(BigInt(a.openingBalance))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
