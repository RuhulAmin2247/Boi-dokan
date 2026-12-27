"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Report = {
  shop_copies: number;
  shop_amount: number;
  online_orders: number;
  online_amount: number;
  low_stock: { id: number; title: string; stock: number; shelf_no: string | null }[];
};

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });

export default function ReportPage() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setFrom(today());
    setTo(today());
  }, []);

  useEffect(() => {
    if (!from || !to) return;
    supabase.rpc("sales_report", { p_from: from, p_to: to }).then(({ data, error }) => {
      setReport(data);
      setMessage(error ? "Report আনা যায়নি। Login করেছেন কি না দেখুন।" : "");
    });
  }, [from, to]);

  return (
    <main className="mx-auto max-w-2xl p-4">
      <Link href="/admin" className="underline">Admin</Link>
      <h1 className="my-3 text-xl font-bold">Sales Report</h1>
      <div className="flex gap-2">
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded border p-2" />
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="rounded border p-2" />
      </div>
      <p className="my-2">{message}</p>
      {report && (
        <>
          <div className="my-3 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-emerald-100 p-4">
              <p>Shop Sales</p>
              <b className="text-2xl">৳{report.shop_amount}</b>
              <p>{report.shop_copies} copy</p>
            </div>
            <div className="rounded-xl bg-blue-100 p-4">
              <p>Online Sales</p>
              <b className="text-2xl">৳{report.online_amount}</b>
              <p>{report.online_orders} order</p>
            </div>
          </div>
          <p className="font-bold">মোট: ৳{Number(report.shop_amount) + Number(report.online_amount)}</p>
          <h2 className="mb-1 mt-5 font-bold">Low Stock</h2>
          {report.low_stock.map((b) => (
            <p key={b.id} className="border-b py-1">{b.title} — {b.stock} copy {b.shelf_no && `(Shelf ${b.shelf_no})`}</p>
          ))}
        </>
      )}
    </main>
  );
}