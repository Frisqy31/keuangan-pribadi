"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import BottomNav from "./components/BottomNav";
import { createClient } from "@/lib/supabase/client";

import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  ChevronRight,
  Gamepad2,
  Heart,
  Home as HomeIcon,
  MoreHorizontal,
  Plus,
  Receipt,
  ShoppingBag,
  Utensils,
  Wallet,
  Car,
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

type Budget = {
  id: string;
  category_id: string;
  amount: number;
  month: string;
};

type Fund = {
  id: string;
  type: "emergency" | "savings";
  name: string;
  target_amount: number;
  balance: number;
};

type BudgetDisplay = {
  id: string;
  name: string;
  icon: React.ElementType;
  used: number;
  limit: number;
  percent: number;
};

type NotificationItem = {
  id: string;
  title: string;
  message: string;
  severity: "danger" | "warning" | "info";
};

type MonthlySavingGoal = {
  id: string;
  month: string;
  target_amount: number;
};

type SavingContribution = {
  id: string;
  amount: number;
  contribution_date: string;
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

    case "home":
      return HomeIcon;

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

export default function Home() {
  const supabase = createClient();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  type BalanceTransaction = {
  type: "income" | "expense";
  amount: number;
};

const [allTransactions, setAllTransactions] =
  useState<BalanceTransaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [funds, setFunds] = useState<Fund[]>([]);
  const [monthlySavingGoals, setMonthlySavingGoals] =
    useState<MonthlySavingGoal[]>([]);
  const [savingContributions, setSavingContributions] =
    useState<SavingContribution[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);

  const currentDate = new Date();

  const monthName = formatMonth(currentDate);
  const { start, end } = getMonthRange(currentDate);

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    try {
      setLoading(true);
      setError("");

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setTransactions([]);
        setAllTransactions([]);
        setCategories([]);
        setBudgets([]);
        setFunds([]);
        return;
      }

      /* ================================
         LOAD CATEGORIES
      ================================= */

      const { data: categoryData, error: categoryError } =
        await supabase
          .from("categories")
          .select("id, name, icon");

      if (categoryError) {
        throw categoryError;
      }

      setCategories(categoryData || []);

      /* ================================
         LOAD TRANSACTIONS
      ================================= */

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
            ascending: false,
          });

      if (transactionError) {
        throw transactionError;
      }

      setTransactions(transactionData || []);

      /* ================================
         LOAD TOTAL SALDO
         Semua transaksi akun
      ================================= */

      const {
        data: allTransactionData,
        error: allTransactionError,
      } = await supabase
        .from("transactions")
        .select("type, amount")
        .eq("user_id", user.id);

      if (allTransactionError) {
        throw allTransactionError;
      }

      setAllTransactions(allTransactionData || []);

      /* ================================
         LOAD DANA & TABUNGAN
      ================================= */

      const { data: fundData, error: fundError } =
        await supabase
          .from("funds")
          .select(
            "id, type, name, target_amount, balance"
          )
          .eq("user_id", user.id);

      if (fundError) {
        throw fundError;
      }

      setFunds(
        (fundData || []).map((fund) => ({
          ...fund,
          target_amount: Number(fund.target_amount || 0),
          balance: Number(fund.balance || 0),
        }))
      );

      /* ================================
         LOAD BUDGET
      ================================= */

      const monthDate = `${currentDate.getFullYear()}-${String(
        currentDate.getMonth() + 1
      ).padStart(2, "0")}-01`;

      const { data: budgetData, error: budgetError } =
        await supabase
          .from("budgets")
          .select("id, category_id, amount, month")
          .eq("user_id", user.id)
          .eq("month", monthDate);

      if (budgetError) {
        throw budgetError;
      }

      setBudgets(budgetData || []);

      /* ================================
         LOAD TARGET TABUNGAN BULANAN
      ================================= */
      const {
        data: savingGoalData,
        error: savingGoalError,
      } = await supabase
        .from("monthly_saving_goals")
        .select("id, month, target_amount")
        .eq("user_id", user.id)
        .order("month", { ascending: false });

      if (savingGoalError) {
        throw savingGoalError;
      }

      setMonthlySavingGoals(
        (savingGoalData || []).map((goal) => ({
          ...goal,
          target_amount: Number(goal.target_amount || 0),
        }))
      );

      /* ================================
         LOAD RIWAYAT SETORAN TABUNGAN
      ================================= */
      const {
        data: savingContributionData,
        error: savingContributionError,
      } = await supabase
        .from("saving_contributions")
        .select("id, amount, contribution_date")
        .eq("user_id", user.id)
        .order("contribution_date", { ascending: false });

      if (savingContributionError) {
        throw savingContributionError;
      }

      setSavingContributions(
        (savingContributionData || []).map((item) => ({
          ...item,
          amount: Number(item.amount || 0),
        }))
      );
    } catch (err) {
      console.error(err);
      setError("Gagal memuat data dashboard.");
    } finally {
      setLoading(false);
    }
  }

  /* ================================
     RINGKASAN TRANSAKSI
  ================================= */

  const pemasukan = useMemo(() => {
    return transactions
      .filter((transaction) => transaction.type === "income")
      .reduce((total, transaction) => total + transaction.amount, 0);
  }, [transactions]);

  const pengeluaran = useMemo(() => {
    return transactions
      .filter((transaction) => transaction.type === "expense")
      .reduce((total, transaction) => total + transaction.amount, 0);
  }, [transactions]);

  /* ================================
     SALDO
  ================================= */

  const saldo = pemasukan - pengeluaran;

  const totalSaldo = useMemo(() => {
    return allTransactions.reduce((total, transaction) => {
      return transaction.type === "income"
        ? total + Number(transaction.amount)
        : total - Number(transaction.amount);
    }, 0);
  }, [allTransactions]);

  const totalAllocated = useMemo(() => {
    return funds.reduce(
      (total, fund) => total + Number(fund.balance),
      0
    );
  }, [funds]);

  const saldoTersedia = totalSaldo - totalAllocated;

  /* ================================
     TOTAL BUDGET
  ================================= */

  const totalBudget = useMemo(() => {
    return budgets.reduce(
      (total, budget) => total + Number(budget.amount),
      0
    );
  }, [budgets]);

  const sisaBudget = Math.max(totalBudget - pengeluaran, 0);

  const budgetPercentage =
    totalBudget > 0
      ? Math.min(
          Math.round((pengeluaran / totalBudget) * 100),
          100
        )
      : 0;

  /* ================================
     BUDGET KATEGORI
  ================================= */

  const budgetDisplay: BudgetDisplay[] = useMemo(() => {
    return budgets
      .map((budget) => {
        const category = categories.find(
          (item) => item.id === budget.category_id
        );

        const used = transactions
          .filter(
            (transaction) =>
              transaction.type === "expense" &&
              transaction.category_id === budget.category_id
          )
          .reduce(
            (total, transaction) => total + transaction.amount,
            0
          );

        const limit = Number(budget.amount);

        const percent =
          limit > 0
            ? Math.min(Math.round((used / limit) * 100), 100)
            : 0;

        return {
          id: budget.id,
          name: category?.name || "Kategori",
          icon: getCategoryIcon(category?.icon),
          used,
          limit,
          percent,
        };
      })
      .sort((a, b) => b.percent - a.percent)
      .slice(0, 3);
  }, [budgets, categories, transactions]);

  /* ================================
     NOTIFIKASI
     Budget >= 80% akan diperingatkan.
     Target tabungan bulan ini juga dipantau.
  ================================= */

  const notifications: NotificationItem[] = useMemo(() => {
    const result: NotificationItem[] = [];

    // NOTIFIKASI BUDGET
    budgets.forEach((budget) => {
      const category = categories.find(
        (item) => item.id === budget.category_id
      );

      const used = transactions
        .filter(
          (transaction) =>
            transaction.type === "expense" &&
            transaction.category_id === budget.category_id
        )
        .reduce(
          (total, transaction) => total + transaction.amount,
          0
        );

      const limit = Number(budget.amount);

      if (limit <= 0) return;

      const percent = Math.round((used / limit) * 100);
      const categoryName = category?.name || "Kategori";

      if (percent >= 100) {
        result.push({
          id: `budget-over-${budget.id}`,
          title: "Budget terlampaui",
          message: `${categoryName}: pengeluaran ${formatRupiah(
            used
          )} dari ${formatRupiah(limit)} (${percent}%).`,
          severity: "danger",
        });
      } else if (percent >= 80) {
        result.push({
          id: `budget-near-${budget.id}`,
          title: "Budget hampir habis",
          message: `${categoryName}: sudah terpakai ${percent}% dari budget.`,
          severity: "warning",
        });
      }
    });

    // NOTIFIKASI TARGET TABUNGAN BULAN BERJALAN
    const currentMonthKey = `${currentDate.getFullYear()}-${String(
      currentDate.getMonth() + 1
    ).padStart(2, "0")}`;

    const currentGoal = monthlySavingGoals.find(
      (goal) => goal.month.slice(0, 7) === currentMonthKey
    );

    if (currentGoal && Number(currentGoal.target_amount) > 0) {
      const savedThisMonth = savingContributions
        .filter(
          (item) =>
            item.contribution_date.slice(0, 7) === currentMonthKey
        )
        .reduce(
          (total, item) => total + Number(item.amount),
          0
        );

      const target = Number(currentGoal.target_amount);
      const percent = Math.round((savedThisMonth / target) * 100);
      const remaining = Math.max(target - savedThisMonth, 0);

      if (percent >= 100) {
        result.push({
          id: `saving-goal-complete-${currentGoal.id}`,
          title: "Target tabungan tercapai",
          message: `Kamu sudah menabung ${formatRupiah(
            savedThisMonth
          )} dari target ${formatRupiah(target)} bulan ini. 🎉`,
          severity: "info",
        });
      } else if (percent >= 80) {
        result.push({
          id: `saving-goal-near-${currentGoal.id}`,
          title: "Target tabungan hampir tercapai",
          message: `Tabunganmu sudah ${percent}% dari target. Masih kurang ${formatRupiah(
            remaining
          )}.`,
          severity: "warning",
        });
      }
    }

    return result.sort((a, b) => {
      const priority = {
        danger: 0,
        warning: 1,
        info: 2,
      };

      return priority[a.severity] - priority[b.severity];
    });
  }, [
    budgets,
    categories,
    transactions,
    monthlySavingGoals,
    savingContributions,
    currentDate,
  ]);

  /* ================================
     TRANSAKSI TERBARU
  ================================= */

  const latestTransactions = useMemo(() => {
    return transactions.slice(0, 4);
  }, [transactions]);

  function getTransactionName(transaction: Transaction) {
    if (transaction.note && transaction.note.trim() !== "") {
      return transaction.note;
    }

    const category = categories.find(
      (item) => item.id === transaction.category_id
    );

    return category?.name || "Transaksi";
  }

  function getTransactionCategory(transaction: Transaction) {
    const category = categories.find(
      (item) => item.id === transaction.category_id
    );

    if (category) {
      return category.name;
    }

    return transaction.type === "income"
      ? "Pemasukan"
      : "Pengeluaran";
  }

  function getTransactionIcon(transaction: Transaction) {
    const category = categories.find(
      (item) => item.id === transaction.category_id
    );

    return getCategoryIcon(category?.icon);
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto min-h-screen max-w-5xl px-4 pb-28 pt-6 sm:px-6 lg:px-8">

        {/* ================================
            HEADER
        ================================= */}

        <header className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-500">
              Selamat datang 👋
            </p>

            <h1 className="text-2xl font-bold tracking-tight">
              Keuangan Saya
            </h1>
          </div>

          <div className="relative">
            <button
              type="button"
              aria-label="Notifikasi"
              onClick={() =>
                setShowNotifications((value) => !value)
              }
              className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50"
            >
              <Bell size={20} />

              {notifications.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-slate-50">
                  {notifications.length > 9
                    ? "9+"
                    : notifications.length}
                </span>
              )}
            </button>

            {showNotifications && (
              <>
                <button
                  type="button"
                  aria-label="Tutup notifikasi"
                  className="fixed inset-0 z-40 h-full w-full cursor-default"
                  onClick={() => setShowNotifications(false)}
                />

                <div className="absolute right-0 top-14 z-50 w-[calc(100vw-2rem)] max-w-sm overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-slate-200">
                  <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                    <div>
                      <h2 className="font-bold">Notifikasi</h2>
                      <p className="mt-1 text-xs text-slate-500">
                        Peringatan keuangan bulan ini
                      </p>
                    </div>

                    {notifications.length > 0 && (
                      <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-red-600">
                        {notifications.length} peringatan
                      </span>
                    )}
                  </div>

                  {notifications.length === 0 ? (
                    <div className="px-5 py-10 text-center">
                      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                        <Bell size={24} />
                      </div>

                      <p className="mt-4 font-semibold">
                        Tidak ada notifikasi
                      </p>

                      <p className="mt-1 text-sm text-slate-500">
                        Kondisi keuanganmu aman untuk saat ini.
                      </p>
                    </div>
                  ) : (
                    <div className="max-h-[60vh] overflow-y-auto">
                      {notifications.map((notification) => {
                        const isDanger =
                          notification.severity === "danger";
                        const isInfo =
                          notification.severity === "info";

                        return (
                          <div
                            key={notification.id}
                            className="border-b border-slate-100 p-4 last:border-b-0"
                          >
                            <div className="flex gap-3">
                              <div
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                  isDanger
                                    ? "bg-red-50 text-red-500"
                                    : isInfo
                                    ? "bg-emerald-50 text-emerald-600"
                                    : "bg-yellow-50 text-yellow-600"
                                }`}
                              >
                                <Bell size={18} />
                              </div>

                              <div className="min-w-0">
                                <p
                                  className={`font-semibold ${
                                    isDanger
                                      ? "text-red-600"
                                      : isInfo
                                      ? "text-emerald-600"
                                      : "text-yellow-700"
                                  }`}
                                >
                                  {notification.title}
                                </p>

                                <p className="mt-1 text-sm leading-5 text-slate-500">
                                  {notification.message}
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </header>

        {/* ================================
            ERROR
        ================================= */}

        {error && (
          <div className="mb-5 rounded-2xl bg-red-50 p-4 text-sm text-red-600 ring-1 ring-red-100">
            {error}
          </div>
        )}

        {/* ================================
            SALDO
        ================================= */}

        <section className="rounded-3xl bg-emerald-500 p-6 text-white shadow-lg shadow-emerald-500/20">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-emerald-50">
                Total Saldo
              </p>

              <h2 className="mt-2 text-3xl font-bold tracking-tight">
                {loading
                  ? "Memuat..."
                  : formatRupiah(totalSaldo)}
              </h2>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15">
              <Wallet size={22} />
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-white/20 pt-4">
            <div>
              <p className="text-xs text-emerald-50">
                Bulan ini
              </p>

              <p className="mt-1 font-semibold">
                {monthName}
              </p>
            </div>

            <Link
              href="/statistik"
              className="flex items-center gap-1 text-sm font-medium"
            >
              Detail
              <ChevronRight size={16} />
            </Link>
          </div>
        </section>

        {/* ================================
            RINGKASAN
        ================================= */}

        <section className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">

          <SummaryCard
            title="Pemasukan"
            value={
              loading
                ? "Memuat..."
                : formatRupiah(pemasukan)
            }
            icon={ArrowDownLeft}
            type="income"
          />

          <SummaryCard
            title="Pengeluaran"
            value={
              loading
                ? "Memuat..."
                : formatRupiah(pengeluaran)
            }
            icon={ArrowUpRight}
            type="expense"
          />

          <SummaryCard
            title="Sisa Budget"
            value={
              loading
                ? "Memuat..."
                : formatRupiah(sisaBudget)
            }
            icon={Wallet}
            type="budget"
          />

        </section>

        {/* ================================
            DANA & TABUNGAN
        ================================= */}

        <section className="mt-6 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-bold">
                Dana & Tabungan
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Atur uang yang ingin kamu sisihkan
              </p>
            </div>

            <Link
              href="/keuangan"
              className="text-sm font-semibold text-emerald-600"
            >
              Kelola
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              {
                type: "emergency" as const,
                title: "Dana Darurat",
                icon: "🛡️",
              },
              {
                type: "savings" as const,
                title: "Tabungan",
                icon: "🐷",
              },
            ].map((item) => {
              const fund = funds.find(
                (value) => value.type === item.type
              );

              const balance = fund?.balance ?? 0;
              const target = fund?.target_amount ?? 0;

              const percent =
                target > 0
                  ? Math.min(
                      Math.round((balance / target) * 100),
                      100
                    )
                  : 0;

              return (
                <Link
                  key={item.type}
                  href="/keuangan"
                  className="rounded-2xl bg-slate-50 p-4 transition hover:bg-slate-100"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-lg">
                        {item.icon}
                      </div>

                      <div>
                        <p className="font-semibold">
                          {item.title}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {formatRupiah(balance)}
                        </p>
                      </div>
                    </div>

                    <span className="text-xs font-bold text-emerald-600">
                      {percent}%
                    </span>
                  </div>

                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-white">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{
                        width: `${percent}%`,
                      }}
                    />
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-between rounded-2xl bg-emerald-50 px-4 py-3">
            <span className="text-sm text-slate-600">
              Saldo tersedia
            </span>

            <span className="font-bold text-emerald-600">
              {loading
                ? "Memuat..."
                : formatRupiah(
                    Math.max(saldoTersedia, 0)
                  )}
            </span>
          </div>
        </section>

        {/* ================================
            BUDGET BULAN INI
        ================================= */}

        <section className="mt-6 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">

          <div className="mb-4 flex items-center justify-between">

            <div>
              <h2 className="font-bold">
                Budget Bulan Ini
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {formatRupiah(pengeluaran)} dari{" "}
                {formatRupiah(totalBudget)}
              </p>
            </div>

            <Link
              href="/budget"
              className={`rounded-full px-3 py-1 text-sm font-semibold ${
                budgetPercentage >= 90
                  ? "bg-red-50 text-red-600"
                  : "bg-emerald-50 text-emerald-600"
              }`}
            >
              {budgetPercentage}%
            </Link>

          </div>

          <div className="h-3 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full ${
                budgetPercentage >= 100
                  ? "bg-red-500"
                  : budgetPercentage >= 90
                  ? "bg-yellow-500"
                  : "bg-emerald-500"
              }`}
              style={{
                width: `${budgetPercentage}%`,
              }}
            />
          </div>

          <div className="mt-3 flex justify-between text-sm">
            <span className="text-slate-500">
              Sisa budget
            </span>

            <span
              className={`font-semibold ${
                budgetPercentage >= 100
                  ? "text-red-600"
                  : "text-emerald-600"
              }`}
            >
              {formatRupiah(sisaBudget)}
            </span>
          </div>

        </section>

        {/* ================================
            BUDGET KATEGORI
        ================================= */}

        <section className="mt-6">

          <div className="mb-4 flex items-center justify-between">

            <h2 className="text-lg font-bold">
              Budget Kategori
            </h2>

            <Link
              href="/budget"
              className="text-sm font-semibold text-emerald-600"
            >
              Lihat semua
            </Link>

          </div>

          {loading ? (
            <div className="rounded-2xl bg-white p-5 text-center text-sm text-slate-400 ring-1 ring-slate-200">
              Memuat budget...
            </div>
          ) : budgetDisplay.length === 0 ? (
            <div className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200">
              <Wallet
                size={28}
                className="mx-auto text-slate-300"
              />

              <p className="mt-3 font-semibold">
                Belum ada budget
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Tambahkan budget untuk mengatur pengeluaranmu.
              </p>

              <Link
                href="/budget"
                className="mt-4 inline-flex rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-white"
              >
                Tambah Budget
              </Link>
            </div>
          ) : (
            <div className="space-y-3">

              {budgetDisplay.map((budget) => {
                const Icon = budget.icon;

                return (
                  <div
                    key={budget.id}
                    className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200"
                  >

                    <div className="flex items-center gap-3">

                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                        <Icon size={19} />
                      </div>

                      <div className="min-w-0 flex-1">

                        <div className="flex items-center justify-between gap-3">

                          <p className="font-semibold">
                            {budget.name}
                          </p>

                          <p className="text-xs text-slate-500">
                            {formatRupiah(budget.used)} /{" "}
                            {formatRupiah(budget.limit)}
                          </p>

                        </div>

                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">

                          <div
                            className={`h-full rounded-full ${
                              budget.percent >= 100
                                ? "bg-red-500"
                                : budget.percent >= 90
                                ? "bg-yellow-500"
                                : "bg-emerald-500"
                            }`}
                            style={{
                              width: `${budget.percent}%`,
                            }}
                          />

                        </div>

                      </div>

                      <span
                        className={`text-sm font-bold ${
                          budget.percent >= 100
                            ? "text-red-500"
                            : budget.percent >= 90
                            ? "text-yellow-500"
                            : "text-emerald-600"
                        }`}
                      >
                        {budget.percent}%
                      </span>

                    </div>

                  </div>
                );
              })}

            </div>
          )}

        </section>

        {/* ================================
            TRANSAKSI TERAKHIR
        ================================= */}

        <section className="mt-6">

          <div className="mb-4 flex items-center justify-between">

            <h2 className="text-lg font-bold">
              Transaksi Terakhir
            </h2>

            <Link
              href="/transaksi"
              className="text-sm font-semibold text-emerald-600"
            >
              Lihat semua
            </Link>

          </div>

          {loading ? (
            <div className="rounded-3xl bg-white p-6 text-center text-sm text-slate-400 ring-1 ring-slate-200">
              Memuat transaksi...
            </div>
          ) : latestTransactions.length === 0 ? (
            <div className="rounded-3xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">

              <Receipt
                size={32}
                className="mx-auto text-slate-300"
              />

              <p className="mt-3 font-semibold">
                Belum ada transaksi
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Transaksi yang kamu tambahkan akan muncul di sini.
              </p>

              <Link
                href="/transaksi"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 font-semibold text-white shadow-lg shadow-emerald-500/20"
              >
                <Plus size={18} />
                Tambah Transaksi
              </Link>

            </div>
          ) : (
            <div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200">

              {latestTransactions.map(
                (transaction, index) => {
                  const Icon =
                    getTransactionIcon(transaction);

                  const isIncome =
                    transaction.type === "income";

                  return (
                    <div
                      key={transaction.id}
                      className={`flex items-center gap-3 p-4 ${
                        index !==
                        latestTransactions.length - 1
                          ? "border-b border-slate-100"
                          : ""
                      }`}
                    >

                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
                        <Icon size={19} />
                      </div>

                      <div className="min-w-0 flex-1">

                        <p className="truncate font-semibold">
                          {getTransactionName(
                            transaction
                          )}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {getTransactionCategory(
                            transaction
                          )}
                        </p>

                      </div>

                      <p
                        className={`text-sm font-bold ${
                          isIncome
                            ? "text-emerald-600"
                            : "text-red-500"
                        }`}
                      >
                        {isIncome ? "+" : "-"}
                        {formatRupiah(
                          transaction.amount
                        )}
                      </p>

                      <MoreHorizontal
                        size={18}
                        className="shrink-0 text-slate-400"
                      />

                    </div>
                  );
                }
              )}

            </div>
          )}

        </section>

      </div>

      {/* ================================
          TOMBOL TAMBAH
      ================================= */}

      <Link
        href="/transaksi"
        className="fixed bottom-24 right-5 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xl shadow-emerald-500/30 transition hover:bg-emerald-600 sm:right-8"
      >
        <Plus size={26} />
      </Link>

      {/* ================================
          BOTTOM NAV
      ================================= */}

      <BottomNav active="beranda" />

    </main>
  );
}

function SummaryCard({
  title,
  value,
  icon: Icon,
  type,
}: {
  title: string;
  value: string;
  icon: React.ElementType;
  type: "income" | "expense" | "budget";
}) {
  const styles = {
    income: "bg-emerald-50 text-emerald-600",
    expense: "bg-red-50 text-red-500",
    budget: "bg-blue-50 text-blue-600",
  };

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">

      <div
        className={`mb-3 flex h-9 w-9 items-center justify-center rounded-xl ${styles[type]}`}
      >
        <Icon size={17} />
      </div>

      <p className="text-xs text-slate-500">
        {title}
      </p>

      <p className="mt-1 text-sm font-bold sm:text-base">
        {value}
      </p>

    </div>
  );
}