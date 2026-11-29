"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(json.error || "Gagal login");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm bg-white rounded-xl shadow p-6 space-y-4">
        <h1 className="text-2xl font-bold text-center">Family Finance</h1>
        <p className="text-center text-sm text-gray-500">Masuk ke akun keluarga</p>
        {error && <div className="text-red-600 text-sm">{error}</div>}
        <input className="w-full border rounded px-3 py-2" placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className="w-full border rounded px-3 py-2" placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <button disabled={loading} className="w-full bg-blue-600 text-white rounded py-2 font-medium disabled:opacity-50">
          {loading ? "Memproses..." : "Masuk"}
        </button>
        <p className="text-center text-sm">
          Belum punya akun? <a href="/register" className="text-blue-600">Daftar</a>
        </p>
        <p className="text-center text-xs text-gray-400">
          <a href="/privacy" className="hover:underline">Kebijakan Privasi</a> · <a href="/terms" className="hover:underline">Syarat & Ketentuan</a>
        </p>
      </form>
    </div>
  );
}
