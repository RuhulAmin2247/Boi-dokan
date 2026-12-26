import { Suspense } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AddButton from "./add-button";

type Props = { searchParams: Promise<{ q?: string }> };

export default function Home({ searchParams }: Props) {
  return (
    <main className="mx-auto max-w-2xl p-4">
      <Link href="/cart" className="mb-3 block text-right underline">ঝুড়ি দেখুন</Link>
      <Suspense fallback={<p>বই খোঁজা হচ্ছে...</p>}>
        <Books searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Books({ searchParams }: Props) {
  const { q = "" } = await searchParams;
  let query = supabase.from("books").select("id,title,author,sale_price,stock").order("title").limit(30);
  if (q) query = query.ilike("search_text", `%${q.toLowerCase()}%`);
  const { data, error } = await query;

  return (
    <>
      <form className="flex gap-2">
        <input name="q" defaultValue={q} placeholder="বই, লেখক বা আইএসবিএন" className="flex-1 rounded border p-2" />
        <button className="rounded border px-4">খুঁজুন</button>
      </form>
      {error && <p>বই আনা যায়নি</p>}
      <ul>
        {data?.map((b) => (
          <li key={b.id} className="flex items-center justify-between gap-2 border-b py-2">
            <div>
              <b>{b.title}</b> — {b.author}
              <div>৳{b.sale_price} · {b.stock > 0 ? "স্টকে আছে" : "স্টক আউট"}</div>
            </div>
            {b.stock > 0 && b.sale_price !== null && (
              <AddButton book={{ id: b.id, title: b.title, price: Number(b.sale_price) }} />
            )}
          </li>
        ))}
      </ul>
    </>
  );
}