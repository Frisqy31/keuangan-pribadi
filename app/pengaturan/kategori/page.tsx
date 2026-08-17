"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import BottomNav from "../../components/BottomNav";
import { createClient } from "@/lib/supabase/client";

import {
  ArrowLeft,
  Car,
  Check,
  ChevronRight,
  Gamepad2,
  Heart,
  Pencil,
  Plus,
  Receipt,
  ShoppingBag,
  Trash2,
  Utensils,
  Wallet,
  X,
} from "lucide-react";

type Category = {
  id: string;
  name: string;
  icon: string | null;
};

const ICONS = [
  {
    name: "utensils",
    label: "Makanan",
    icon: Utensils,
  },
  {
    name: "shopping-bag",
    label: "Belanja",
    icon: ShoppingBag,
  },
  {
    name: "car",
    label: "Transportasi",
    icon: Car,
  },
  {
    name: "gamepad",
    label: "Hiburan",
    icon: Gamepad2,
  },
  {
    name: "heart",
    label: "Kesehatan",
    icon: Heart,
  },
  {
    name: "receipt",
    label: "Tagihan",
    icon: Receipt,
  },
  {
    name: "wallet",
    label: "Lainnya",
    icon: Wallet,
  },
];

function getIcon(iconName: string | null) {
  const found = ICONS.find((item) => item.name === iconName);

  return found?.icon ?? Wallet;
}

export default function KelolaKategoriPage() {
  const supabase = createClient();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);

  const [editingCategory, setEditingCategory] =
    useState<Category | null>(null);

  const [name, setName] = useState("");
  const [selectedIcon, setSelectedIcon] =
    useState("wallet");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadCategories() {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("categories")
      .select("id, name, icon")
      .order("name", { ascending: true });

    if (error) {
      console.error(error);
      setError("Gagal memuat kategori.");
      setCategories([]);
    } else {
      setCategories(data ?? []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadCategories();
  }, []);

  function openAddModal() {
    setEditingCategory(null);
    setName("");
    setSelectedIcon("wallet");
    setError("");
    setShowModal(true);
  }

  function openEditModal(category: Category) {
    setEditingCategory(category);
    setName(category.name);
    setSelectedIcon(category.icon ?? "wallet");
    setError("");
    setShowModal(true);
  }

  function closeModal() {
    if (saving) return;

    setShowModal(false);
    setEditingCategory(null);
    setName("");
    setSelectedIcon("wallet");
    setError("");
  }

  async function saveCategory() {
    const cleanName = name.trim();

    if (!cleanName) {
      setError("Nama kategori wajib diisi.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      if (editingCategory) {
        const { error } = await supabase
          .from("categories")
          .update({
            name: cleanName,
            icon: selectedIcon,
          })
          .eq("id", editingCategory.id);

        if (error) {
          throw error;
        }
      } else {
        const { error } = await supabase
          .from("categories")
          .insert({
            name: cleanName,
            icon: selectedIcon,
          });

        if (error) {
          throw error;
        }
      }

      await loadCategories();
      closeModal();
    } catch (err) {
      console.error(err);
      setError("Gagal menyimpan kategori.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteCategory(category: Category) {
    const confirmed = window.confirm(
      `Hapus kategori "${category.name}"?`
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", category.id);

    if (error) {
      console.error(error);

      window.alert(
        "Kategori tidak dapat dihapus. Mungkin kategori ini masih digunakan oleh transaksi atau budget."
      );

      return;
    }

    await loadCategories();
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto min-h-screen max-w-3xl px-4 pb-28 pt-6 sm:px-6">

        {/* HEADER */}
        <header className="mb-6 flex items-center gap-4">
          <Link
            href="/pengaturan"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50"
          >
            <ArrowLeft size={20} />
          </Link>

          <div className="min-w-0 flex-1">
            <p className="text-sm text-slate-500">
              Pengaturan keuangan
            </p>

            <h1 className="text-2xl font-bold">
              Kelola Kategori
            </h1>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-500/25 transition hover:bg-emerald-600"
          >
            <Plus size={23} />
          </button>
        </header>

        {/* INFO */}
        <section className="mb-6 rounded-2xl bg-blue-50 p-4 ring-1 ring-blue-100">
          <p className="font-semibold text-blue-900">
            Kategori transaksi
          </p>

          <p className="mt-1 text-sm leading-5 text-blue-700">
            Kelola kategori yang digunakan untuk mencatat
            pemasukan, pengeluaran, dan budget.
          </p>
        </section>

        {/* ERROR */}
        {error && !showModal && (
          <div className="mb-5 rounded-2xl bg-red-50 p-4 text-sm text-red-600 ring-1 ring-red-100">
            {error}
          </div>
        )}

        {/* LIST */}
        <section>
          <div className="mb-4 flex items-end justify-between">
            <div>
              <h2 className="text-lg font-bold">
                Daftar Kategori
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {categories.length} kategori
              </p>
            </div>
          </div>

          {loading ? (
            <div className="rounded-3xl bg-white p-10 text-center shadow-sm ring-1 ring-slate-200">
              <p className="text-sm text-slate-500">
                Memuat kategori...
              </p>
            </div>
          ) : categories.length === 0 ? (
            <div className="rounded-3xl bg-white p-10 text-center shadow-sm ring-1 ring-slate-200">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-300">
                <Wallet size={30} />
              </div>

              <h3 className="mt-4 font-bold">
                Belum ada kategori
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Tambahkan kategori untuk mulai mengatur
                transaksi kamu.
              </p>

              <button
                type="button"
                onClick={openAddModal}
                className="mt-5 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-600"
              >
                Tambah Kategori
              </button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200">
              {categories.map((category, index) => {
                const Icon = getIcon(category.icon);

                return (
                  <div key={category.id}>
                    <div className="flex items-center gap-4 p-4 sm:p-5">

                      {/* ICON */}
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
                        <Icon size={22} />
                      </div>

                      {/* NAME */}
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">
                          {category.name}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          Kategori transaksi
                        </p>
                      </div>

                      {/* EDIT */}
                      <button
                        type="button"
                        onClick={() =>
                          openEditModal(category)
                        }
                        className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-emerald-600"
                        title="Edit kategori"
                      >
                        <Pencil size={17} />
                      </button>

                      {/* DELETE */}
                      <button
                        type="button"
                        onClick={() =>
                          deleteCategory(category)
                        }
                        className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-red-50 hover:text-red-500"
                        title="Hapus kategori"
                      >
                        <Trash2 size={17} />
                      </button>

                      <ChevronRight
                        size={17}
                        className="text-slate-300"
                      />
                    </div>

                    {index < categories.length - 1 && (
                      <div className="ml-20 border-t border-slate-100" />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* ADD / EDIT MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-sm sm:items-center sm:p-4">

          <div className="w-full max-w-lg rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">

            {/* MODAL HEADER */}
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5">
              <div>
                <h2 className="text-xl font-bold">
                  {editingCategory
                    ? "Edit Kategori"
                    : "Tambah Kategori"}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {editingCategory
                    ? "Ubah informasi kategori"
                    : "Buat kategori transaksi baru"}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200"
              >
                <X size={20} />
              </button>
            </div>

            <div className="max-h-[75vh] overflow-y-auto px-5 py-5">

              {/* NAMA */}
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">
                  Nama Kategori
                </span>

                <input
                  type="text"
                  value={name}
                  onChange={(event) =>
                    setName(event.target.value)
                  }
                  placeholder="Contoh: Makanan"
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                  autoFocus
                />
              </label>

              {/* ICON */}
              <div className="mt-5">
                <p className="mb-3 text-sm font-medium text-slate-700">
                  Pilih Ikon
                </p>

                <div className="grid grid-cols-4 gap-3 sm:grid-cols-7">
                  {ICONS.map((item) => {
                    const Icon = item.icon;
                    const selected =
                      selectedIcon === item.name;

                    return (
                      <button
                        key={item.name}
                        type="button"
                        onClick={() =>
                          setSelectedIcon(item.name)
                        }
                        className={`relative flex flex-col items-center gap-2 rounded-2xl border p-3 transition ${
                          selected
                            ? "border-emerald-500 bg-emerald-50 text-emerald-600 ring-2 ring-emerald-500/10"
                            : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                        }`}
                      >
                        <Icon size={22} />

                        <span className="text-[10px] font-medium">
                          {item.label}
                        </span>

                        {selected && (
                          <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white">
                            <Check size={12} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* MODAL ERROR */}
              {error && (
                <div className="mt-5 rounded-2xl bg-red-50 p-3 text-sm text-red-600 ring-1 ring-red-100">
                  {error}
                </div>
              )}

              {/* BUTTON */}
              <button
                type="button"
                onClick={saveCategory}
                disabled={saving}
                className="mt-6 flex w-full items-center justify-center rounded-2xl bg-emerald-500 px-5 py-4 font-semibold text-white shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving
                  ? "Menyimpan..."
                  : editingCategory
                  ? "Simpan Perubahan"
                  : "Tambah Kategori"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM NAV */}
      <BottomNav active="pengaturan" />
    </main>
  );
}