"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { formatRupiah } from "@/lib/money";

export default function BudgetsPage() {
  const [budgets, setBudgets] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [form, setForm] = useState({ categoryId: "", amount: "", periodYear: new Date().getFullYear(), periodMonth: new Date().getMonth() + 1 });
  const [loading, setLoading] = useState(true);

  async function load() {
    const [b, c] = await Promise.all([
      fetch(`/api/budgets?year=${form.periodYear}&month=${form.periodMonth}`).then((r) => r.json()),
      fetch("/api/categories").then((r) => r.json()),
    ]);
    setBudgets(b.budgets || []);
    setCategories((c.categories || []).filter((x: any) => x.type === "EXPENSE" || x.type === "BOTH"));
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/budgets", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    load();
  }

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto p-4">
        <h1 className="text-2xl font-bold mb-4">Anggaran</h1>
        <form onSubmit={submit} className="bg-white rounded-xl shadow p-4 mb-4 flex flex-wrap gap-2">
          <select className="border rounded px-3 py-2" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} required>
            <option value="">Kategori</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input className="border rounded px-3 py-2" placeholder="Nominal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
          <button className="bg-blue-600 text-white px-4 py-2 rounded">Simpan</button>
        </form>
        {loading ? <div>Memuat...</div> : (
          <div className="bg-white rounded-xl shadow overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50"><tr><th className="p-3 text-left">Kategori</th><th className="p-3 text-right">Anggaran</th></tr></thead>
              <tbody>
                {budgets.map((b) => (
                  <tr key={b.id} className="border-t">
                    <td className="p-3">{b.category?.name}</td>
                    <td className="p-3 text-right">{formatRupiah(BigInt(b.amount))}</td>
                  </tr>
                ))}
                {budgets.length === 0 && <tr><td colSpan={2} className="p-4 text-center text-gray-400">Belum ada anggaran</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
