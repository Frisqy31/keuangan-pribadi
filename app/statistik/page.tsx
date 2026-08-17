"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import BottomNav from "../components/BottomNav";
import { createClient } from "@/lib/supabase/client";

import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  Car,
  ChevronDown,
  Gamepad2,
  Heart,
  Receipt,
  ShoppingBag,
  Utensils,
  Wallet,
} from "lucide-react";

type Transaction = {
  id: string;
  type: "income" | "expense";
  amount: number;
  transaction_date: string;
  note: string | null;
  category_id: string | null;
};

type Category = {
  id: string;
  name: string;
  icon: string | null;
};

type CategoryStat = {
  name: string;
  amount: number;
  percentage: number;
  icon: React.ElementType;
};

type IncomeStat = {
  name: string;
  amount: number;
  percentage: number;
  icon: React.ElementType;
};

function formatRupiah(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function getCategoryIcon(icon?: string | null) {
  switch (icon) {
    case "utensils":
      return Utensils;

    case "shopping-bag":
      return ShoppingBag;

    case "car":
      return Car;

    case "gamepad":
      return Gamepad2;

    case "heart":
      return Heart;

    case "receipt":
      return Receipt;

    case "wallet":
      return Wallet;

    default:
      return Wallet;
  }
}

function formatMonth(date: Date) {
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
  }).format(date);
}

function getMonthRange(date: Date) {
  const year = date.getFullYear();
  const month = date.getMonth();

  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 1);

  const formatDate = (value: Date) => {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, "0");
    const d = String(value.getDate()).padStart(2, "0");

    return `${y}-${m}-${d}`;
  };

  return {
    start: formatDate(start),
    end: formatDate(end),
  };
}

function getDaysInMonth(date: Date) {
  return new Date(
    date.getFullYear(),
    date.getMonth() + 1,
    0
  ).getDate();
}

export default function StatistikPage() {
  const supabase = createClient();

  const [selectedMonth, setSelectedMonth] = useState(
    new Date()
  );

  const [transactions, setTransactions] = useState<Transaction[]>(
    []
  );

  const [categories, setCategories] = useState<Category[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  /* =========================================================
     LOAD DATA
  ========================================================= */

  useEffect(() => {
    loadStatistics();
  }, [selectedMonth]);

  async function loadStatistics() {
    try {
      setLoading(true);
      setError("");

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setTransactions([]);
        setCategories([]);
        return;
      }

      const { start, end } = getMonthRange(selectedMonth);

      /* =========================
         TRANSACTIONS
      ========================= */

      const { data: transactionData, error: transactionError } =
        await supabase
          .from("transactions")
          .select(
            "id, type, amount, transaction_date, note, category_id"
          )
          .eq("user_id", user.id)
          .gte("transaction_date", start)
          .lt("transaction_date", end)
          .order("transaction_date", {
            ascending: true,
          });

      if (transactionError) {
        throw transactionError;
      }

      /* =========================
         CATEGORIES
      ========================= */

      const { data: categoryData, error: categoryError } =
        await supabase
          .from("categories")
          .select("id, name, icon")
          .order("name");

      if (categoryError) {
        throw categoryError;
      }

      setTransactions(transactionData ?? []);
      setCategories(categoryData ?? []);
    } catch (err) {
      console.error(err);
      setError("Gagal memuat data statistik.");
    } finally {
      setLoading(false);
    }
  }

  /* =========================================================
     TOTAL
  ========================================================= */

  const pemasukan = useMemo(() => {
    return transactions
      .filter((transaction) => transaction.type === "income")
      .reduce((total, transaction) => {
        return total + Number(transaction.amount);
      }, 0);
  }, [transactions]);

  const pengeluaran = useMemo(() => {
    return transactions
      .filter((transaction) => transaction.type === "expense")
      .reduce((total, transaction) => {
        return total + Number(transaction.amount);
      }, 0);
  }, [transactions]);

  const saldo = pemasukan - pengeluaran;

  /* =========================================================
     DAILY STATISTICS
  ========================================================= */

  const dailyStats = useMemo(() => {
    const totalDays = getDaysInMonth(selectedMonth);

    return Array.from(
      { length: totalDays },
      (_, index) => {
        const day = index + 1;

        const income = transactions
          .filter((transaction) => {
            if (transaction.type !== "income") return false;

            const transactionDay =
              Number(
                transaction.transaction_date
                  .split("-")[2]
                  ?.substring(0, 2)
              );

            return transactionDay === day;
          })
          .reduce((total, transaction) => {
            return total + Number(transaction.amount);
          }, 0);

        const expense = transactions
          .filter((transaction) => {
            if (transaction.type !== "expense") return false;

            const transactionDay =
              Number(
                transaction.transaction_date
                  .split("-")[2]
                  ?.substring(0, 2)
              );

            return transactionDay === day;
          })
          .reduce((total, transaction) => {
            return total + Number(transaction.amount);
          }, 0);

        return {
          day,
          income,
          expense,
        };
      }
    );
  }, [transactions, selectedMonth]);

  const maxDailyAmount = useMemo(() => {
    const values = dailyStats.flatMap((item) => [
      item.income,
      item.expense,
    ]);

    return Math.max(...values, 1);
  }, [dailyStats]);

  /* =========================================================
     CATEGORY STATISTICS
  ========================================================= */

  const categoryStats = useMemo<CategoryStat[]>(() => {
    const expenseTransactions = transactions.filter(
      (transaction) => transaction.type === "expense"
    );

    const grouped = new Map<
      string,
      {
        name: string;
        amount: number;
        icon: React.ElementType;
      }
    >();

    expenseTransactions.forEach((transaction) => {
      const category = categories.find(
        (item) => item.id === transaction.category_id
      );

      const categoryName = category?.name ?? "Lainnya";

      const categoryIcon = getCategoryIcon(
        category?.icon
      );

      const existing = grouped.get(categoryName);

      if (existing) {
        existing.amount += Number(transaction.amount);
      } else {
        grouped.set(categoryName, {
          name: categoryName,
          amount: Number(transaction.amount),
          icon: categoryIcon,
        });
      }
    });

    const totalExpense = expenseTransactions.reduce(
      (total, transaction) => {
        return total + Number(transaction.amount);
      },
      0
    );

    return Array.from(grouped.values())
      .map((item) => ({
        ...item,
        percentage:
          totalExpense > 0
            ? Math.round(
                (item.amount / totalExpense) * 100
              )
            : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [transactions, categories]);

  /* =========================================================
     INCOME STATISTICS
  ========================================================= */

  const incomeStats = useMemo<IncomeStat[]>(() => {
    const incomeTransactions = transactions.filter(
      (transaction) => transaction.type === "income"
    );

    const grouped = new Map<
      string,
      {
        name: string;
        amount: number;
        icon: React.ElementType;
      }
    >();

    incomeTransactions.forEach((transaction) => {
      const category = categories.find(
        (item) => item.id === transaction.category_id
      );

      const categoryName = category?.name ?? "Lainnya";
      const categoryIcon = getCategoryIcon(category?.icon);

      const existing = grouped.get(categoryName);

      if (existing) {
        existing.amount += Number(transaction.amount);
      } else {
        grouped.set(categoryName, {
          name: categoryName,
          amount: Number(transaction.amount),
          icon: categoryIcon,
        });
      }
    });

    const totalIncome = incomeTransactions.reduce(
      (total, transaction) => {
        return total + Number(transaction.amount);
      },
      0
    );

    return Array.from(grouped.values())
      .map((item) => ({
        ...item,
        percentage:
          totalIncome > 0
            ? Math.round((item.amount / totalIncome) * 100)
            : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [transactions, categories]);

  /* =========================================================
     MONTH NAVIGATION
  ========================================================= */

  function previousMonth() {
    setSelectedMonth(
      (current) =>
        new Date(
          current.getFullYear(),
          current.getMonth() - 1,
          1
        )
    );
  }

  function nextMonth() {
    setSelectedMonth(
      (current) =>
        new Date(
          current.getFullYear(),
          current.getMonth() + 1,
          1
        )
    );
  }

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto min-h-screen max-w-5xl px-4 pb-28 pt-5 sm:px-6">
        {/* =====================================================
            HEADER
        ===================================================== */}

        <header className="mb-6 flex items-center gap-4">
          <Link
            href="/"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-slate-200"
          >
            <ArrowLeft size={20} />
          </Link>

          <div>
            <p className="text-sm text-slate-500">
              Analisis keuangan
            </p>

            <h1 className="text-2xl font-bold">
              Statistik
            </h1>
          </div>
        </header>

        {/* =====================================================
            PERIODE
        ===================================================== */}

        <section className="mb-5 flex items-center justify-between rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <CalendarDays size={21} />
            </div>

            <div>
              <p className="text-xs text-slate-400">
                Periode
              </p>

              <p className="mt-1 font-semibold capitalize">
                {formatMonth(selectedMonth)}
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={previousMonth}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-50 text-slate-500 transition hover:bg-slate-100"
            >
              <ArrowLeft size={18} />
            </button>

            <button
              type="button"
              onClick={nextMonth}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-50 text-slate-500 transition hover:bg-slate-100"
            >
              <ArrowUpRight
                size={18}
                className="rotate-45"
              />
            </button>
          </div>
        </section>

        {/* =====================================================
            SUMMARY
        ===================================================== */}

        <section className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {/* PEMASUKAN */}

          <div className="rounded-3xl bg-emerald-50 p-5 ring-1 ring-emerald-100">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-emerald-600">
              <ArrowDownLeft size={21} />
            </div>

            <p className="mt-4 text-sm text-slate-500">
              Pemasukan
            </p>

            <p className="mt-1 text-xl font-bold text-emerald-600">
              {formatRupiah(pemasukan)}
            </p>
          </div>

          {/* PENGELUARAN */}

          <div className="rounded-3xl bg-red-50 p-5 ring-1 ring-red-100">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-red-500">
              <ArrowUpRight size={21} />
            </div>

            <p className="mt-4 text-sm text-slate-500">
              Pengeluaran
            </p>

            <p className="mt-1 text-xl font-bold text-red-500">
              {formatRupiah(pengeluaran)}
            </p>
          </div>

          {/* SALDO */}

          <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
              <Wallet size={21} />
            </div>

            <p className="mt-4 text-sm text-slate-500">
              Saldo
            </p>

            <p
              className={`mt-1 text-xl font-bold ${
                saldo >= 0
                  ? "text-slate-800"
                  : "text-red-500"
              }`}
            >
              {formatRupiah(saldo)}
            </p>
          </div>
        </section>

        {/* =====================================================
            ERROR
        ===================================================== */}

        {error && (
          <div className="mb-5 rounded-2xl bg-red-50 p-4 text-sm text-red-600 ring-1 ring-red-100">
            {error}
          </div>
        )}

        {/* =====================================================
            AKTIVITAS KEUANGAN
        ===================================================== */}

        <section className="mb-5 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-7">
          <div className="mb-5 flex items-start justify-between">
            <div>
              <h2 className="text-lg font-bold">
                Aktivitas Keuangan
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Pemasukan dan pengeluaran harian
              </p>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-50 text-slate-500">
              <BarChart3 size={21} />
            </div>
          </div>

          {loading ? (
            <div className="flex h-72 items-center justify-center text-sm text-slate-400">
              Memuat grafik...
            </div>
          ) : (
            <>
              {/* GRAFIK */}

              <div className="relative pb-2">
                <div className="w-full">
                  <div className="relative h-64 border-b border-slate-200">
                    {/* GRID */}

                    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                      <div className="border-t border-dashed border-slate-100" />
                      <div className="border-t border-dashed border-slate-100" />
                      <div className="border-t border-dashed border-slate-100" />
                      <div className="border-t border-dashed border-slate-100" />
                      <div className="border-t border-dashed border-slate-100" />
                    </div>

                    {/* BATANG */}

                    <div className="relative z-10 flex h-full items-end gap-0.5">
                      {dailyStats.map((item) => {
                        const incomeHeight =
                          item.income > 0
                            ? Math.max(
                                (item.income /
                                  maxDailyAmount) *
                                  90,
                                4
                              )
                            : 0;

                        const expenseHeight =
                          item.expense > 0
                            ? Math.max(
                                (item.expense /
                                  maxDailyAmount) *
                                  90,
                                4
                              )
                            : 0;

                        const hasTransaction =
                          item.income > 0 ||
                          item.expense > 0;

                        return (
                          <div
                            key={item.day}
                            className="group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                          >
                            {/* TOOLTIP */}

                            {hasTransaction && (
                              <div className="pointer-events-none absolute bottom-[52%] left-1/2 z-30 hidden min-w-[90px] -translate-x-1/2 rounded-xl bg-slate-900 px-3 py-2 text-center text-[10px] text-white shadow-xl group-hover:block">
                                <p className="font-semibold">
                                  {item.day}{" "}
                                  {new Intl.DateTimeFormat(
                                    "id-ID",
                                    {
                                      month: "short",
                                    }
                                  ).format(
                                    selectedMonth
                                  )}
                                </p>

                                {item.income > 0 && (
                                  <p className="mt-1 text-emerald-300">
                                    +
                                    {formatRupiah(
                                      item.income
                                    )}
                                  </p>
                                )}

                                {item.expense > 0 && (
                                  <p className="text-red-300">
                                    -
                                    {formatRupiah(
                                      item.expense
                                    )}
                                  </p>
                                )}
                              </div>
                            )}

                            {/* BATANG */}

                            <div className="flex h-[90%] items-end gap-0.5">
                              {incomeHeight > 0 && (
                                <div
                                  className="w-2 rounded-t-md bg-emerald-400 transition-all duration-300 group-hover:bg-emerald-500"
                                  style={{
                                    height: `${incomeHeight}%`,
                                  }}
                                />
                              )}

                              {expenseHeight > 0 && (
                                <div
                                  className="w-2 rounded-t-md bg-red-400 transition-all duration-300 group-hover:bg-red-500"
                                  style={{
                                    height: `${expenseHeight}%`,
                                  }}
                                />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* TANGGAL */}

                  <div className="mt-2 flex gap-0.5">
                    {dailyStats.map((item) => {
                      const showDay =
                        item.day === 1 ||
                        item.day % 5 === 0 ||
                        item.day === dailyStats.length;

                      return (
                        <div
                          key={item.day}
                          className="min-w-0 flex-1 text-center text-[10px] text-slate-400"
                        >
                          {showDay ? item.day : ""}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* LEGEND */}

              <div className="mt-5 flex items-center gap-5 text-sm text-slate-500">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-emerald-500" />
                  Pemasukan
                </div>

                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-red-400" />
                  Pengeluaran
                </div>
              </div>

              {/* TOTAL */}

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-emerald-50 p-4">
                  <p className="text-sm text-slate-500">
                    Total pemasukan
                  </p>

                  <p className="mt-1 font-bold text-emerald-600">
                    {formatRupiah(pemasukan)}
                  </p>
                </div>

                <div className="rounded-2xl bg-red-50 p-4">
                  <p className="text-sm text-slate-500">
                    Total pengeluaran
                  </p>

                  <p className="mt-1 font-bold text-red-500">
                    {formatRupiah(pengeluaran)}
                  </p>
                </div>
              </div>
            </>
          )}
        </section>

        {/* =====================================================
            SUMBER PEMASUKAN
        ===================================================== */}

        <section className="mb-5 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-7">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold">
                Sumber Pemasukan
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Distribusi pemasukan bulan ini
              </p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <ArrowDownLeft size={18} />
            </div>
          </div>

          {loading ? (
            <div className="py-8 text-center text-sm text-slate-400">
              Memuat pemasukan...
            </div>
          ) : incomeStats.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 p-7 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-slate-300">
                <Wallet size={25} />
              </div>

              <p className="mt-3 font-semibold text-slate-700">
                Belum ada pemasukan
              </p>

              <p className="mt-1 text-sm text-slate-400">
                Pemasukan berdasarkan kategori akan muncul di sini.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {incomeStats.map((income) => {
                const Icon = income.icon;

                return (
                  <div key={income.name}>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                          <Icon size={18} />
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-800">
                            {income.name}
                          </p>

                          <p className="mt-1 text-[11px] text-slate-400">
                            {income.percentage}% dari pemasukan
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="text-sm font-bold text-slate-800">
                          {formatRupiah(income.amount)}
                        </p>

                        <p className="mt-1 text-[11px] text-slate-400">
                          {income.percentage}%
                        </p>
                      </div>
                    </div>

                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                        style={{
                          width: `${income.percentage}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* =====================================================
            PENGELUARAN PER KATEGORI
        ===================================================== */}

        <section className="mb-5 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-7">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold">
                Pengeluaran per Kategori
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Distribusi pengeluaran bulan ini
              </p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-slate-400">
              <ChevronDown size={18} />
            </div>
          </div>

          {loading ? (
            <div className="py-8 text-center text-sm text-slate-400">
              Memuat kategori...
            </div>
          ) : categoryStats.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 p-7 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-slate-300">
                <Wallet size={25} />
              </div>

              <p className="mt-3 font-semibold text-slate-700">
                Belum ada pengeluaran
              </p>

              <p className="mt-1 text-sm text-slate-400">
                Pengeluaran berdasarkan kategori akan
                muncul di sini.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {categoryStats.map((category) => {
                const Icon = category.icon;

                return (
                  <div key={category.name}>
                    <div className="flex items-center justify-between gap-3">
                      {/* KIRI */}

                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                          <Icon size={18} />
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-800">
                            {category.name}
                          </p>

                          <p className="mt-1 text-[11px] text-slate-400">
                            {category.percentage}% dari
                            pengeluaran
                          </p>
                        </div>
                      </div>

                      {/* KANAN */}

                      <div className="shrink-0 text-right">
                        <p className="text-sm font-bold text-slate-800">
                          {formatRupiah(
                            category.amount
                          )}
                        </p>

                        <p className="mt-1 text-[11px] text-slate-400">
                          {category.percentage}%
                        </p>
                      </div>
                    </div>

                    {/* PROGRESS */}

                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                        style={{
                          width: `${category.percentage}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* =====================================================
            RINGKASAN
        ===================================================== */}

        <section className="rounded-3xl bg-emerald-50 p-5 ring-1 ring-emerald-100 sm:p-7">
          <h2 className="font-bold text-emerald-900">
            Ringkasan bulan ini
          </h2>

          {pemasukan === 0 && pengeluaran === 0 ? (
            <p className="mt-2 text-sm leading-6 text-emerald-700">
              Belum ada transaksi pada periode ini.
              Tambahkan transaksi untuk melihat analisis
              keuanganmu.
            </p>
          ) : (
            <p className="mt-2 text-sm leading-6 text-emerald-700">
              Pengeluaran kamu saat ini sebesar{" "}
              <strong>
                {pemasukan > 0
                  ? Math.round(
                      (pengeluaran / pemasukan) *
                        100
                    )
                  : 100}
                %
              </strong>{" "}
              dari total pemasukan.{" "}
              {saldo >= 0
                ? "Kondisi keuangan bulan ini masih tergolong positif karena pemasukan lebih besar daripada pengeluaran."
                : "Pengeluaran saat ini lebih besar daripada pemasukan, sehingga perlu memperhatikan pengeluaran pada bulan ini."}
            </p>
          )}
        </section>
      </div>

      {/* =======================================================
          BOTTOM NAVIGATION
      ======================================================= */}

      <BottomNav active="statistik" />
    </main>
  );
}