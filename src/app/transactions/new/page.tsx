"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";

export default function NewTransactionPage() {
  const [accounts, setAccounts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [form, setForm] = useState<any>({ type: "EXPENSE", description: "", amount: "", transactionDate: new Date().toISOString().slice(0, 10), sourceAccountId: "", destinationAccountId: "", categoryId: "" });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get("type");
    if (t) setForm((f: any) => ({ ...f, type: t }));
    (async () => {
      const [a, c] = await Promise.all([fetch("/api/accounts").then((r) => r.json()), fetch("/api/categories").then((r) => r.json())]);
      setAccounts(a.accounts || []);
      setCategories(c.categories || []);
    })();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setLoading(false);
    if (res.ok) window.location.href = "/transactions";
    else alert("Gagal menyimpan");
  }

  const expenseCats = categories.filter((c) => c.type === "EXPENSE" || c.type === "BOTH");
  const incomeCats = categories.filter((c) => c.type === "INCOME" || c.type === "BOTH");

  return (
    <AppShell>
      <div className="max-w-xl mx-auto p-4">
        <h1 className="text-2xl font-bold mb-4">Tambah Transaksi</h1>
        <form onSubmit={submit} className="bg-white rounded-xl shadow p-6 space-y-4">
          <select className="w-full border rounded px-3 py-2" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            <option value="EXPENSE">Pengeluaran</option>
            <option value="INCOME">Pemasukan</option>
            <option value="TRANSFER">Transfer</option>
          </select>
          <input className="w-full border rounded px-3 py-2" placeholder="Keterangan" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
          <input className="w-full border rounded px-3 py-2" placeholder="Nominal (Rp)" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
          <input type="date" className="w-full border rounded px-3 py-2" value={form.transactionDate} onChange={(e) => setForm({ ...form, transactionDate: e.target.value })} />
          {form.type === "EXPENSE" && (
            <select className="w-full border rounded px-3 py-2" value={form.sourceAccountId} onChange={(e) => setForm({ ...form, sourceAccountId: e.target.value })}>
              <option value="">Pilih rekening sumber</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          )}
          {form.type === "INCOME" && (
            <select className="w-full border rounded px-3 py-2" value={form.destinationAccountId} onChange={(e) => setForm({ ...form, destinationAccountId: e.target.value })}>
              <option value="">Pilih rekening tujuan</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          )}
          {form.type === "TRANSFER" && (
            <>
              <select className="w-full border rounded px-3 py-2" value={form.sourceAccountId} onChange={(e) => setForm({ ...form, sourceAccountId: e.target.value })}>
                <option value="">Dari rekening</option>
                {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
              <select className="w-full border rounded px-3 py-2" value={form.destinationAccountId} onChange={(e) => setForm({ ...form, destinationAccountId: e.target.value })}>
                <option value="">Ke rekening</option>
                {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </>
          )}
          <select className="w-full border rounded px-3 py-2" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
            <option value="">Kategori (opsional)</option>
            {(form.type === "INCOME" ? incomeCats : expenseCats).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button disabled={loading} className="w-full bg-blue-600 text-white rounded py-2 font-medium disabled:opacity-50">
            {loading ? "Menyimpan..." : "Simpan"}
          </button>
        </form>
      </div>
    </AppShell>
  );
}
