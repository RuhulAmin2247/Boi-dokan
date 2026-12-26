"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { uploadCover } from "@/lib/cover";

const fields = [
  ["title", "বইয়ের নাম"],
  ["title_alt", "ইংরেজি বানানে নাম"],
  ["author", "লেখক"],
  ["publisher", "প্রকাশক"],
  ["isbn", "আইএসবিএন"],
  ["category", "ধরন"],
  ["list_price", "ছাপা দাম"],
  ["sale_price", "বিক্রয় দাম"],
  ["stock", "কপি সংখ্যা"],
  ["shelf_no", "তাক নম্বর"],
] as const;

const numbers = ["list_price", "sale_price", "stock"];

type Row = Record<string, string | number | null>;

export default function Books() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});
  const [editId, setEditId] = useState<number | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Row[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setLoggedIn(!!session));
    return () => data.subscription.unsubscribe();
  }, []);

  async function search(e: FormEvent) {
    e.preventDefault();
    const { data } = await supabase.from("books").select("*").ilike("search_text", `%${q.toLowerCase()}%`).limit(10);
    setResults(data ?? []);
    setMessage(data?.length ? "" : "কোনো বই পাওয়া যায়নি");
  }

  function pick(file?: File) {
    if (!file) return;
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  }

  function edit(book: Row) {
    setEditId(Number(book.id));
    setForm(Object.fromEntries(fields.map(([key]) => [key, String(book[key] ?? "")])));
    setPhoto(null);
    setPreview(String(book.cover_url ?? ""));
    setResults([]);
    setMessage("");
  }

  function reset() {
    setEditId(null);
    setForm({});
    setPhoto(null);
    setPreview("");
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("সংরক্ষণ হচ্ছে...");
    try {
      const row: Row = {};
      for (const [key] of fields) {
        if (editId && key === "stock") continue;
        const value = (form[key] ?? "").trim();
        if (numbers.includes(key)) row[key] = value ? Number(value) : key === "stock" ? 0 : null;
        else row[key] = value || null;
      }
      if (photo) row.cover_url = await uploadCover(photo);
      const { data, error } = editId
        ? await supabase.from("books").update(row).eq("id", editId).select("id")
        : await supabase.from("books").insert(row).select("id");
      if (error || !data?.length) throw new Error();
      reset();
      setMessage("সংরক্ষণ হয়েছে");
    } catch {
      setMessage("সংরক্ষণ হয়নি। তথ্য ও অনুমতি পরীক্ষা করুন।");
    }
    setBusy(false);
  }

  if (!loggedIn) {
    return <p className="p-4">আগে <Link href="/admin" className="underline">এখানে লগইন করুন</Link></p>;
  }

  const photoButton = "flex-1 cursor-pointer rounded-lg border border-emerald-800 bg-white p-3 text-center text-emerald-800";

  return (
    <main className="mx-auto max-w-2xl p-4">
      <Link href="/admin" className="underline">বিক্রির পাতা</Link>

      <form onSubmit={search} className="my-3 flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="সম্পাদনার জন্য বই খুঁজুন" className="flex-1 rounded border p-2" />
        <button className="rounded border px-4">খুঁজুন</button>
      </form>
      {results.map((b) => (
        <button key={b.id} onClick={() => edit(b)} className="block w-full border-b py-2 text-left">
          {b.title} — {b.author}
        </button>
      ))}

      <h2 className="mt-4 font-bold">{editId ? "বই সম্পাদনা" : "নতুন বই"}</h2>
      <form onSubmit={save} className="flex flex-col gap-2">
        <span>বইয়ের ছবি (না দিলেও চলবে)</span>
        {preview && <img src={preview} alt="" className="h-48 self-center rounded object-contain" />}
        <div className="flex gap-2">
          <label className={photoButton}>
            📷 ছবি তুলুন
            <input type="file" accept="image/*" capture="environment" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          <label className={photoButton}>
            🖼️ গ্যালারি থেকে
            <input type="file" accept="image/*" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        </div>

        {fields.map(([key, label]) =>
          editId && key === "stock" ? null : (
            <label key={key}>
              {label}
              <input
                type={numbers.includes(key) ? "number" : "text"}
                min={0}
                step={key === "stock" ? 1 : "0.01"}
                required={key === "title"}
                value={form[key] ?? ""}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                className="w-full rounded border p-2"
              />
            </label>
          )
        )}
        <button disabled={busy} className="rounded border p-3">সংরক্ষণ করুন</button>
        {editId && <button type="button" onClick={reset} className="underline">বাতিল</button>}
        <p>{message}</p>
      </form>
    </main>
  );
}