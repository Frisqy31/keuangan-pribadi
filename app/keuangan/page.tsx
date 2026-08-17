"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowDownLeft,
  ArrowUpRight,
  PiggyBank,
  ShieldCheck,
  Target,
  X,
} from "lucide-react";
import BottomNav from "../components/BottomNav";
import { createClient } from "@/lib/supabase/client";

type FundType = "emergency" | "savings";

type Fund = {
  id: string;
  type: FundType;
  name: string;
  target_amount: number;
  balance: number;
};

type Transaction = {
  type: "income" | "expense";
  amount: number;
};

type Contribution = {
  amount: number;
  contribution_date: string;
};

type Goal = {
  id: string;
  month: string;
  target_amount: number;
};

type ModalState = {
  type: "deposit" | "withdraw";
  fund: Fund;
} | null;

function formatRupiah(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatInput(value: string) {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "";
  return new Intl.NumberFormat("id-ID").format(Number(digits));
}

function getMonthKey(date = new Date()) {
  return `${date.getFullYear()}-${String(
    date.getMonth() + 1
  ).padStart(2, "0")}-01`;
}

function formatMonth(month: string) {
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
  }).format(new Date(`${month}T00:00:00`));
}

export default function KeuanganPage() {
  const supabase = createClient();

  const [funds, setFunds] = useState<Fund[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [amount, setAmount] = useState("");
  const [goalInput, setGoalInput] = useState("");

  const [modal, setModal] = useState<ModalState>(null);
  const [showGoalModal, setShowGoalModal] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setError("Sesi login tidak ditemukan.");
        return;
      }

      // Pastikan dua pos utama tersedia.
      await supabase
        .from("funds")
        .upsert(
          [
            {
              user_id: user.id,
              type: "emergency",
              name: "Dana Darurat",
            },
            {
              user_id: user.id,
              type: "savings",
              name: "Tabungan",
            },
          ],
          {
            onConflict: "user_id,type",
            ignoreDuplicates: true,
          }
        );

      const [
        { data: fundData, error: fundError },
        { data: transactionData, error: transactionError },
        { data: contributionData, error: contributionError },
        { data: goalData, error: goalError },
      ] = await Promise.all([
        supabase
          .from("funds")
          .select("id, type, name, target_amount, balance")
          .eq("user_id", user.id)
          .order("type"),

        supabase
          .from("transactions")
          .select("type, amount")
          .eq("user_id", user.id),

        supabase
          .from("saving_contributions")
          .select("amount, contribution_date")
          .eq("user_id", user.id)
          .order("contribution_date", {
            ascending: false,
          }),

        supabase
          .from("monthly_saving_goals")
          .select("id, month, target_amount")
          .eq("user_id", user.id)
          .order("month", {
            ascending: false,
          }),
      ]);

      if (fundError) throw fundError;
      if (transactionError) throw transactionError;
      if (contributionError) throw contributionError;
      if (goalError) throw goalError;

      setFunds(
        (fundData ?? []).map((fund) => ({
          ...fund,
          target_amount: Number(fund.target_amount ?? 0),
          balance: Number(fund.balance ?? 0),
        }))
      );

      setTransactions(
        (transactionData ?? []).map((transaction) => ({
          type:
            transaction.type === "income"
              ? "income"
              : "expense",
          amount: Number(transaction.amount ?? 0),
        }))
      );

      setContributions(
        (contributionData ?? []).map((item) => ({
          amount: Number(item.amount ?? 0),
          contribution_date: item.contribution_date,
        }))
      );

      setGoals(
        (goalData ?? []).map((goal) => ({
          ...goal,
          target_amount: Number(goal.target_amount ?? 0),
        }))
      );
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memuat data keuangan."
      );
    } finally {
      setLoading(false);
    }
  }

  const totalBalance = useMemo(() => {
    return transactions.reduce((total, transaction) => {
      return transaction.type === "income"
        ? total + transaction.amount
        : total - transaction.amount;
    }, 0);
  }, [transactions]);

  const allocated = useMemo(() => {
    return funds.reduce(
      (total, fund) => total + fund.balance,
      0
    );
  }, [funds]);

  const available = totalBalance - allocated;

  const savings = funds.find(
    (fund) => fund.type === "savings"
  );

  const emergency = funds.find(
    (fund) => fund.type === "emergency"
  );

  const currentMonth = getMonthKey();

  const currentGoal = goals.find(
    (goal) => goal.month === currentMonth
  );

  const currentMonthSaved = contributions
    .filter(
      (item) =>
        item.contribution_date.slice(0, 7) ===
        currentMonth.slice(0, 7)
    )
    .reduce((total, item) => total + item.amount, 0);

  const currentTarget = currentGoal?.target_amount ?? 0;

  const currentProgress =
    currentTarget > 0
      ? Math.min(
          Math.round(
            (currentMonthSaved / currentTarget) * 100
          ),
          100
        )
      : 0;

  const currentRemaining = Math.max(
    currentTarget - currentMonthSaved,
    0
  );

  const history = useMemo(() => {
    const monthMap = new Map<
      string,
      {
        month: string;
        saved: number;
        target: number;
      }
    >();

    goals.forEach((goal) => {
      monthMap.set(goal.month, {
        month: goal.month,
        saved: 0,
        target: goal.target_amount,
      });
    });

    contributions.forEach((item) => {
      const month = `${item.contribution_date.slice(
        0,
        7
      )}-01`;

      const existing = monthMap.get(month);

      if (existing) {
        existing.saved += item.amount;
      } else {
        monthMap.set(month, {
          month,
          saved: item.amount,
          target: 0,
        });
      }
    });

    return Array.from(monthMap.values())
      .sort((a, b) => b.month.localeCompare(a.month))
      .map((item) => ({
        ...item,
        percent:
          item.target > 0
            ? Math.round(
                (item.saved / item.target) * 100
              )
            : 0,
      }));
  }, [goals, contributions]);

  function openFundModal(
    type: "deposit" | "withdraw",
    fund: Fund
  ) {
    setAmount("");
    setModal({ type, fund });
  }

  function closeFundModal() {
    setModal(null);
    setAmount("");
  }

  function showMessage(message: string) {
    setNotice(message);
  }

  async function handleFundSave() {
    if (!modal) return;

    setError("");
    setSaving(true);

    try {
      const numericAmount = Number(
        amount.replace(/\D/g, "")
      );

      if (!numericAmount || numericAmount <= 0) {
        showMessage("Masukkan nominal yang valid.");
        return;
      }

      if (
        modal.type === "deposit" &&
        numericAmount > available
      ) {
        showMessage(
          `Saldo tersedia hanya ${formatRupiah(
            Math.max(available, 0)
          )}.`
        );
        return;
      }

      if (
        modal.type === "withdraw" &&
        numericAmount > modal.fund.balance
      ) {
        showMessage(
          `Saldo ${modal.fund.name} hanya ${formatRupiah(
            modal.fund.balance
          )}.`
        );
        return;
      }

      const newBalance =
        modal.type === "deposit"
          ? modal.fund.balance + numericAmount
          : modal.fund.balance - numericAmount;

      const { error: updateError } = await supabase
        .from("funds")
        .update({
          balance: newBalance,
        })
        .eq("id", modal.fund.id);

      if (updateError) throw updateError;

      // Hanya setoran ke TABUNGAN yang masuk
      // ke riwayat target bulanan.
      if (modal.type === "deposit" &&
          modal.fund.type === "savings") {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          throw new Error("Sesi login tidak ditemukan.");
        }

        const { error: contributionError } =
          await supabase
            .from("saving_contributions")
            .insert({
              user_id: user.id,
              fund_id: modal.fund.id,
              amount: numericAmount,
              contribution_date:
                new Date().toLocaleDateString(
                  "en-CA"
                ),
            });

        if (contributionError) {
          throw contributionError;
        }
      }

      closeFundModal();
      await loadData();
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan perubahan."
      );
    } finally {
      setSaving(false);
    }
  }

  async function saveMonthlyGoal() {
    setError("");
    setSaving(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        throw new Error("Sesi login tidak ditemukan.");
      }

      const numericTarget = Number(
        goalInput.replace(/\D/g, "")
      );

      if (!numericTarget || numericTarget <= 0) {
        showMessage(
          "Masukkan target tabungan bulanan yang valid."
        );
        return;
      }

      const { error: goalError } = await supabase
        .from("monthly_saving_goals")
        .upsert(
          {
            user_id: user.id,
            month: currentMonth,
            target_amount: numericTarget,
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: "user_id,month",
          }
        );

      if (goalError) throw goalError;

      setShowGoalModal(false);
      setGoalInput("");
      await loadData();
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan target bulanan."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto min-h-screen max-w-5xl px-4 pb-28 pt-6 sm:px-6 lg:px-8">

        <header className="mb-6 flex items-center gap-4">
          <Link
            href="/"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-slate-200"
          >
            <ArrowLeft size={20} />
          </Link>

          <div>
            <p className="text-sm text-slate-500">
              Alokasi keuangan
            </p>

            <h1 className="text-2xl font-bold">
              Dana & Tabungan
            </h1>
          </div>
        </header>

        {error && (
          <div className="mb-5 rounded-2xl bg-red-50 p-4 text-sm text-red-600 ring-1 ring-red-100">
            {error}
          </div>
        )}

        {/* RINGKASAN */}
        <section className="rounded-3xl bg-emerald-500 p-6 text-white shadow-lg shadow-emerald-500/20">
          <p className="text-sm text-emerald-50">
            Total uang
          </p>

          <h2 className="mt-2 text-3xl font-bold">
            {loading
              ? "Memuat..."
              : formatRupiah(totalBalance)}
          </h2>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/10 p-4">
              <p className="text-xs text-emerald-50">
                Sudah dialokasikan
              </p>
              <p className="mt-1 font-bold">
                {formatRupiah(allocated)}
              </p>
            </div>

            <div className="rounded-2xl bg-white/10 p-4">
              <p className="text-xs text-emerald-50">
                Saldo tersedia
              </p>
              <p className="mt-1 font-bold">
                {formatRupiah(available)}
              </p>
            </div>
          </div>
        </section>

        {/* DANA DARURAT */}
        {emergency && (
          <section className="mt-6 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                <ShieldCheck size={23} />
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="font-bold">
                  Dana Darurat
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Simpan dana untuk kebutuhan yang benar-benar mendesak.
                </p>

                <p className="mt-5 text-xs text-slate-400">
                  Saldo
                </p>

                <p className="mt-1 text-2xl font-bold">
                  {formatRupiah(emergency.balance)}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      openFundModal(
                        "deposit",
                        emergency
                      )
                    }
                    className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3 text-sm font-semibold text-white"
                  >
                    <ArrowDownLeft size={17} />
                    Tambah Dana
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      openFundModal(
                        "withdraw",
                        emergency
                      )
                    }
                    className="flex items-center justify-center gap-2 rounded-2xl bg-slate-100 py-3 text-sm font-semibold text-slate-700"
                  >
                    <ArrowUpRight size={17} />
                    Tarik Dana
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* TABUNGAN */}
        {savings && (
          <section className="mt-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-purple-50 text-purple-600">
                <PiggyBank size={23} />
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="font-bold">
                  Tabungan
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Kumpulkan uang dan pantau kebiasaan menabung setiap bulan.
                </p>

                <p className="mt-5 text-xs text-slate-400">
                  Saldo Tabungan
                </p>

                <p className="mt-1 text-2xl font-bold">
                  {formatRupiah(savings.balance)}
                </p>

                {/* TARGET BULANAN - KHUSUS TABUNGAN */}
                <div className="mt-5 rounded-2xl bg-purple-50 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-purple-500">
                        Target Bulanan
                      </p>

                      <p className="mt-1 font-bold text-slate-900">
                        {currentTarget > 0
                          ? formatRupiah(currentTarget)
                          : "Belum diatur"}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setGoalInput(
                          currentTarget > 0
                            ? new Intl.NumberFormat(
                                "id-ID"
                              ).format(currentTarget)
                            : ""
                        );
                        setShowGoalModal(true);
                      }}
                      className="rounded-xl bg-white px-3 py-2 text-xs font-semibold text-purple-600 shadow-sm"
                    >
                      {currentGoal
                        ? "Ubah"
                        : "Atur Target"}
                    </button>
                  </div>

                  <div className="mt-4 flex items-end justify-between">
                    <div>
                      <p className="text-xs text-slate-500">
                        Ditabung bulan ini
                      </p>

                      <p className="mt-1 text-lg font-bold">
                        {formatRupiah(currentMonthSaved)}
                      </p>
                    </div>

                    <p className="text-sm font-bold text-purple-600">
                      {currentProgress}%
                    </p>
                  </div>

                  <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white">
                    <div
                      className="h-full rounded-full bg-purple-500 transition-all"
                      style={{
                        width: `${currentProgress}%`,
                      }}
                    />
                  </div>

                  <div className="mt-2 text-xs text-slate-500">
                    {currentTarget > 0
                      ? currentRemaining > 0
                        ? `Kurang ${formatRupiah(
                            currentRemaining
                          )}`
                        : "Target tercapai 🎉"
                      : "Atur target untuk mulai memantau progres."}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      openFundModal(
                        "deposit",
                        savings
                      )
                    }
                    className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3 text-sm font-semibold text-white"
                  >
                    <ArrowDownLeft size={17} />
                    Tambah Dana
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      openFundModal(
                        "withdraw",
                        savings
                      )
                    }
                    className="flex items-center justify-center gap-2 rounded-2xl bg-slate-100 py-3 text-sm font-semibold text-slate-700"
                  >
                    <ArrowUpRight size={17} />
                    Tarik Dana
                  </button>
                </div>
              </div>
            </div>

            {/* RIWAYAT BULANAN */}
            <div className="mt-6 border-t border-slate-100 pt-5">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="font-bold">
                    Riwayat Tabungan
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    Catatan jumlah yang ditabung setiap bulan.
                  </p>
                </div>
              </div>

              {history.length === 0 ? (
                <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">
                  Belum ada riwayat tabungan.
                </div>
              ) : (
                <div className="space-y-3">
                  {history.map((item) => (
                    <div
                      key={item.month}
                      className="rounded-2xl bg-slate-50 p-4"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold capitalize">
                            {formatMonth(item.month)}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            Ditabung{" "}
                            {formatRupiah(item.saved)}
                          </p>
                        </div>

                        {item.target > 0 && (
                          <p
                            className={`text-sm font-bold ${
                              item.percent >= 100
                                ? "text-emerald-600"
                                : "text-purple-600"
                            }`}
                          >
                            {item.percent}%
                          </p>
                        )}
                      </div>

                      {item.target > 0 && (
                        <>
                          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white">
                            <div
                              className="h-full rounded-full bg-purple-500"
                              style={{
                                width: `${Math.min(
                                  item.percent,
                                  100
                                )}%`,
                              }}
                            />
                          </div>

                          <p className="mt-2 text-xs text-slate-400">
                            Target{" "}
                            {formatRupiah(item.target)}
                          </p>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        <section className="mt-6 rounded-2xl bg-blue-50 p-4 ring-1 ring-blue-100">
          <div className="flex gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600">
              <Target size={19} />
            </div>

            <div>
              <p className="font-semibold text-blue-900">
                Cara kerja Tabungan
              </p>

              <p className="mt-1 text-sm leading-6 text-blue-700">
                Setiap kali kamu menambah dana ke Tabungan,
                jumlah tersebut dicatat sebagai tabungan bulan
                berjalan. Riwayat tiap bulan tetap tersimpan,
                sedangkan saldo Tabungan terus terakumulasi.
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* POPUP */}
      {notice && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-yellow-50 text-2xl">
              ⚠️
            </div>

            <h2 className="mt-4 text-lg font-bold">
              Perhatian
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              {notice}
            </p>

            <button
              type="button"
              onClick={() => setNotice("")}
              className="mt-5 w-full rounded-2xl bg-emerald-500 py-3 font-semibold text-white"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}

      {/* MODAL TARGET */}
      {showGoalModal && (
        <div className="fixed inset-0 z-[110] flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl">
            <div className="mb-6 flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-400">
                  Tabungan
                </p>

                <h2 className="mt-1 text-xl font-bold">
                  Target Bulanan
                </h2>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowGoalModal(false);
                  setGoalInput("");
                }}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500"
              >
                <X size={20} />
              </button>
            </div>

            <p className="text-sm leading-6 text-slate-500">
              Tentukan jumlah yang ingin kamu tabung bulan ini.
              Target dan pencapaian setiap bulan akan tersimpan
              di riwayat.
            </p>

            <label className="mt-5 block text-sm font-medium text-slate-600">
              Target bulan ini
            </label>

            <div className="mt-2 flex items-center rounded-2xl bg-slate-50 px-4 ring-1 ring-slate-200">
              <span className="text-sm text-slate-400">
                Rp
              </span>

              <input
                autoFocus
                inputMode="numeric"
                value={goalInput}
                onChange={(event) =>
                  setGoalInput(
                    formatInput(event.target.value)
                  )
                }
                placeholder="1.000.000"
                className="w-full bg-transparent px-3 py-4 outline-none"
              />
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={saveMonthlyGoal}
              className="mt-5 w-full rounded-2xl bg-purple-500 py-3.5 font-semibold text-white disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan Target"}
            </button>
          </div>
        </div>
      )}

      {/* MODAL DANA */}
      {modal && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl">
            <div className="mb-6 flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-400">
                  {modal.type === "deposit"
                    ? "Tambah dana"
                    : "Tarik dana"}
                </p>

                <h2 className="mt-1 text-xl font-bold">
                  {modal.fund.name}
                </h2>
              </div>

              <button
                type="button"
                onClick={closeFundModal}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500"
              >
                <X size={20} />
              </button>
            </div>

            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="text-xs text-slate-400">
                {modal.type === "deposit"
                  ? "Saldo tersedia"
                  : "Saldo saat ini"}
              </p>

              <p className="mt-1 font-bold">
                {formatRupiah(
                  modal.type === "deposit"
                    ? available
                    : modal.fund.balance
                )}
              </p>
            </div>

            <label className="mt-5 block text-sm font-medium text-slate-600">
              Nominal
            </label>

            <div className="mt-2 flex items-center rounded-2xl bg-slate-50 px-4 ring-1 ring-slate-200">
              <span className="text-sm text-slate-400">
                Rp
              </span>

              <input
                autoFocus
                inputMode="numeric"
                value={amount}
                onChange={(event) =>
                  setAmount(
                    formatInput(event.target.value)
                  )
                }
                placeholder="0"
                className="w-full bg-transparent px-3 py-4 outline-none"
              />
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={handleFundSave}
              className="mt-5 w-full rounded-2xl bg-emerald-500 py-3.5 font-semibold text-white disabled:opacity-60"
            >
              {saving
                ? "Menyimpan..."
                : modal.type === "deposit"
                ? "Tambah Dana"
                : "Tarik Dana"}
            </button>
          </div>
        </div>
      )}

      <BottomNav active="beranda" />
    </main>
  );
}