"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/transactions", label: "Transaksi" },
  { href: "/accounts", label: "Rekening" },
  { href: "/budgets", label: "Anggaran" },
  { href: "/savings", label: "Tabungan" },
  { href: "/reports", label: "Laporan" },
  { href: "/settings", label: "Pengaturan" },
];

export default function Nav() {
  const pathname = usePathname();
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }
  return (
    <nav className="bg-white border-b sticky top-0 z-10">
      <div className="max-w-6xl mx-auto px-4 flex items-center justify-between h-14">
        <Link href="/dashboard" className="font-bold text-blue-600">Family Finance</Link>
        <div className="flex gap-1 overflow-x-auto">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`px-3 py-1.5 rounded text-sm whitespace-nowrap ${pathname?.startsWith(l.href) ? "bg-blue-100 text-blue-700" : "text-gray-600 hover:bg-gray-100"}`}
            >
              {l.label}
            </Link>
          ))}
        </div>
        <button onClick={logout} className="text-sm text-gray-500 hover:text-red-600">Keluar</button>
      </div>
    </nav>
  );
}
