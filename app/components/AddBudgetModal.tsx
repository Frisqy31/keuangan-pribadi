"use client";

import { useEffect, useState } from "react";
import { X, ChevronDown } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Category = {
  id: string;
  name: string;
  icon: string | null;
};

type AddBudgetModalProps = {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
};

export default function AddBudgetModal({
  open,
  onClose,
  onSuccess,
}: AddBudgetModalProps) {
  const supabase = createClient();

  const [categories, setCategories] =
    useState<Category[]>([]);

  const [categoryId, setCategoryId] =
    useState("");

  const [amount, setAmount] =
    useState("");

  const [loadingCategories, setLoadingCategories] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  /* =====================================================
     AMBIL KATEGORI
  ===================================================== */

  useEffect(() => {
    if (!open) return;

    loadCategories();
  }, [open]);

  async function loadCategories() {
    setLoadingCategories(true);
    setError("");

    const {
      data,
      error: categoryError,
    } = await supabase
      .from("categories")
      .select("id, name, icon")
      .order("name");

    if (categoryError) {
      console.error(categoryError);
      setError("Gagal mengambil kategori.");
    } else {
      setCategories(data ?? []);
    }

    setLoadingCategories(false);
  }

  /* =====================================================
     FORMAT NOMINAL
  ===================================================== */

  function handleAmountChange(
    value: string
  ) {
    const numberOnly = value.replace(
      /\D/g,
      ""
    );

    setAmount(numberOnly);
  }

  function displayAmount() {
    if (!amount) return "Rp 0";

    return new Intl.NumberFormat(
      "id-ID"
    ).format(Number(amount));
  }

  /* =====================================================
     SIMPAN BUDGET
  ===================================================== */

  async function handleSubmit(
    event: React.FormEvent
  ) {
    event.preventDefault();

    setError("");

    if (!categoryId) {
      setError(
        "Silakan pilih kategori terlebih dahulu."
      );
      return;
    }

    if (!amount || Number(amount) <= 0) {
      setError(
        "Nominal budget harus lebih dari Rp0."
      );
      return;
    }

    setSaving(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setError(
          "Sesi login tidak ditemukan."
        );
        setSaving(false);
        return;
      }

      const now = new Date();

      const month = `${now.getFullYear()}-${String(
        now.getMonth() + 1
      ).padStart(2, "0")}-01`;

      /* ===============================================
         CEK BUDGET SUDAH ADA
      =============================================== */

      const {
        data: existingBudget,
      } = await supabase
        .from("budgets")
        .select("id")
        .eq("user_id", user.id)
        .eq("category_id", categoryId)
        .eq("month", month)
        .maybeSingle();

      if (existingBudget) {
        setError(
          "Budget kategori ini sudah ada untuk bulan ini."
        );
        setSaving(false);
        return;
      }

      /* ===============================================
         INSERT BUDGET
      =============================================== */

      const { error: insertError } =
        await supabase
          .from("budgets")
          .insert({
            user_id: user.id,
            category_id: categoryId,
            amount: Number(amount),
            month,
          });

      if (insertError) {
        console.error(
          "Insert budget error:",
          insertError
        );

        setError(
          "Gagal menyimpan budget."
        );
        setSaving(false);
        return;
      }

      /* ===============================================
         BERHASIL
      =============================================== */

      setCategoryId("");
      setAmount("");
      setError("");

      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);

      setError(
        "Terjadi kesalahan saat menyimpan budget."
      );
    } finally {
      setSaving(false);
    }
  }

  /* =====================================================
     MODAL TIDAK DITAMPILKAN
  ===================================================== */

  if (!open) return null;

  /* =====================================================
     TAMPILAN
  ===================================================== */

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-sm">

      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">

        {/* HEADER */}

        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Tambah Budget
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Atur batas pengeluaranmu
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

        {/* FORM */}

        <form
          onSubmit={handleSubmit}
          className="space-y-5 px-6 py-6"
        >

          {/* KATEGORI */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Kategori
            </label>

            <div className="relative">
              <select
                value={categoryId}
                onChange={(event) =>
                  setCategoryId(
                    event.target.value
                  )
                }
                disabled={
                  loadingCategories ||
                  saving
                }
                className="w-full appearance-none rounded-2xl border-0 bg-white px-4 py-3 pr-10 text-sm text-slate-700 outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">
                  {loadingCategories
                    ? "Memuat kategori..."
                    : "Pilih kategori"}
                </option>

                {categories.map(
                  (category) => (
                    <option
                      key={category.id}
                      value={category.id}
                    >
                      {category.name}
                    </option>
                  )
                )}
              </select>

              <ChevronDown
                size={18}
                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
            </div>
          </div>

          {/* NOMINAL */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Nominal Budget
            </label>

            <div className="rounded-2xl bg-white px-4 py-3 ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-emerald-500">
              <div className="flex items-center">
                <span className="mr-2 text-sm text-slate-400">
                  Rp
                </span>

                <input
                  type="text"
                  inputMode="numeric"
                  value={
                    amount
                      ? displayAmount().replace(
                          /^Rp\s?/,
                          ""
                        )
                      : ""
                  }
                  onChange={(event) =>
                    handleAmountChange(
                      event.target.value
                    )
                  }
                  disabled={saving}
                  placeholder="0"
                  className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
                />
              </div>
            </div>
          </div>

          {/* PERIODE */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Periode
            </label>

            <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 ring-1 ring-slate-200">
              {new Intl.DateTimeFormat(
                "id-ID",
                {
                  month: "long",
                  year: "numeric",
                }
              ).format(new Date())}
            </div>
          </div>

          {/* ERROR */}

          {error && (
            <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600 ring-1 ring-red-100">
              {error}
            </div>
          )}

          {/* BUTTON */}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-2xl bg-emerald-500 px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving
              ? "Menyimpan..."
              : "Simpan Budget"}
          </button>
        </form>
      </div>
    </div>
  );
}