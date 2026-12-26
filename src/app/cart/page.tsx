"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Item, readCart, writeCart } from "@/lib/cart";

export default function Cart() {
  const [items, setItems] = useState<Item[]>([]);
  const [form, setForm] = useState({ name: "", phone: "", address: "" });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => setItems(readCart()), []);

  function update(next: Item[]) {
    setItems(next);
    writeCart(next);
  }

  function changeQty(id: number, step: number) {
    update(items.map((i) => (i.id === id ? { ...i, qty: Math.min(5, i.qty + step) } : i)).filter((i) => i.qty > 0));
  }

  async function order(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const phone = form.phone
      .replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)))
      .replace(/\D/g, "");
    const { data, error } = await supabase.rpc("place_order", {
      p_name: form.name,
      p_phone: phone,
      p_address: form.address,
      p_items: items.map((i) => ({ book_id: i.id, qty: i.qty })),
    });
    if (error) setMessage(error.code === "P0001" ? error.message : "অর্ডার হয়নি, আবার চেষ্টা করুন");
    else {
      update([]);
      setMessage(`অর্ডার সফল! অর্ডার নম্বর: ${data}। আমরা ফোনে নিশ্চিত করব।`);
    }
    setBusy(false);
  }

  const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);

  return (
    <main className="mx-auto max-w-2xl p-4">
      <Link href="/" className="underline">আরও বই দেখুন</Link>
      <p className="my-3">{message}</p>
      {items.length === 0 ? (
        <p>ঝুড়ি খালি</p>
      ) : (
        <>
          {items.map((i) => (
            <div key={i.id} className="flex justify-between border-b py-2">
              <span>{i.title} — ৳{i.price} × {i.qty}</span>
              <span className="flex gap-2">
                <button onClick={() => changeQty(i.id, -1)} className="rounded border px-3">−</button>
                <button onClick={() => changeQty(i.id, 1)} className="rounded border px-3">+</button>
              </span>
            </div>
          ))}
          <p className="my-3 font-bold">বইয়ের মোট দাম: ৳{total} (ডেলিভারি চার্জ আলাদা)</p>
          <form onSubmit={order} className="flex flex-col gap-2">
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="আপনার নাম" className="rounded border p-2" />
            <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="মোবাইল নম্বর" className="rounded border p-2" />
            <textarea required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="পূর্ণ ঠিকানা" className="rounded border p-2" />
            <button disabled={busy} className="rounded border p-2">অর্ডার দিন (ক্যাশ অন ডেলিভারি)</button>
          </form>
        </>
      )}
    </main>
  );
}