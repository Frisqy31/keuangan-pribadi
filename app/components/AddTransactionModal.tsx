"use client";

import { FormEvent, useEffect, useState } from "react";
import {
  X,
  ArrowDownLeft,
  ArrowUpRight,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Category = {
  id: string;
  name: string;
  icon: string | null;
  type: "income" | "expense" | "both";
};

type EditTransaction = {
  id: string;
  type: "income" | "expense";
  amount: number;
  category_id: string;
  transaction_date: string;
  note: string | null;
};

type AddTransactionModalProps = {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  editTransaction?: EditTransaction | null;
};
function formatNominalInput(value: string) {
  const number = value.replace(/\D/g, "");

  if (!number) return "";

  return new Intl.NumberFormat("id-ID").format(Number(number));
}
export default function AddTransactionModal({
  open,
  onClose,
  onSuccess,
  editTransaction,
}: AddTransactionModalProps) {
  const supabase = createClient();

  const [type, setType] = useState<"income" | "expense">("expense");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [date, setDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [note, setNote] = useState("");

  const [categories, setCategories] = useState<Category[]>([]);
  const filteredCategories = categories.filter(
  (category) =>
    category.type === type || category.type === "both"
);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
  if (editTransaction) {
    setType(editTransaction.type);
    setAmount(formatNominalInput(String(editTransaction.amount)));
    setCategoryId(editTransaction.category_id);
    setDate(editTransaction.transaction_date);
    setNote(editTransaction.note ?? "");
  }
}, [editTransaction]);

  useEffect(() => {
    if (open) {
      loadCategories();
    }
  }, [open]);

  async function loadCategories() {
    setLoadingCategories(true);
    setError("");

    const { data, error } = await supabase
    .from("categories")
    .select("id, name, icon, type")
      .order("name");

    if (error) {
      setError(error.message);
      setLoadingCategories(false);
      return;
    }

    setCategories(data ?? []);
    setLoadingCategories(false);
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");

    const numericAmount = Number(
      amount.replace(/\D/g, "")
    );

    if (!numericAmount || numericAmount <= 0) {
      setError("Masukkan nominal transaksi yang valid.");
      return;
    }

    if (!categoryId) {
      setError("Silakan pilih kategori.");
      return;
    }

    if (!date) {
      setError("Silakan pilih tanggal.");
      return;
    }

    setSaving(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError("Sesi login tidak ditemukan. Silakan login kembali.");
      setSaving(false);
      return;
    }

    let error;

    if (editTransaction) {
    const result = await supabase
        .from("transactions")
        .update({
        type,
        amount: numericAmount,
        category_id: categoryId,
        transaction_date: date,
        note: note.trim() || null,
        updated_at: new Date().toISOString(),
        })
        .eq("id", editTransaction.id)
        .eq("user_id", user.id);

    error = result.error;
    } else {
    const result = await supabase
        .from("transactions")
        .insert({
        user_id: user.id,
        type,
        amount: numericAmount,
        category_id: categoryId,
        transaction_date: date,
        note: note.trim() || null,
        });

    error = result.error;
    }

    if (error) {
      console.error(error);
      setError(error.message);
      setSaving(false);
      return;
    }

    setAmount("");
    setCategoryId("");
    setDate(new Date().toISOString().split("T")[0]);
    setNote("");
    setType("expense");

    setSaving(false);

    onSuccess();
    onClose();
  }

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 sm:items-center sm:p-4">

      <div className="w-full max-w-lg rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl">

        {/* Header */}
        <div className="mb-6 flex items-center justify-between">

          <div>
            <h2 className="text-xl font-bold text-slate-900">
                {editTransaction ? "Edit Transaksi" : "Tambah Transaksi"}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
                {editTransaction
                    ? "Ubah informasi transaksi"
                    : "Catat pemasukan atau pengeluaranmu"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200"
          >
            <X size={20} />
          </button>

        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Jenis transaksi */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Jenis Transaksi
            </label>

            <div className="grid grid-cols-2 gap-3">

              <button
                type="button"
                onClick={() => {
                    setType("income");
                    setCategoryId("");
                }}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                  type === "income"
                    ? "border-emerald-500 bg-emerald-50 text-emerald-600"
                    : "border-slate-200 bg-white text-slate-500"
                }`}
              >
                <ArrowDownLeft size={18} />
                Pemasukan
              </button>

              <button
                type="button"
                onClick={() => {
                    setType("expense");
                    setCategoryId("");
                }}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                  type === "expense"
                    ? "border-red-400 bg-red-50 text-red-500"
                    : "border-slate-200 bg-white text-slate-500"
                }`}
              >
                <ArrowUpRight size={18} />
                Pengeluaran
              </button>

            </div>
          </div>

          {/* Nominal */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Nominal
            </label>

            <div className="flex items-center rounded-xl border border-slate-200 bg-white px-4 focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/10">

              <span className="text-sm font-medium text-slate-400">
                Rp
              </span>

              <input
                type="text"
                inputMode="numeric"
                value={amount}
                onChange={(event) =>
                setAmount(formatNominalInput(event.target.value))
                }
                placeholder="0"
                className="w-full bg-transparent px-2 py-3 text-sm outline-none placeholder:text-slate-400"
              />

            </div>
          </div>

          {/* Kategori */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Kategori
            </label>

            <select
              value={categoryId}
              onChange={(event) =>
                setCategoryId(event.target.value)
              }
              disabled={loadingCategories}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
            >
              <option value="">
                {loadingCategories
                  ? "Memuat kategori..."
                  : "Pilih kategori"}
              </option>

              {filteredCategories.map((category) => (
                <option
                  key={category.id}
                  value={category.id}
                >
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          {/* Tanggal */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Tanggal
            </label>

            <input
              type="date"
              value={date}
              onChange={(event) =>
                setDate(event.target.value)
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
            />
          </div>

          {/* Catatan */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Catatan
            </label>

            <input
              type="text"
              value={note}
              onChange={(event) =>
                setNote(event.target.value)
              }
              placeholder="Contoh: Makan siang"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
            />
          </div>

          {/* Error */}
          {error && (
            <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 ring-1 ring-red-100">
              {error}
            </div>
          )}

          {/* Simpan */}
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-emerald-500 px-4 py-3.5 font-semibold text-white shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving
                ? "Menyimpan..."
                : editTransaction
                ? "Simpan Perubahan"
                : "Simpan Transaksi"}
          </button>

        </form>
      </div>
    </div>
  );
}