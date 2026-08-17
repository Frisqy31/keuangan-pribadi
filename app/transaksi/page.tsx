"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeft,
  CalendarDays,
  Car,
  ChevronDown,
  MoreHorizontal,
  Plus,
  Search,
  ShoppingBag,
  Utensils,
  Wallet,
  Gamepad2,
  Receipt,
  Heart,
  BookOpen,
} from "lucide-react";
import Link from "next/link";
import BottomNav from "../components/BottomNav";
import AddTransactionModal from "../components/AddTransactionModal";
import { createClient } from "@/lib/supabase/client";

type Transaction = {
  id: string;
  type: "income" | "expense";
  amount: number;
  category_id: string;
  transaction_date: string;
  note: string | null;
  categories: {
    name: string;
    icon: string | null;
  } | null;
};

function formatRupiah(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function getCategoryIcon(category?: string | null) {
  switch (category) {
    case "Makanan":
      return Utensils;

    case "Transportasi":
      return Car;

    case "Belanja":
      return ShoppingBag;

    case "Hiburan":
      return Gamepad2;

    case "Tagihan":
      return Receipt;

    case "Kesehatan":
      return Heart;

    case "Pendidikan":
      return BookOpen;

    default:
      return Wallet;
  }
}

function formatTanggal(date: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(date + "T00:00:00"));
}

export default function TransactionsPage() {
async function handleDelete(transactionId: string) {
  const confirmed = window.confirm(
    "Apakah kamu yakin ingin menghapus transaksi ini?"
  );

  if (!confirmed) return;

  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", transactionId);

  if (error) {
    alert("Gagal menghapus transaksi: " + error.message);
    return;
  }

  setMenuTransactionId(null);

  await loadTransactions();
}
    const supabase = createClient();

    const [menuTransactionId, setMenuTransactionId] =
    useState<string | null>(null);

    const [transactions, setTransactions] =
    useState<Transaction[]>([]);

    const [showAddModal, setShowAddModal] =
    useState(false);

    const [editTransaction, setEditTransaction] =
    useState<Transaction | null>(null);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [search, setSearch] = useState("");

    const [filter, setFilter] =
    useState<"all" | "income" | "expense">("all");

    const [selectedCategory, setSelectedCategory] = useState("all");

  useEffect(() => {
    loadTransactions();
  }, []);

  async function loadTransactions() {
    setLoading(true);
    setError("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError("Kamu belum login.");
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("transactions")
        .select(
        `
        id,
        type,
        amount,
        category_id,
        transaction_date,
        note,
        categories (
            name,
            icon
        )
        `
        )
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
      setError(error.message);
      setLoading(false);
      return;
    }

    setTransactions((data ?? []) as unknown as Transaction[]);
    setLoading(false);
  }

  const categoryOptions = useMemo(() => {
    const names = transactions
      .map((transaction) => transaction.categories?.name)
      .filter((name): name is string => Boolean(name));

    return Array.from(new Set(names)).sort((a, b) =>
      a.localeCompare(b, "id")
    );
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      const matchesFilter =
        filter === "all" || transaction.type === filter;

      const categoryName =
        transaction.categories?.name?.toLowerCase() ?? "";

      const note =
        transaction.note?.toLowerCase() ?? "";

      const searchText = search.toLowerCase();

      const matchesSearch =
        note.includes(searchText) ||
        categoryName.includes(searchText);

      const matchesCategory =
        selectedCategory === "all" ||
        transaction.categories?.name === selectedCategory;

      return (
        matchesFilter &&
        matchesSearch &&
        matchesCategory
      );
    });
  }, [transactions, filter, search, selectedCategory]);

  const totalIncome = transactions
    .filter((transaction) => transaction.type === "income")
    .reduce((total, transaction) => total + Number(transaction.amount), 0);

  const totalExpense = transactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((total, transaction) => total + Number(transaction.amount), 0);

  const groupedTransactions = useMemo(() => {
    const groups: Record<string, Transaction[]> = {};

    filteredTransactions.forEach((transaction) => {
      if (!groups[transaction.transaction_date]) {
        groups[transaction.transaction_date] = [];
      }

      groups[transaction.transaction_date].push(transaction);
    });

    return Object.entries(groups);
  }, [filteredTransactions]);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto min-h-screen max-w-3xl px-4 pb-28 pt-6 sm:px-6">

        {/* Header */}
        <header className="mb-6 flex items-center gap-4">
          <Link
            href="/"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-slate-200"
          >
            <ArrowLeft size={20} />
          </Link>

          <div>
            <p className="text-sm text-slate-500">
              Catatan keuangan
            </p>

            <h1 className="text-2xl font-bold">
              Transaksi
            </h1>
          </div>
        </header>

        {/* Ringkasan */}
        <section className="grid grid-cols-2 gap-3">

          {/* Pemasukan */}
          <div className="rounded-2xl bg-emerald-50 p-4 ring-1 ring-emerald-100">
            <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-emerald-600">
              <ArrowDownLeft size={18} />
            </div>

            <p className="text-xs text-slate-500">
              Pemasukan
            </p>

            <p className="mt-1 text-lg font-bold text-emerald-600">
              {formatRupiah(totalIncome)}
            </p>
          </div>

          {/* Pengeluaran */}
          <div className="rounded-2xl bg-red-50 p-4 ring-1 ring-red-100">
            <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-red-500">
              <ArrowUpRight size={18} />
            </div>

            <p className="text-xs text-slate-500">
              Pengeluaran
            </p>

            <p className="mt-1 text-lg font-bold text-red-500">
              {formatRupiah(totalExpense)}
            </p>
          </div>

        </section>

        {/* Search */}
        <section className="mt-5 flex gap-2">
          <div className="flex flex-1 items-center gap-3 rounded-2xl bg-white px-4 py-3 ring-1 ring-slate-200">
            <Search size={19} className="text-slate-400" />

            <input
              type="text"
              placeholder="Cari transaksi..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
            />
          </div>

          <button className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-slate-600 ring-1 ring-slate-200">
            <CalendarDays size={19} />
          </button>
        </section>

        {/* Filter */}
        <section className="mt-4 flex gap-2 overflow-x-auto pb-1">

          <button
            onClick={() => setFilter("all")}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${
              filter === "all"
                ? "bg-emerald-500 text-white"
                : "bg-white text-slate-500 ring-1 ring-slate-200"
            }`}
          >
            Semua
          </button>

          <button
            onClick={() => setFilter("income")}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium ${
              filter === "income"
                ? "bg-emerald-500 text-white"
                : "bg-white text-slate-500 ring-1 ring-slate-200"
            }`}
          >
            Pemasukan
          </button>

          <button
            onClick={() => setFilter("expense")}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium ${
              filter === "expense"
                ? "bg-emerald-500 text-white"
                : "bg-white text-slate-500 ring-1 ring-slate-200"
            }`}
          >
            Pengeluaran
          </button>

          <div className="relative shrink-0">
            <select
              value={selectedCategory}
              onChange={(event) =>
                setSelectedCategory(event.target.value)
              }
              className={`appearance-none rounded-full py-2 pl-4 pr-9 text-sm font-medium outline-none ${
                selectedCategory !== "all"
                  ? "bg-emerald-500 text-white"
                  : "bg-white text-slate-500 ring-1 ring-slate-200"
              }`}
              aria-label="Filter kategori"
            >
              <option value="all">Kategori</option>

              {categoryOptions.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>

            <ChevronDown
              size={15}
              className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 ${
                selectedCategory !== "all"
                  ? "text-white"
                  : "text-slate-500"
              }`}
            />
          </div>

        </section>

        {/* Transaction list */}
        <section className="mt-6">

          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-bold">
                Riwayat Transaksi
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Data dari Supabase
              </p>
            </div>

            <span className="text-sm text-slate-400">
              {filteredTransactions.length} transaksi
            </span>
          </div>

          {/* Loading */}
          {loading && (
            <div className="rounded-3xl bg-white p-8 text-center text-sm text-slate-500 ring-1 ring-slate-200">
              Memuat transaksi...
            </div>
          )}

          {/* Error */}
          {!loading && error && (
            <div className="rounded-3xl bg-red-50 p-6 text-center text-sm text-red-600 ring-1 ring-red-100">
              {error}
            </div>
          )}

          {/* Empty */}
          {!loading &&
            !error &&
            filteredTransactions.length === 0 && (
              <div className="rounded-3xl bg-white p-10 text-center ring-1 ring-slate-200">
                <Wallet
                  size={40}
                  className="mx-auto text-slate-300"
                />

                <p className="mt-4 font-semibold">
                  Belum ada transaksi
                </p>

                <p className="mt-1 text-sm text-slate-400">
                  Transaksi yang kamu tambahkan akan muncul di sini.
                </p>
              </div>
            )}

          {/* Groups */}
          {!loading &&
            !error &&
            groupedTransactions.length > 0 && (
              <div className="space-y-5">

                {groupedTransactions.map(
                  ([date, items]) => (
                    <div key={date}>

                      <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
                        {formatTanggal(date)}
                      </p>

                      <div className="rounded-3xl bg-white shadow-sm ring-1 ring-slate-200">

                        {items.map(
                          (transaction, index) => {
                            const Icon =
                              getCategoryIcon(
                                transaction.categories?.name
                              );

                            const isIncome =
                              transaction.type === "income";

                            return (
                              <div
                                key={transaction.id}
                                className={`flex items-center gap-3 p-4 ${
                                  index !==
                                  items.length - 1
                                    ? "border-b border-slate-100"
                                    : ""
                                }`}
                              >

                                <div
                                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                                    isIncome
                                      ? "bg-emerald-50 text-emerald-600"
                                      : "bg-slate-100 text-slate-600"
                                  }`}
                                >
                                  <Icon size={19} />
                                </div>

                                <div className="min-w-0 flex-1">

                                  <p className="truncate font-semibold">
                                    {transaction.note ||
                                      transaction.categories?.name ||
                                      "Transaksi"}
                                  </p>

                                  <p className="mt-1 text-xs text-slate-500">
                                    {transaction.categories?.name ||
                                      (isIncome
                                        ? "Pemasukan"
                                        : "Pengeluaran")}
                                  </p>

                                </div>

                                <div className="text-right">

                                  <p
                                    className={`text-sm font-bold ${
                                      isIncome
                                        ? "text-emerald-600"
                                        : "text-red-500"
                                    }`}
                                  >
                                    {isIncome ? "+" : "-"}
                                    {formatRupiah(
                                      Number(
                                        transaction.amount
                                      )
                                    )}
                                  </p>

                                </div>

                                <div className="relative">
                                <button
                                    onClick={() =>
                                    setMenuTransactionId(
                                        menuTransactionId === transaction.id
                                        ? null
                                        : transaction.id
                                    )
                                    }
                                    className="text-slate-400"
                                >
                                    <MoreHorizontal size={19} />
                                </button>

                                {menuTransactionId === transaction.id && (
                                    <div className="absolute right-0 top-full z-50 mt-2 w-32 overflow-hidden rounded-xl bg-white shadow-xl ring-1 ring-slate-200">

                                    <button
                                        onClick={() => {
                                        setEditTransaction(transaction);
                                        setMenuTransactionId(null);
                                        setShowAddModal(true);
                                        }}
                                        className="w-full px-4 py-3 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
                                    >
                                        ✏️ Edit
                                    </button>

                                    <button
                                        onClick={() => handleDelete(transaction.id)}
                                        className="w-full px-4 py-3 text-left text-sm font-medium text-red-500 hover:bg-red-50"
                                    >
                                        🗑️ Hapus
                                    </button>

                                    </div>
                                )}
                                </div>

                              </div>
                            );
                          }
                        )}

                      </div>
                    </div>
                  )
                )}

              </div>
            )}

        </section>
      </div>

      {/* Tambah transaksi */}
        <button
        onClick={() => setShowAddModal(true)}
        className="fixed bottom-24 right-5 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xl shadow-emerald-500/30 transition hover:bg-emerald-600 sm:right-8"
        >
        <Plus size={26} />
        </button>

      <BottomNav active="transaksi" />
        <AddTransactionModal
        open={showAddModal}
        onClose={() => {
            setShowAddModal(false);
            setEditTransaction(null);
        }}
        onSuccess={loadTransactions}
        editTransaction={editTransaction}
        />
    </main>
  );
}