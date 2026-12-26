"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Book = { id: number; title: string; cover_url: string | null };

async function shrink(file: File): Promise<Blob> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 400 / image.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail()), "image/jpeg", 0.8));
}

export default function Covers() {
  const [q, setQ] = useState("");
  const [books, setBooks] = useState<Book[]>([]);
  const [message, setMessage] = useState("");

  async function search(e?: FormEvent) {
    e?.preventDefault();
    const { data } = await supabase.from("books").select("id,title,cover_url").ilike("search_text", `%${q.toLowerCase()}%`).limit(10);
    setBooks(data ?? []);
  }

  async function upload(id: number, file?: File) {
    if (!file) return;
    setMessage("ছবি উঠছে...");
    try {
      const path = `${id}-${Date.now()}.jpg`;
      const saved = await supabase.storage.from("covers").upload(path, await shrink(file), { contentType: "image/jpeg" });
      if (saved.error) throw saved.error;
      const url = supabase.storage.from("covers").getPublicUrl(path).data.publicUrl;
      const { data } = await supabase.from("books").update({ cover_url: url }).eq("id", id).select("id");
      if (!data?.length) throw new Error();
      setMessage("ছবি যোগ হয়েছে");
      await search();
    } catch {
      setMessage("হয়নি। লগইন করেছেন কি না দেখুন।");
    }
  }

  return (
    <main className="mx-auto max-w-2xl p-4">
      <Link href="/admin" className="underline">বিক্রির পাতা</Link>
      <form onSubmit={search} className="my-3 flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="বই খুঁজুন" className="flex-1 rounded border p-2" />
        <button className="rounded border px-4">খুঁজুন</button>
      </form>
      <p>{message}</p>
      {books.map((b) => (
        <label key={b.id} className="flex items-center gap-3 border-b py-2">
          {b.cover_url && <img src={b.cover_url} alt="" className="h-20 w-14 object-cover" />}
          <span className="flex-1">{b.title}</span>
          <input type="file" accept="image/*" onChange={(e) => upload(b.id, e.target.files?.[0])} />
        </label>
      ))}
    </main>
  );
}