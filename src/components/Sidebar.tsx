"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, ArrowLeftRight, Wallet, PieChart, PiggyBank, FileText, Settings, LogOut,
  ChevronLeft, ChevronRight, Menu, X,
} from "lucide-react";

const links = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transactions", label: "Transaksi", icon: ArrowLeftRight },
  { href: "/accounts", label: "Rekening", icon: Wallet },
  { href: "/budgets", label: "Anggaran", icon: PieChart },
  { href: "/savings", label: "Tabungan", icon: PiggyBank },
  { href: "/reports", label: "Laporan", icon: FileText },
  { href: "/settings", label: "Pengaturan", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [pinned, setPinned] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("sidebar_pinned");
    if (saved === "true") setPinned(true);
  }, []);

  useEffect(() => {
    localStorage.setItem("sidebar_pinned", String(pinned));
  }, [pinned]);

  const expanded = pinned || hovered;

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  const sidebarContent = (
    <div
      className={`flex flex-col h-full bg-white border-r transition-all duration-200 ${expanded ? "w-60" : "w-16"}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="flex items-center justify-between h-14 px-4 border-b">
        {expanded ? <span className="font-bold text-blue-600 truncate">Family Finance</span> : <span className="font-bold text-blue-600">FF</span>}
        <button
          onClick={() => setPinned((p) => !p)}
          className="text-gray-400 hover:text-blue-600"
          title={pinned ? "Lepas pin (auto-collapse)" : "Pin sidebar (tetap terbuka)"}
        >
          {pinned ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto py-2">
        {links.map((l) => {
          const Icon = l.icon;
          const active = pathname?.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-4 py-2.5 mx-2 rounded-lg text-sm transition-colors ${active ? "bg-blue-100 text-blue-700" : "text-gray-600 hover:bg-gray-100"}`}
              title={!expanded ? l.label : undefined}
            >
              <Icon size={20} className="shrink-0" />
              {expanded && <span className="truncate">{l.label}</span>}
            </Link>
          );
        })}
      </nav>
      <div className="border-t p-2">
        <button
          onClick={logout}
          className="flex items-center gap-3 w-full px-4 py-2.5 rounded-lg text-sm text-gray-600 hover:bg-red-50 hover:text-red-600 transition-colors"
          title={!expanded ? "Keluar" : undefined}
        >
          <LogOut size={20} className="shrink-0" />
          {expanded && <span>Keluar</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile hamburger */}
      <button
        onClick={() => setMobileOpen(true)}
        className="md:hidden fixed top-3 left-3 z-40 bg-white border rounded-lg p-2 shadow"
        aria-label="Buka menu"
      >
        <Menu size={20} />
      </button>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10">{sidebarContent}</div>
          <button onClick={() => setMobileOpen(false)} className="absolute top-3 right-3 z-20 bg-white rounded-full p-2 shadow">
            <X size={18} />
          </button>
        </div>
      )}
      {/* Desktop sidebar */}
      <div className="hidden md:flex">{sidebarContent}</div>
    </>
  );
}
