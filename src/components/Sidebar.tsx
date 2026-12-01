"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, ArrowLeftRight, Wallet, PieChart, PiggyBank, FileText, Settings, LogOut,
  ChevronLeft, ChevronRight, Menu, X,
} from "lucide-react";

const links = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, color: "text-blue-600", bg: "bg-blue-50" },
  { href: "/transactions", label: "Transaksi", icon: ArrowLeftRight, color: "text-emerald-600", bg: "bg-emerald-50" },
  { href: "/accounts", label: "Rekening", icon: Wallet, color: "text-amber-600", bg: "bg-amber-50" },
  { href: "/budgets", label: "Anggaran", icon: PieChart, color: "text-purple-600", bg: "bg-purple-50" },
  { href: "/savings", label: "Tabungan", icon: PiggyBank, color: "text-pink-600", bg: "bg-pink-50" },
  { href: "/reports", label: "Laporan", icon: FileText, color: "text-cyan-600", bg: "bg-cyan-50" },
  { href: "/settings", label: "Pengaturan", icon: Settings, color: "text-gray-600", bg: "bg-gray-100" },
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
              className={`flex items-center gap-3 px-4 py-2.5 mx-2 rounded-lg text-sm transition-colors ${active ? `${l.bg} ${l.color} font-medium` : "text-gray-600 hover:bg-gray-50"}`}
              title={!expanded ? l.label : undefined}
            >
              <Icon size={20} className={`shrink-0 ${l.color}`} />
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

  const bottomLinks = links.slice(0, 5);
  return (
    <>
      {/* Mobile bottom navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t flex justify-around items-center h-16 shadow-lg">
        {bottomLinks.map((l) => {
          const Icon = l.icon;
          const active = pathname?.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`flex flex-col items-center justify-center flex-1 h-full ${active ? l.color : "text-gray-400"}`}
            >
              <Icon size={22} className={active ? l.color : "text-gray-400"} />
              <span className="text-[10px] mt-0.5">{l.label}</span>
            </Link>
          );
        })}
        <button
          onClick={() => setMobileOpen(true)}
          className="flex flex-col items-center justify-center flex-1 h-full text-gray-400"
          aria-label="Menu lainnya"
        >
          <Menu size={22} />
          <span className="text-[10px] mt-0.5">Menu</span>
        </button>
      </nav>
      {/* Mobile overlay full menu */}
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
