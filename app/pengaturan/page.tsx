"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  FolderCog,
  Info,
  LogOut,
  SlidersHorizontal,
  User,
  Wallet,
  X,
} from "lucide-react";
import BottomNav from "../components/BottomNav";
import { createClient } from "@/lib/supabase/client";

export default function PengaturanPage() {
  const supabase = createClient();

  const [showNotification, setShowNotification] = useState(false);
  const [showPreference, setShowPreference] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const [budgetNotification, setBudgetNotification] = useState(true);
  const [userEmail, setUserEmail] = useState("");

  useEffect(() => {
    const savedNotification =
      localStorage.getItem("budget_notification");

    if (savedNotification !== null) {
      setBudgetNotification(savedNotification === "true");
    }

    loadProfile();
  }, []);

  async function loadProfile() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user?.email) {
      setUserEmail(user.email);
    }
  }

  function toggleBudgetNotification() {
    const nextValue = !budgetNotification;

    setBudgetNotification(nextValue);

    localStorage.setItem(
      "budget_notification",
      String(nextValue)
    );
  }

  async function handleLogout() {
    const confirmed = window.confirm(
      "Apakah kamu yakin ingin keluar dari akun?"
    );

    if (!confirmed) return;

    const { error } = await supabase.auth.signOut();

    if (error) {
      alert("Gagal keluar: " + error.message);
      return;
    }

    window.location.href = "/login";
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto min-h-screen max-w-5xl px-4 pb-28 pt-6 sm:px-6 lg:px-8">

        {/* HEADER */}
        <header className="mb-7 flex items-center gap-4">
          <Link
            href="/"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50"
          >
            <ArrowLeft size={20} />
          </Link>

          <div>
            <p className="text-sm text-slate-500">
              Kelola aplikasi
            </p>

            <h1 className="text-2xl font-bold">
              Pengaturan
            </h1>
          </div>
        </header>

        {/* PROFIL */}
        <section className="mb-6 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <button
            type="button"
            onClick={() => setShowProfile(true)}
            className="flex w-full items-center gap-4 text-left"
          >
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <User size={26} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs text-slate-400">
                Akun
              </p>

              <h2 className="mt-1 font-bold">
                Profil Saya
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Kelola informasi akun kamu
              </p>
            </div>

            <ChevronRight
              size={19}
              className="text-slate-300"
            />
          </button>
        </section>

        {/* KEUANGAN */}
        <section className="mb-6">
          <div className="mb-3 px-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Keuangan
            </p>
          </div>

          <div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200">

            {/* KELOLA KATEGORI */}
            <Link
              href="/pengaturan/kategori"
              className="flex items-center gap-4 p-5 transition hover:bg-slate-50"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                <FolderCog size={21} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  Kelola Kategori
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  Tambah, ubah, atau hapus kategori transaksi
                </p>
              </div>

              <ChevronRight
                size={19}
                className="shrink-0 text-slate-300"
              />
            </Link>

            <div className="ml-20 border-t border-slate-100" />

            {/* BUDGET */}
            <Link
              href="/budget"
              className="flex items-center gap-4 p-5 transition hover:bg-slate-50"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <Wallet size={21} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  Budget
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  Atur batas pengeluaran bulanan
                </p>
              </div>

              <ChevronRight
                size={19}
                className="shrink-0 text-slate-300"
              />
            </Link>

          </div>
        </section>

        {/* APLIKASI */}
        <section className="mb-6">
          <div className="mb-3 px-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Aplikasi
            </p>
          </div>

          <div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200">

            {/* NOTIFIKASI */}
            <button
              type="button"
              onClick={() => setShowNotification(true)}
              className="flex w-full items-center gap-4 p-5 text-left transition hover:bg-slate-50"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-yellow-50 text-yellow-600">
                <Bell size={21} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  Notifikasi
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  Atur pengingat dan peringatan keuangan
                </p>
              </div>

              <ChevronRight
                size={19}
                className="shrink-0 text-slate-300"
              />
            </button>

            <div className="ml-20 border-t border-slate-100" />

            {/* PREFERENSI */}
            <button
              type="button"
              onClick={() => setShowPreference(true)}
              className="flex w-full items-center gap-4 p-5 text-left transition hover:bg-slate-50"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-purple-50 text-purple-600">
                <SlidersHorizontal size={21} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  Preferensi
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  Atur preferensi tampilan aplikasi
                </p>
              </div>

              <ChevronRight
                size={19}
                className="shrink-0 text-slate-300"
              />
            </button>

            <div className="ml-20 border-t border-slate-100" />

            {/* TENTANG */}
            <button
              type="button"
              onClick={() => setShowAbout(true)}
              className="flex w-full items-center gap-4 p-5 text-left transition hover:bg-slate-50"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
                <Info size={21} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  Tentang Aplikasi
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  Informasi mengenai aplikasi keuangan
                </p>
              </div>

              <ChevronRight
                size={19}
                className="shrink-0 text-slate-300"
              />
            </button>

          </div>
        </section>

        {/* AKUN */}
        <section>
          <div className="mb-3 px-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Akun
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-4 rounded-3xl bg-white p-5 text-left shadow-sm ring-1 ring-slate-200 transition hover:bg-red-50"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-500">
              <LogOut size={21} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="font-semibold text-red-600">
                Keluar
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Keluar dari akun aplikasi
              </p>
            </div>

            <ChevronRight
              size={19}
              className="shrink-0 text-slate-300"
            />
          </button>
        </section>

      </div>

      {/* BOTTOM NAV */}
      <BottomNav active="pengaturan" />

      {/* =====================================================
          MODAL PROFIL
      ===================================================== */}
      {showProfile && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">

            <div className="mb-6 flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-400">
                  Akun
                </p>

                <h2 className="mt-1 text-xl font-bold">
                  Profil Saya
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setShowProfile(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500"
              >
                <X size={20} />
              </button>
            </div>

            <div className="rounded-2xl bg-emerald-50 p-5">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-emerald-600">
                <User size={26} />
              </div>

              <p className="mt-4 text-xs text-slate-500">
                Email akun
              </p>

              <p className="mt-1 break-all font-semibold text-slate-800">
                {userEmail || "Tidak tersedia"}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowProfile(false)}
              className="mt-5 w-full rounded-2xl bg-emerald-500 py-3 font-semibold text-white"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* =====================================================
          MODAL NOTIFIKASI
      ===================================================== */}
      {showNotification && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">

            <div className="mb-6 flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-400">
                  Pengaturan aplikasi
                </p>

                <h2 className="mt-1 text-xl font-bold">
                  Notifikasi
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setShowNotification(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500"
              >
                <X size={20} />
              </button>
            </div>

            <div className="rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-yellow-50 text-yellow-600">
                  <Bell size={20} />
                </div>

                <div className="flex-1">
                  <p className="font-semibold">
                    Peringatan Budget
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Aktifkan pengaturan peringatan budget.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={toggleBudgetNotification}
                  className={`relative h-7 w-12 rounded-full transition ${
                    budgetNotification
                      ? "bg-emerald-500"
                      : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition ${
                      budgetNotification
                        ? "left-6"
                        : "left-1"
                    }`}
                  />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowNotification(false)}
              className="mt-5 w-full rounded-2xl bg-emerald-500 py-3 font-semibold text-white"
            >
              Selesai
            </button>
          </div>
        </div>
      )}

      {/* =====================================================
          MODAL PREFERENSI
      ===================================================== */}
      {showPreference && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">

            <div className="mb-6 flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-400">
                  Tampilan
                </p>

                <h2 className="mt-1 text-xl font-bold">
                  Preferensi
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setShowPreference(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500"
              >
                <X size={20} />
              </button>
            </div>

            <div className="rounded-2xl bg-slate-50 p-5">
              <p className="font-semibold">
                Mata uang
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Mata uang aplikasi saat ini
              </p>

              <div className="mt-4 rounded-xl bg-white px-4 py-3 font-semibold ring-1 ring-slate-200">
                Rupiah (IDR)
              </div>
            </div>

            <div className="mt-4 rounded-2xl bg-slate-50 p-5">
              <p className="font-semibold">
                Tampilan
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Tampilan aplikasi menggunakan mode terang.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowPreference(false)}
              className="mt-5 w-full rounded-2xl bg-emerald-500 py-3 font-semibold text-white"
            >
              Selesai
            </button>
          </div>
        </div>
      )}

      {/* =====================================================
          MODAL TENTANG
      ===================================================== */}
      {showAbout && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">

            <div className="mb-6 flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-400">
                  Informasi
                </p>

                <h2 className="mt-1 text-xl font-bold">
                  Tentang Aplikasi
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setShowAbout(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500"
              >
                <X size={20} />
              </button>
            </div>

            <div className="rounded-2xl bg-emerald-50 p-5 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-emerald-600">
                <Wallet size={30} />
              </div>

              <h3 className="mt-4 text-lg font-bold">
                Keuangan Saya
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Aplikasi pencatatan keuangan untuk membantu
                mengelola pemasukan, pengeluaran, kategori,
                budget, dan statistik keuangan.
              </p>

              <p className="mt-4 text-xs text-slate-400">
                Versi 1.0.0
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowAbout(false)}
              className="mt-5 w-full rounded-2xl bg-emerald-500 py-3 font-semibold text-white"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </main>
  );
}