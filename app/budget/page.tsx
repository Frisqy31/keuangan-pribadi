"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  CircleAlert,
  Car,
  Gamepad2,
  Heart,
  Home,
  Plus,
  ShoppingBag,
  Utensils,
  Wallet,
  BookOpen,
  Receipt,
} from "lucide-react";

import BottomNav from "../components/BottomNav";
import AddBudgetModal from "../components/AddBudgetModal";
import ManageBudgetModal from "../components/ManageBudgetModal";
import { createClient } from "@/lib/supabase/client";

/* =========================================================
   TYPE
========================================================= */

type Category = {
  id: string;
  name: string;
  icon: string | null;
};

type Budget = {
  id: string;
  category_id: string;
  amount: number;
  month: string;
  name: string;
  icon: string | null;
  used: number;
};

/* =========================================================
   HELPER
========================================================= */

function formatRupiah(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function getPercentage(used: number, limit: number) {
  if (limit <= 0) return 0;

  return Math.min(Math.round((used / limit) * 100), 100);
}

function getStatus(percent: number) {
  if (percent >= 100) {
    return {
      text: "Melewati batas",
      icon: CircleAlert,
      className: "bg-red-50 text-red-600",
    };
  }

  if (percent >= 90) {
    return {
      text: "Hampir habis",
      icon: AlertTriangle,
      className: "bg-yellow-50 text-yellow-600",
    };
  }

  return {
    text: "Aman",
    icon: CheckCircle2,
    className: "bg-emerald-50 text-emerald-600",
  };
}

/* =========================================================
   ICON KATEGORI
========================================================= */

function getCategoryIcon(icon?: string | null) {
  switch (icon) {
    case "shopping-bag":
      return ShoppingBag;

    case "gamepad":
    case "gamepad-2":
      return Gamepad2;

    case "heart":
      return Heart;

    case "wallet":
      return Wallet;

    case "utensils":
      return Utensils;

    case "car":
      return Car;

    case "book":
      return BookOpen;

    case "receipt":
      return Receipt;

    default:
      return Wallet;
  }
}

/* =========================================================
   PAGE
========================================================= */

export default function BudgetPage() {
  const supabase = createClient();

  /* =======================================================
     STATE
  ======================================================= */

  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [refresh, setRefresh] = useState(0);

  // Bulan yang sedang dipilih
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();

    return new Date(
      now.getFullYear(),
      now.getMonth(),
      1
    );
  });

  // Modal tambah
  const [showAddModal, setShowAddModal] = useState(false);

  // Modal kelola
  const [selectedBudget, setSelectedBudget] =
    useState<Budget | null>(null);

  const [showManageModal, setShowManageModal] =
    useState(false);

  /* =======================================================
     LOAD DATA
  ======================================================= */

  useEffect(() => {
    loadBudgets();
  }, [refresh, selectedMonth]);

  async function loadBudgets() {
    try {
      setLoading(true);
      setError("");

      /* -----------------------------------------------
         Ambil user yang sedang login
      ------------------------------------------------ */

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!user) {
        setBudgets([]);
        setLoading(false);
        return;
      }

      /* -----------------------------------------------
         Bulan yang sedang dipilih
      ------------------------------------------------ */

      const firstDay = new Date(
        selectedMonth.getFullYear(),
        selectedMonth.getMonth(),
        1
      );

      const nextMonth = new Date(
        selectedMonth.getFullYear(),
        selectedMonth.getMonth() + 1,
        1
      );

      const monthStart = firstDay
        .toISOString()
        .split("T")[0];

      const monthEnd = nextMonth
        .toISOString()
        .split("T")[0];

      /* -----------------------------------------------
         Ambil budget
      ------------------------------------------------ */

      const { data: budgetData, error: budgetError } =
        await supabase
          .from("budgets")
          .select(
            `
              id,
              category_id,
              amount,
              month
            `
          )
          .eq("user_id", user.id)
          .gte("month", monthStart)
          .lt("month", monthEnd)
          .order("created_at", {
            ascending: true,
          });

      if (budgetError) {
        throw budgetError;
      }

      /* -----------------------------------------------
         Ambil kategori
      ------------------------------------------------ */

      const { data: categoryData, error: categoryError } =
        await supabase
          .from("categories")
          .select("id, name, icon")
          .order("name");

      if (categoryError) {
        throw categoryError;
      }

      const categories: Category[] =
        categoryData ?? [];

      /* -----------------------------------------------
         Ambil transaksi bulan ini
      ------------------------------------------------ */

      const { data: transactionData, error: transactionError } =
        await supabase
          .from("transactions")
          .select(
            `
              category_id,
              amount,
              type,
              transaction_date
            `
          )
          .eq("user_id", user.id)
          .eq("type", "expense")
          .gte("transaction_date", monthStart)
          .lt("transaction_date", monthEnd);

      if (transactionError) {
        throw transactionError;
      }

      /* -----------------------------------------------
         Hitung transaksi per kategori
      ------------------------------------------------ */

      const usedByCategory: Record<string, number> = {};

      (transactionData ?? []).forEach((transaction) => {
        if (!transaction.category_id) return;

        const current =
          usedByCategory[transaction.category_id] ?? 0;

        usedByCategory[transaction.category_id] =
          current + Number(transaction.amount ?? 0);
      });

      /* -----------------------------------------------
         Gabungkan budget + kategori + transaksi
      ------------------------------------------------ */

      const result: Budget[] = (budgetData ?? []).map(
        (budget) => {
          const category = categories.find(
            (item) => item.id === budget.category_id
          );

          return {
            id: budget.id,
            category_id: budget.category_id,
            amount: Number(budget.amount ?? 0),
            month: budget.month,
            name: category?.name ?? "Lainnya",
            icon: category?.icon ?? "wallet",
            used:
              usedByCategory[budget.category_id] ?? 0,
          };
        }
      );

      setBudgets(result);
    } catch (err) {
      console.error("Gagal memuat budget:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Gagal memuat data budget."
      );
    } finally {
      setLoading(false);
    }
  }

  /* =======================================================
     RINGKASAN
  ======================================================= */

  const totalBudget = budgets.reduce(
    (total, budget) => total + budget.amount,
    0
  );

  const totalUsed = budgets.reduce(
    (total, budget) => total + budget.used,
    0
  );

  const totalRemaining = Math.max(
    totalBudget - totalUsed,
    0
  );

  const totalPercentage =
    totalBudget > 0
      ? Math.min(
          Math.round((totalUsed / totalBudget) * 100),
          100
        )
      : 0;

  /* =======================================================
     BULAN
  ======================================================= */

  const currentMonth = new Intl.DateTimeFormat(
    "id-ID",
    {
      month: "long",
      year: "numeric",
    }
  ).format(selectedMonth);

  function changeMonth(offset: number) {
    setSelectedMonth((current) => {
      return new Date(
        current.getFullYear(),
        current.getMonth() + offset,
        1
      );
    });
  }

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto min-h-screen max-w-3xl px-4 pb-28 pt-6 sm:px-6">

        {/* =================================================
            HEADER
        ================================================= */}

        <header className="mb-6 flex items-center gap-4">
          <Link
            href="/"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-slate-200"
          >
            <ArrowLeft size={20} />
          </Link>

          <div>
            <p className="text-sm text-slate-500">
              Atur batas pengeluaran
            </p>

            <h1 className="text-2xl font-bold">
              Budget
            </h1>
          </div>
        </header>

        {/* =================================================
            PERIODE
        ================================================= */}

        <section className="mb-4 flex items-center justify-between rounded-2xl bg-white px-3 py-3 shadow-sm ring-1 ring-slate-200">
          <button
            type="button"
            onClick={() => changeMonth(-1)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-600 transition hover:bg-slate-100"
            aria-label="Bulan sebelumnya"
          >
            <ChevronLeft size={19} />
          </button>

          <div className="min-w-0 text-center">
            <p className="text-xs text-slate-400">
              Periode budget
            </p>

            <p className="mt-1 truncate font-semibold capitalize">
              {currentMonth}
            </p>
          </div>

          <button
            type="button"
            onClick={() => changeMonth(1)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-600 transition hover:bg-slate-100"
            aria-label="Bulan berikutnya"
          >
            <ChevronRight size={19} />
          </button>
        </section>

        {/* =================================================
            TOTAL BUDGET
        ================================================= */}

        <section className="rounded-3xl bg-emerald-500 p-6 text-white shadow-lg shadow-emerald-500/20">

          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-emerald-50">
                Total Budget Bulan Ini
              </p>

              <h2 className="mt-2 text-3xl font-bold">
                {formatRupiah(totalBudget)}
              </h2>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15">
              <Wallet size={22} />
            </div>
          </div>

          <div className="mt-6 border-t border-white/20 pt-4">

            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="text-emerald-50">
                Terpakai {formatRupiah(totalUsed)}
              </span>

              <span className="font-bold">
                {totalPercentage}%
              </span>
            </div>

            <div className="h-3 overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-white transition-all duration-500"
                style={{
                  width: `${totalPercentage}%`,
                }}
              />
            </div>

            <div className="mt-3 flex items-center justify-between">
              <span className="text-sm text-emerald-50">
                Sisa budget
              </span>

              <span className="font-bold">
                {formatRupiah(totalRemaining)}
              </span>
            </div>

          </div>
        </section>

        {/* =================================================
            INFO
        ================================================= */}

        <section className="mt-5 rounded-2xl bg-blue-50 p-4 ring-1 ring-blue-100">
          <div className="flex gap-3">

            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600">
              <CircleAlert size={18} />
            </div>

            <div>
              <p className="font-semibold text-blue-900">
                Pantau pengeluaranmu
              </p>

              <p className="mt-1 text-sm leading-5 text-blue-700">
                Kamu akan mendapat peringatan ketika
                pengeluaran mendekati atau melewati
                batas budget.
              </p>
            </div>

          </div>
        </section>

        {/* =================================================
            BUDGET KATEGORI
        ================================================= */}

        <section className="mt-7">

          <div className="mb-4 flex items-center justify-between">

            <div>
              <h2 className="text-lg font-bold">
                Budget Kategori
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Batas pengeluaran setiap kategori
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="text-sm font-semibold text-emerald-600"
            >
              Kelola
            </button>

          </div>

          {/* ERROR */}

          {error && (
            <div className="mb-4 rounded-2xl bg-red-50 p-4 text-sm text-red-600 ring-1 ring-red-100">
              {error}
            </div>
          )}

          {/* LOADING */}

          {loading ? (
            <div className="rounded-3xl bg-white p-10 text-center shadow-sm ring-1 ring-slate-200">
              <p className="text-sm text-slate-500">
                Memuat budget...
              </p>
            </div>
          ) : budgets.length === 0 ? (

            /* EMPTY */

            <div className="rounded-3xl bg-white p-10 text-center shadow-sm ring-1 ring-slate-200">

              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-300">
                <Wallet size={30} />
              </div>

              <h3 className="mt-5 font-bold">
                Belum ada budget
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Tambahkan budget kategori untuk mulai
                mengatur pengeluaranmu.
              </p>

              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="mt-5 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-500/20 hover:bg-emerald-600"
              >
                Tambah Budget
              </button>

            </div>

          ) : (

            /* LIST BUDGET */

            <div className="space-y-3">

              {budgets.map((budget) => {

                const Icon = getCategoryIcon(
                  budget.icon
                );

                const percentage =
                  getPercentage(
                    budget.used,
                    budget.amount
                  );

                const status =
                  getStatus(percentage);

                const StatusIcon =
                  status.icon;

                const remaining = Math.max(
                  budget.amount - budget.used,
                  0
                );

                return (
                  <div
                    key={budget.id}
                    className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
                  >

                    <div className="flex items-start gap-3">

                      {/* ICON */}

                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
                        <Icon size={20} />
                      </div>

                      {/* CONTENT */}

                      <div className="min-w-0 flex-1">

                        <div className="flex items-start justify-between gap-3">

                          <div>
                            <p className="font-bold">
                              {budget.name}
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                              {formatRupiah(
                                budget.used
                              )}{" "}
                              dari{" "}
                              {formatRupiah(
                                budget.amount
                              )}
                            </p>
                          </div>

                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${status.className}`}
                          >
                            {percentage}%
                          </span>

                        </div>

                        {/* PROGRESS */}

                        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100">

                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              percentage >= 100
                                ? "bg-red-500"
                                : percentage >= 90
                                ? "bg-yellow-500"
                                : "bg-emerald-500"
                            }`}
                            style={{
                              width: `${percentage}%`,
                            }}
                          />

                        </div>

                        {/* STATUS */}

                        <div className="mt-3 flex items-center justify-between">

                          <div
                            className={`flex items-center gap-1.5 text-xs font-medium ${
                              percentage >= 100
                                ? "text-red-600"
                                : percentage >= 90
                                ? "text-yellow-600"
                                : "text-emerald-600"
                            }`}
                          >
                            <StatusIcon size={15} />
                            {status.text}
                          </div>

                          <span className="text-xs text-slate-400">
                            Sisa{" "}
                            {formatRupiah(
                              remaining
                            )}
                          </span>

                        </div>

                      </div>

                      {/* TOMBOL KELOLA */}

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBudget(
                            budget
                          );

                          setShowManageModal(
                            true
                          );
                        }}
                        className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-emerald-600"
                        title="Kelola budget"
                      >
                        <ChevronRight
                          size={18}
                        />
                      </button>

                    </div>

                  </div>
                );
              })}

            </div>
          )}

        </section>

      </div>

      {/* ===================================================
          TOMBOL +
      =================================================== */}

      <button
        type="button"
        onClick={() => setShowAddModal(true)}
        className="fixed bottom-24 right-5 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xl shadow-emerald-500/30 transition hover:bg-emerald-600 sm:right-8"
        title="Tambah Budget"
      >
        <Plus size={26} />
      </button>

      {/* ===================================================
          MODAL TAMBAH
      =================================================== */}

      <AddBudgetModal
        open={showAddModal}
        onClose={() => {
          setShowAddModal(false);
        }}
        onSuccess={() => {
          setShowAddModal(false);
          setRefresh(
            (value) => value + 1
          );
        }}
      />

      {/* ===================================================
          MODAL KELOLA
      =================================================== */}

        <ManageBudgetModal
        open={showManageModal}
        budget={
            selectedBudget
            ? {
                id: selectedBudget.id,
                category_id: selectedBudget.category_id,
                amount: selectedBudget.amount,
                month: selectedBudget.month,
                categories: {
                    name: selectedBudget.name,
                    icon: selectedBudget.icon,
                },
                }
            : null
        }
        onClose={() => {
            setShowManageModal(false);
            setSelectedBudget(null);
        }}
        onSuccess={() => {
            setShowManageModal(false);
            setSelectedBudget(null);

            setRefresh((value) => value + 1);
        }}
        />

      {/* ===================================================
          BOTTOM NAV
      =================================================== */}

      <BottomNav active="budget" />

    </main>
  );
}