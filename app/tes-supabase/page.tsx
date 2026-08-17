"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function TesSupabase() {
  const [status, setStatus] = useState("Mengecek koneksi...");

  useEffect(() => {
    async function testConnection() {
      const supabase = createClient();

      const { error } = await supabase
        .from("transactions")
        .select("id")
        .limit(1);

      if (error) {
        setStatus(`Koneksi berjalan, tetapi tabel belum ada: ${error.message}`);
      } else {
        setStatus("🎉 Supabase berhasil terhubung!");
      }
    }

    testConnection();
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="rounded-3xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
        <h1 className="text-2xl font-bold">Tes Supabase</h1>

        <p className="mt-4 text-slate-600">
          {status}
        </p>
      </div>
    </main>
  );
}