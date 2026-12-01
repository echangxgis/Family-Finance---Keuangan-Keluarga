"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [familyName, setFamilyName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, familyName, inviteCode: inviteCode || undefined }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(typeof json.error === "string" ? json.error : JSON.stringify(json.error));
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm bg-white rounded-xl shadow p-6 space-y-4">
        <h1 className="text-2xl font-bold text-center">Daftar Keluarga Baru</h1>
        {error && <div className="text-red-600 text-sm">{error}</div>}
        <input className="w-full border rounded px-3 py-2" placeholder="Nama" value={name} onChange={(e) => setName(e.target.value)} required />
        <input className="w-full border rounded px-3 py-2" placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className="w-full border rounded px-3 py-2" placeholder="Password (min 8)" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <input className="w-full border rounded px-3 py-2" placeholder="Nama keluarga (opsional)" value={familyName} onChange={(e) => setFamilyName(e.target.value)} />
        <input className="w-full border rounded px-3 py-2" placeholder="Kode undangan (jika bergabung ke keluarga)" value={inviteCode} onChange={(e) => setInviteCode(e.target.value)} />
        <button disabled={loading} className="w-full bg-blue-600 text-white rounded py-2 font-medium disabled:opacity-50">
          {loading ? "Memproses..." : "Daftar"}
        </button>
        <p className="text-center text-sm">
          Sudah punya akun? <a href="/login" className="text-blue-600">Masuk</a>
        </p>
      </form>
    </div>
  );
}
