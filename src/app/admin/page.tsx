"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Book = { id: number; title: string; author: string | null; stock: number };

export default function Admin() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [q, setQ] = useState("");
  const [books, setBooks] = useState<Book[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setLoggedIn(!!session));
    return () => data.subscription.unsubscribe();
  }, []);

  async function login(e: FormEvent) {
    e.preventDefault();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setMessage(error ? "ইমেইল বা পাসওয়ার্ড মেলেনি" : "");
  }

  async function search(e?: FormEvent) {
    e?.preventDefault();
    const { data, error } = await supabase
      .from("books")
      .select("id,title,author,stock")
      .ilike("search_text", `%${q.toLowerCase()}%`)
      .order("title")
      .limit(30);
    if (error) setMessage("বই আনা যায়নি");
    setBooks(data ?? []);
  }

  async function change(book: Book, qty: number) {
    setBusy(true);
    const { error } = await supabase.rpc("change_stock", {
      p_book_id: book.id,
      p_qty: qty,
      p_reason: qty < 0 ? "sale" : "restock",
    });
    setMessage(error ? "হয়নি। মজুত বা অনুমতি পরীক্ষা করুন।" : `${book.title}: ${qty < 0 ? "বিক্রি হয়েছে" : "যোগ হয়েছে"}`);
    await search();
    setBusy(false);
  }

  if (!loggedIn) {
    return (
      <form onSubmit={login} className="mx-auto flex max-w-sm flex-col gap-2 p-4">
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ইমেইল" className="rounded border p-2" />
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="পাসওয়ার্ড" className="rounded border p-2" />
        <button className="rounded border p-2">প্রবেশ করুন</button>
        <p>{message}</p>
      </form>
    );
  }

  return (
    <main className="mx-auto max-w-2xl p-4">
      <div className="mb-3 flex gap-4">
        <Link href="/admin/books" className="underline">বই যোগ ও সম্পাদনা</Link>
        <Link href="/admin/orders" className="underline">অর্ডার</Link>
        <Link href="/admin/import" className="underline">Bulk Upload</Link>
        <Link href="/admin/import" className="underline">Bulk Upload</Link>
        <button onClick={() => supabase.auth.signOut()} className="underline">বের হন</button>
      </div>
      <form onSubmit={search} className="flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="বই, লেখক বা আইএসবিএন" className="flex-1 rounded border p-2" />
        <button className="rounded border px-4">খুঁজুন</button>
      </form>
      <p className="my-2">{message}</p>
      <ul>
        {books.map((b) => (
          <li key={b.id} className="flex items-center justify-between gap-2 border-b py-2">
            <span><b>{b.title}</b> — {b.author} (মজুত: {b.stock})</span>
            <span className="flex gap-2">
              <button disabled={busy || b.stock === 0} onClick={() => change(b, -1)} className="rounded border px-3 disabled:opacity-40">বিক্রি</button>
              <button disabled={busy} onClick={() => change(b, 1)} className="rounded border px-3">+১</button>
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}