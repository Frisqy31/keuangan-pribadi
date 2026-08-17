"use client";

import Link from "next/link";
import {
  Home,
  Wallet,
  Target,
  BarChart3,
  Settings,
} from "lucide-react";

const menus = [
  {
    href: "/",
    label: "Beranda",
    icon: Home,
  },
  {
    href: "/transaksi",
    label: "Transaksi",
    icon: Wallet,
  },
  {
    href: "/budget",
    label: "Budget",
    icon: Target,
  },
  {
    href: "/statistik",
    label: "Statistik",
    icon: BarChart3,
  },
  {
    href: "/pengaturan",
    label: "Pengaturan",
    icon: Settings,
  },
];

export default function BottomNav({
  active,
}: {
  active: "beranda" | "transaksi" | "budget" | "statistik" | "pengaturan";
}) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-2xl items-center justify-around px-2 py-3">
        {menus.map((menu) => {
          const Icon = menu.icon;

          const menuKey =
            menu.label === "Beranda"
              ? "beranda"
              : menu.label === "Transaksi"
              ? "transaksi"
              : menu.label === "Budget"
              ? "budget"
              : menu.label === "Statistik"
              ? "statistik"
              : "pengaturan";

          const isActive = active === menuKey;

          return (
            <Link
              key={menu.href}
              href={menu.href}
              className={`flex min-w-14 flex-col items-center gap-1 text-xs font-medium transition ${
                isActive
                  ? "text-emerald-600"
                  : "text-slate-400 hover:text-slate-600"
              }`}
            >
              <Icon size={20} />
              <span>{menu.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}