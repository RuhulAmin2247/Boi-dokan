"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Item, readCart, writeCart } from "@/lib/cart";

const empty = { name: "", phone: "", district: "", area: "", address: "", note: "" };
type Zone = { code: string; name: string; charge: number };

export default function Cart() {
  const [items, setItems] = useState<Item[]>([]);
  const [buyNow, setBuyNow] = useState(false);
  const [form, setForm] = useState(empty);
  const [zones, setZones] = useState<Zone[]>([]);
  const [zone, setZone] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.from("delivery_zones").select("code,name,charge").order("charge").then(({ data }) => setZones(data ?? []));
    const id = Number(new URLSearchParams(window.location.search).get("buy"));
    if (!id) {
      setItems(readCart());
      return;
    }
    setBuyNow(true);
    supabase.from("books").select("id,title,sale_price,stock").eq("id", id).maybeSingle().then(({ data }) => {
      if (data && data.stock > 0 && data.sale_price !== null) {
        setItems([{ id: data.id, title: data.title, price: Number(data.sale_price), qty: 1 }]);
      }
    });
  }, []);

  function update(next: Item[]) {
    setItems(next);
    if (!buyNow) writeCart(next);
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
    let address = `${form.address}, Area: ${form.area}, District: ${form.district}`;
    if (form.note) address += ` (Note: ${form.note})`;
    const { data, error } = await supabase.rpc("place_order", {
      p_name: form.name,
      p_phone: phone,
      p_address: address,
      p_items: items.map((i) => ({ book_id: i.id, qty: i.qty })),
      p_zone: zone,
    });
    if (error) setMessage(error.code === "P0001" ? error.message : "Order failed, আবার চেষ্টা করুন");
    else {
      update([]);
      setMessage(`Order successful! Order No: ${data}। আমরা phone করে confirm করব।`);
    }
    setBusy(false);
  }

  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const charge = Number(zones.find((z) => z.code === zone)?.charge ?? 0);
  const input = (key: keyof typeof empty, label: string, required = true) => (
    <input required={required} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} placeholder={label} className="rounded border p-3" />
  );

  return (
    <main className="mx-auto max-w-2xl p-4">
      <Link href="/" className="underline">Continue Shopping</Link>
      <h1 className="my-3 text-xl font-bold">{buyNow ? "Buy Now" : "Your Cart"}</h1>
      <p className="mb-3">{message}</p>
      {items.length === 0 ? (
        <p>No items</p>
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
          <h2 className="mb-2 mt-4 font-bold">Delivery Details</h2>
          <form onSubmit={order} className="flex flex-col gap-2">
            <select required value={zone} onChange={(e) => setZone(e.target.value)} className="rounded border bg-white p-3">
              <option value="">Delivery Area বেছে নিন</option>
              {zones.map((z) => (
                <option key={z.code} value={z.code}>{z.name} (৳{Number(z.charge)})</option>
              ))}
            </select>
            {input("name", "Full Name")}
            {input("phone", "Mobile Number")}
            {input("district", "District")}
            {input("area", "Thana / Area")}
            {input("address", "House, Road, Village")}
            {input("note", "Order Note (optional)", false)}
            <div className="my-2 rounded border bg-white p-3">
              <p>Subtotal: ৳{subtotal}</p>
              <p>Delivery Charge: {zone ? `৳${charge}` : "area বেছে নিন"}</p>
              <p className="font-bold">Total: ৳{subtotal + charge}</p>
            </div>
            <button disabled={busy} className="rounded border p-3">Confirm Order (Cash on Delivery)</button>
          </form>
        </>
      )}
    </main>
  );
}