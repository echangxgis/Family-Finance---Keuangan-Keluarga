"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";

export default function SettingsPage() {
  const [waAccounts, setWaAccounts] = useState<any[]>([]);
  const [tgAccounts, setTgAccounts] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [tgId, setTgId] = useState("");
  const [tgName, setTgName] = useState("");
  const [inviteCode, setInviteCode] = useState("");

  async function load() {
    const [w, t, m, inv] = await Promise.all([
      fetch("/api/whatsapp-accounts").then((r) => r.json()),
      fetch("/api/telegram-accounts").then((r) => r.json()),
      fetch("/api/family/members").then((r) => r.json()),
      fetch("/api/family/invite").then((r) => r.json()),
    ]);
    setWaAccounts(w.accounts || []);
    setTgAccounts(t.accounts || []);
    setMembers(m.members || []);
    setInviteCode(inv.inviteCode || "");
  }
  useEffect(() => { load(); }, []);

  async function addPhone(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/whatsapp-accounts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phoneE164: phone, displayName: name }) });
    setPhone(""); setName("");
    load();
  }

  async function addTelegram(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/telegram-accounts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ telegramUserId: tgId, displayName: tgName }) });
    setTgId(""); setTgName("");
    load();
  }

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto p-4 space-y-6">
        <h1 className="text-2xl font-bold">Pengaturan</h1>
        <div className="bg-white rounded-xl shadow p-4">
          <h2 className="font-semibold mb-3">Nomor WhatsApp Terdaftar</h2>
          <form onSubmit={addPhone} className="flex gap-2 mb-4 flex-wrap">
            <input className="border rounded px-3 py-2 flex-1" placeholder="+628..." value={phone} onChange={(e) => setPhone(e.target.value)} required />
            <input className="border rounded px-3 py-2" placeholder="Nama" value={name} onChange={(e) => setName(e.target.value)} />
            <button className="bg-blue-600 text-white px-4 py-2 rounded">Tambah</button>
          </form>
          <ul className="divide-y">
            {waAccounts.map((a) => (
              <li key={a.id} className="py-2 flex justify-between">
                <span>{a.displayName || a.phoneE164}</span>
                <span className="text-sm text-gray-500">{a.phoneE164} {a.verified ? "✓" : ""}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-white rounded-xl shadow p-4">
          <h2 className="font-semibold mb-3">Akun Telegram Terdaftar</h2>
          <p className="text-sm text-gray-500 mb-3">Kirim /start ke bot Telegram untuk mendapatkan ID Anda, lalu daftarkan di sini.</p>
          <form onSubmit={addTelegram} className="flex gap-2 mb-4 flex-wrap">
            <input className="border rounded px-3 py-2 flex-1" placeholder="Telegram User ID" value={tgId} onChange={(e) => setTgId(e.target.value)} required />
            <input className="border rounded px-3 py-2" placeholder="Nama" value={tgName} onChange={(e) => setTgName(e.target.value)} />
            <button className="bg-blue-600 text-white px-4 py-2 rounded">Tambah</button>
          </form>
          <ul className="divide-y">
            {tgAccounts.map((a) => (
              <li key={a.id} className="py-2 flex justify-between">
                <span>{a.displayName || a.telegramUserId}</span>
                <span className="text-sm text-gray-500">{a.telegramUserId} {a.verified ? "✓" : ""}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-white rounded-xl shadow p-4">
          <h2 className="font-semibold mb-3">Kode Undangan Keluarga</h2>
          <p className="text-sm text-gray-500 mb-3">Bagikan kode ini ke istri/suami agar bisa bergabung ke keluarga yang sama saat mendaftar.</p>
          <div className="flex gap-2">
            <input readOnly className="border rounded px-3 py-2 flex-1 font-mono bg-gray-50" value={inviteCode} />
            <button onClick={() => { navigator.clipboard.writeText(inviteCode); alert("Kode disalin"); }} className="bg-blue-600 text-white px-4 py-2 rounded">Salin</button>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow p-4">
          <h2 className="font-semibold mb-3">Anggota Keluarga</h2>
          <ul className="divide-y">
            {members.map((m) => (
              <li key={m.id} className="py-2 flex justify-between">
                <span>{m.user?.name}</span>
                <span className="text-sm text-gray-500">{m.user?.email} — {m.role}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </AppShell>
  );
}
