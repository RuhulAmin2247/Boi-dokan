"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { parseCsv, toNumber } from "@/lib/csv";

const columns = ["title", "title_alt", "author", "publisher", "isbn", "category", "list_price", "sale_price", "stock", "shelf_no", "description"];

type Row = Record<string, string | number | null>;

const keyOf = (b: Row) =>
  [b.title, b.author, b.publisher].map((v) => String(v ?? "").trim().toLowerCase().normalize("NFC")).join("|");

export default function Import() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setLoggedIn(!!session));
    return () => data.subscription.unsubscribe();
  }, []);

  function template() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["\uFEFF" + columns.join(",") + "\n"], { type: "text/csv" }));
    link.download = "books-template.csv";
    link.click();
  }

  async function read(file?: File) {
    if (!file) return;
    const [header, ...lines] = parseCsv(await file.text());
    const names = (header ?? []).map((h) => h.trim().toLowerCase());
    if (!names.includes("title")) {
      setRows([]);
      setMessage("title column পাওয়া যায়নি। Template ব্যবহার করুন।");
      return;
    }
    const good: Row[] = [];
    const bad: string[] = [];
    lines.forEach((line, n) => {
      const row: Row = {};
      for (const column of columns) row[column] = (line[names.indexOf(column)] ?? "").trim() || null;
      for (const column of ["list_price", "sale_price", "stock"]) row[column] = toNumber(String(row[column] ?? ""));
      row.stock ??= 0;
      const problems = [];
      if (!row.title) problems.push("নাম নেই");
      for (const column of ["list_price", "sale_price", "stock"]) {
        const value = row[column];
        if (value !== null && !(Number(value) >= 0)) problems.push(`${column} ভুল`);
      }
      if (!Number.isInteger(row.stock)) problems.push("stock পূর্ণ সংখ্যা নয়");
      if (/e\+/i.test(String(row.isbn ?? ""))) problems.push("ISBN নষ্ট হয়ে গেছে");
      if (problems.length) bad.push(`Row ${n + 2}: ${problems.join(", ")}`);
      else good.push(row);
    });
    setRows(good);
    setErrors(bad);
    setMessage(`${good.length}টি বই ঠিক আছে, ${bad.length}টিতে সমস্যা`);
  }

  async function upload() {
    setBusy(true);
    let added = 0;
    try {
      setMessage("আগের বই মিলিয়ে দেখা হচ্ছে...");
      const seen = new Set<string>();
      for (let from = 0; ; from += 1000) {
        const { data, error } = await supabase.from("books").select("title,author,publisher").order("id").range(from, from + 999);
        if (error) throw error;
        data.forEach((b) => seen.add(keyOf(b)));
        if (data.length < 1000) break;
      }
      const fresh = rows.filter((row) => {
        const key = keyOf(row);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      for (let i = 0; i < fresh.length; i += 500) {
        const batch = fresh.slice(i, i + 500);
        const { error } = await supabase.from("books").insert(batch);
        if (error) throw error;
        added += batch.length;
        setMessage(`Upload হচ্ছে: ${added} / ${fresh.length}`);
      }
      setRows([]);
      setMessage(`শেষ। নতুন ${added}টি যোগ হয়েছে, আগে থেকে থাকা ${rows.length - fresh.length}টি বাদ।`);
    } catch {
      setMessage(`থেমে গেছে (${added}টি যোগ হয়েছে)। আবার Upload চাপলে বাকিগুলো যাবে।`);
    }
    setBusy(false);
  }

  if (!loggedIn) {
    return <p className="p-4">আগে <Link href="/admin" className="underline">Login করুন</Link></p>;
  }

  return (
    <main className="mx-auto max-w-2xl p-4">
      <Link href="/admin" className="underline">Admin</Link>
      <h1 className="my-3 text-xl font-bold">Bulk Upload</h1>
      <button onClick={template} className="rounded border px-4 py-2">Template Download</button>
      <input type="file" accept=".csv" disabled={busy} onChange={(e) => { read(e.target.files?.[0]); e.target.value = ""; }} className="my-3 block" />
      <p className="my-2 font-bold">{message}</p>
      {errors.slice(0, 20).map((error) => <p key={error} className="text-red-600">{error}</p>)}
      {rows.slice(0, 5).map((row, n) => (
        <p key={n} className="border-b py-1">{row.title} · {row.author} · ৳{row.sale_price} · {row.stock} copy</p>
      ))}
      {rows.length > 0 && <button disabled={busy} onClick={upload} className="mt-3 rounded border px-4 py-2">Upload</button>}
    </main>
  );
}