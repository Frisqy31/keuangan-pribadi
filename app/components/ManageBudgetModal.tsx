"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type ManageBudget = {
  id: string;
  category_id: string;
  amount: number;
  month: string;
  categories: {
    name: string;
    icon: string | null;
  };
};

type ManageBudgetModalProps = {
  open: boolean;
  budget: ManageBudget | null;
  onClose: () => void;
  onSuccess: () => void;
};

function formatRupiah(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function ManageBudgetModal({
  open,
  budget,
  onClose,
  onSuccess,
}: ManageBudgetModalProps) {
  const supabase = createClient();

  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] =
    useState(false);

  /* =====================================================
     ISI DATA SAAT MODAL DIBUKA
  ===================================================== */

  useEffect(() => {
    if (open && budget) {
      setAmount(String(budget.amount));
      setError("");
      setShowDeleteConfirm(false);
    }
  }, [open, budget]);

  if (!open || !budget) {
    return null;
  }

  const currentBudget = budget;

  /* =====================================================
     SIMPAN PERUBAHAN
  ===================================================== */

  async function handleSave() {
    setError("");

    const numericAmount = Number(
      amount.replace(/\D/g, "")
    );

    if (!numericAmount || numericAmount <= 0) {
      setError("Nominal budget harus lebih dari Rp0.");
      return;
    }

    try {
      setSaving(true);

      const { error: updateError } = await supabase
        .from("budgets")
        .update({
          amount: numericAmount,
        })
        .eq("id", currentBudget.id);

      if (updateError) {
        throw updateError;
      }

      onSuccess();
    } catch (err) {
      console.error("Gagal mengubah budget:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengubah budget."
      );
    } finally {
      setSaving(false);
    }
  }

  /* =====================================================
     HAPUS BUDGET
  ===================================================== */

  async function handleDelete() {
    setError("");

    try {
      setDeleting(true);

      const { error: deleteError } = await supabase
        .from("budgets")
        .delete()
        .eq("id", currentBudget.id);

      if (deleteError) {
        throw deleteError;
      }

      onSuccess();
    } catch (err) {
      console.error("Gagal menghapus budget:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Gagal menghapus budget."
      );
    } finally {
      setDeleting(false);
    }
  }

  /* =====================================================
     FORMAT INPUT NOMINAL
  ===================================================== */

  function handleAmountChange(
    value: string
  ) {
    const numericValue = value.replace(/\D/g, "");

    setAmount(numericValue);
  }

  const displayAmount = amount
    ? formatRupiah(Number(amount))
    : "";

  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-sm">

      {/* =================================================
          MODAL UTAMA
      ================================================= */}

      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">

        {/* HEADER */}

        <div className="flex items-start justify-between border-b border-slate-100 p-6">

          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Kelola Budget
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {budget.categories.name}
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

        {/* CONTENT */}

        <div className="p-6">

          {/* KATEGORI */}

          <div className="mb-5">

            <label className="text-sm font-medium text-slate-700">
              Kategori
            </label>

            <div className="mt-2 rounded-2xl bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 ring-1 ring-slate-200">
              {budget.categories.name}
            </div>

          </div>

          {/* NOMINAL */}

          <div className="mb-5">

            <label className="text-sm font-medium text-slate-700">
              Nominal Budget
            </label>

            <div className="relative mt-2">

              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                Rp
              </span>

              <input
                type="text"
                inputMode="numeric"
                value={displayAmount}
                onChange={(e) =>
                  handleAmountChange(
                    e.target.value
                  )
                }
                placeholder="0"
                className="w-full rounded-2xl border-0 bg-white py-3 pl-11 pr-4 text-sm outline-none ring-1 ring-slate-200 transition focus:ring-2 focus:ring-emerald-500"
              />

            </div>

          </div>

          {/* PERIODE */}

          <div className="mb-5">

            <label className="text-sm font-medium text-slate-700">
              Periode
            </label>

            <div className="mt-2 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600 ring-1 ring-slate-200">
              {new Intl.DateTimeFormat(
                "id-ID",
                {
                  month: "long",
                  year: "numeric",
                }
              ).format(
                new Date(budget.month)
              )}
            </div>

          </div>

          {/* ERROR */}

          {error && (
            <div className="mb-5 rounded-2xl bg-red-50 p-4 text-sm text-red-600 ring-1 ring-red-100">
              {error}
            </div>
          )}

          {/* =================================================
              KONFIRMASI HAPUS
          ================================================= */}

          {showDeleteConfirm ? (

            <div className="rounded-2xl bg-red-50 p-4 ring-1 ring-red-100">

              <div className="flex gap-3">

                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-red-500">
                  <AlertTriangle size={20} />
                </div>

                <div>
                  <p className="font-semibold text-red-700">
                    Hapus budget ini?
                  </p>

                  <p className="mt-1 text-sm leading-5 text-red-600">
                    Budget{" "}
                    <strong>
                      {budget.categories.name}
                    </strong>{" "}
                    sebesar{" "}
                    <strong>
                      {formatRupiah(
                        budget.amount
                      )}
                    </strong>{" "}
                    akan dihapus.
                  </p>
                </div>

              </div>

              <div className="mt-4 flex gap-2">

                <button
                  type="button"
                  onClick={() =>
                    setShowDeleteConfirm(
                      false
                    )
                  }
                  disabled={deleting}
                  className="flex-1 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-600 ring-1 ring-slate-200"
                >
                  Batal
                </button>

                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="flex-1 rounded-xl bg-red-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-600 disabled:opacity-50"
                >
                  {deleting
                    ? "Menghapus..."
                    : "Ya, Hapus"}
                </button>

              </div>

            </div>

          ) : (

            /* =================================================
                TOMBOL NORMAL
            ================================================= */

            <div className="space-y-3">

              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="w-full rounded-2xl bg-emerald-500 px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-600 disabled:opacity-50"
              >
                {saving
                  ? "Menyimpan..."
                  : "Simpan Perubahan"}
              </button>

              <button
                type="button"
                onClick={() =>
                  setShowDeleteConfirm(
                    true
                  )
                }
                className="w-full rounded-2xl bg-red-50 px-4 py-3.5 text-sm font-semibold text-red-600 ring-1 ring-red-100 transition hover:bg-red-100"
              >
                Hapus Budget
              </button>

            </div>

          )}

        </div>

      </div>
    </div>
  );
}