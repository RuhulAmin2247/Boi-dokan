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
  ["description", "Description"],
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
  const [editing, setEditing] = useState<Row | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(20);
  const [books, setBooks] = useState<Row[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setLoggedIn(!!session));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!loggedIn) return;
    load(20);
    const id = Number(new URLSearchParams(window.location.search).get("edit"));
    if (id) {
      supabase.from("books").select("*").eq("id", id).single().then(({ data }) => {
        if (data) edit(data);
      });
    }
  }, [loggedIn]);

  async function load(count: number) {
    setLimit(count);
    let query = supabase.from("books").select("*").order("id", { ascending: false }).limit(count);
    if (q) query = query.ilike("search_text", `%${q.toLowerCase()}%`);
    const { data } = await query;
    setBooks(data ?? []);
  }

  function search(e: FormEvent) {
    e.preventDefault();
    load(20);
  }

  function pick(file?: File) {
    if (!file) return;
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  }

  function edit(book: Row) {
    setEditing(book);
    setForm(Object.fromEntries(fields.map(([key]) => [key, String(book[key] ?? "")])));
    setPhoto(null);
    setPreview(String(book.cover_url ?? ""));
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function reset() {
    setEditing(null);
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
        if (editing && key === "stock") continue;
        const value = (form[key] ?? "").trim();
        if (numbers.includes(key)) row[key] = value ? Number(value) : key === "stock" ? 0 : null;
        else row[key] = value || null;
      }
      if (photo) row.cover_url = await uploadCover(photo);
      const { data, error } = editing
        ? await supabase.from("books").update(row).eq("id", editing.id).select("id")
        : await supabase.from("books").insert(row).select("id");
      if (error || !data?.length) throw new Error();

      const change = editing ? Number(form.stock || 0) - Number(editing.stock) : 0;
      if (editing && change !== 0) {
        const result = await supabase.rpc("change_stock", { p_book_id: editing.id, p_qty: change, p_reason: "correction" });
        if (result.error) throw result.error;
      }
      reset();
      setMessage("সংরক্ষণ হয়েছে");
      await load(limit);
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

      <h2 className="mt-4 font-bold">{editing ? "বই সম্পাদনা" : "নতুন বই"}</h2>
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

        {fields.map(([key, label]) => (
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
        ))}
        <button disabled={busy} className="rounded border p-3">সংরক্ষণ করুন</button>
        {editing && <button type="button" onClick={reset} className="underline">বাতিল</button>}
        <p>{message}</p>
      </form>

      <h2 className="mt-6 font-bold">বইয়ের তালিকা</h2>
      <form onSubmit={search} className="my-2 flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="বই, লেখক বা আইএসবিএন" className="flex-1 rounded border p-2" />
        <button className="rounded border px-4">খুঁজুন</button>
      </form>
      {books.map((b) => (
        <div key={b.id} className="flex items-center gap-3 border-b py-2">
          {b.cover_url ? <img src={String(b.cover_url)} alt="" className="h-16 w-12 object-cover" /> : <span className="w-12 text-center">📕</span>}
          <span className="flex-1">
            <b>{b.title}</b>
            <br />৳{b.sale_price} · কপি: {b.stock}
          </span>
          <button onClick={() => edit(b)} className="rounded border px-3 py-1">সম্পাদনা</button>
        </div>
      ))}
      {books.length === limit && <button onClick={() => load(limit + 20)} className="mt-3 rounded border px-4 py-2">আরও দেখুন</button>}
    </main>
  );
}