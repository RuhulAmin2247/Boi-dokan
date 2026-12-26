"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Order = {
  id: number;
  name: string;
  phone: string;
  address: string;
  status: string;
  total: number;
  created_at: string;
  order_items: { qty: number; price: number; books: { title: string } }[];
};

const statusNames: Record<string, string> = {
  new: "নতুন",
  confirmed: "নিশ্চিত",
  delivered: "সরবরাহ হয়েছে",
  cancelled: "বাতিল",
};

export default function Orders() {
  const [status, setStatus] = useState("new");
  const [orders, setOrders] = useState<Order[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function load(current: string) {
    const { data, error } = await supabase
      .from("orders")
      .select("id,name,phone,address,status,total,created_at,order_items(qty,price,books(title))")
      .eq("status", current)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) setMessage("অর্ডার আনা যায়নি। লগইন করেছেন কি না দেখুন।");
    setOrders((data as unknown as Order[]) ?? []);
  }

  useEffect(() => {
    load(status);
  }, [status]);

  async function change(id: number, next: string) {
    if (next === "cancelled" && !confirm("অর্ডারটি বাতিল করবেন?")) return;
    setBusy(true);
    const { error } = await supabase.rpc("set_order_status", { p_order_id: id, p_status: next });
    setMessage(error ? "পরিবর্তন করা যায়নি" : "সংরক্ষণ হয়েছে");
    await load(status);
    setBusy(false);
  }

  return (
    <main className="mx-auto max-w-2xl p-4">
      <Link href="/admin" className="underline">বিক্রির পাতা</Link>
      <div className="my-3 flex gap-2">
        {Object.entries(statusNames).map(([key, label]) => (
          <button key={key} onClick={() => setStatus(key)} className={`rounded border px-3 ${status === key ? "font-bold underline" : ""}`}>
            {label}
          </button>
        ))}
      </div>
      <p>{message}</p>
      {orders.length === 0 && <p>কোনো অর্ডার নেই</p>}
      {orders.map((o) => (
        <div key={o.id} className="mb-3 rounded border p-3">
          <b>অর্ডার #{o.id}</b> · {new Date(o.created_at).toLocaleString("bn-BD")}
          <div>{o.name} · <a href={`tel:${o.phone}`} className="underline">{o.phone}</a></div>
          <div>{o.address}</div>
          <ul className="my-2">
            {o.order_items.map((i, n) => (
              <li key={n}>{i.books.title} — ৳{i.price} × {i.qty}</li>
            ))}
          </ul>
          <div className="font-bold">মোট: ৳{o.total}</div>
          <div className="mt-2 flex gap-2">
            {o.status === "new" && <button disabled={busy} onClick={() => change(o.id, "confirmed")} className="rounded border px-3">নিশ্চিত করুন</button>}
            {o.status === "confirmed" && <button disabled={busy} onClick={() => change(o.id, "delivered")} className="rounded border px-3">সরবরাহ হয়েছে</button>}
            {(o.status === "new" || o.status === "confirmed") && <button disabled={busy} onClick={() => change(o.id, "cancelled")} className="rounded border px-3">বাতিল</button>}
          </div>
        </div>
      ))}
    </main>
  );
}