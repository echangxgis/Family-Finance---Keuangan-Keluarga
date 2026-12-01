"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { formatRupiah } from "@/lib/money";

export default function SavingsPage() {
  const [goals, setGoals] = useState<any[]>([]);
  const [form, setForm] = useState({ name: "", targetAmount: "", targetDate: "" });
  const [contrib, setContrib] = useState({ goalId: "", amount: "" });

  async function load() {
    const res = await fetch("/api/savings");
    const json = await res.json();
    setGoals(json.goals || []);
  }
  useEffect(() => { load(); }, []);

  async function createGoal(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/savings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setForm({ name: "", targetAmount: "", targetDate: "" });
    load();
  }

  async function contribute(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/savings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "contribute", goalId: contrib.goalId, amount: contrib.amount }) });
    setContrib({ goalId: "", amount: "" });
    load();
  }

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto p-4 space-y-6">
        <h1 className="text-2xl font-bold">Target Tabungan</h1>
        <form onSubmit={createGoal} className="bg-white rounded-xl shadow p-4 flex flex-wrap gap-2">
          <input className="border rounded px-3 py-2 flex-1" placeholder="Nama target" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input className="border rounded px-3 py-2" placeholder="Target nominal" value={form.targetAmount} onChange={(e) => setForm({ ...form, targetAmount: e.target.value })} required />
          <input type="date" className="border rounded px-3 py-2" value={form.targetDate} onChange={(e) => setForm({ ...form, targetDate: e.target.value })} />
          <button className="bg-blue-600 text-white px-4 py-2 rounded">Buat</button>
        </form>
        <div className="space-y-3">
          {goals.map((g) => {
            const pct = g.targetAmount > 0 ? Math.round((Number(g.currentAmount) / Number(g.targetAmount)) * 100) : 0;
            return (
              <div key={g.id} className="bg-white rounded-xl shadow p-4">
                <div className="flex justify-between mb-2">
                  <span className="font-medium">{g.name}</span>
                  <span>{formatRupiah(BigInt(g.currentAmount))} / {formatRupiah(BigInt(g.targetAmount))}</span>
                </div>
                <div className="w-full bg-gray-200 rounded h-2 mb-2">
                  <div className="bg-green-500 h-2 rounded" style={{ width: `${Math.min(pct, 100)}%` }} />
                </div>
                <div className="text-sm text-gray-500">{pct}%</div>
              </div>
            );
          })}
        </div>
        <form onSubmit={contribute} className="bg-white rounded-xl shadow p-4 flex flex-wrap gap-2">
          <select className="border rounded px-3 py-2" value={contrib.goalId} onChange={(e) => setContrib({ ...contrib, goalId: e.target.value })} required>
            <option value="">Pilih target</option>
            {goals.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
          <input className="border rounded px-3 py-2" placeholder="Nominal" value={contrib.amount} onChange={(e) => setContrib({ ...contrib, amount: e.target.value })} required />
          <button className="bg-green-600 text-white px-4 py-2 rounded">Setor</button>
        </form>
      </div>
    </AppShell>
  );
}
