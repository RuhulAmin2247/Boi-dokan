import { Suspense } from "react";
import { supabase } from "@/lib/supabase";
import AddButton from "../add-button";

export default function Page() {
  return (
    <main className="mx-auto max-w-6xl p-4">
      <div className="mb-4 rounded-xl bg-emerald-800 p-6 text-center text-white">
        <h1 className="text-3xl font-bold">বাসাপ প্রকাশনী</h1>
        <p>আমাদের নিজস্ব প্রকাশনার বই</p>
      </div>
      <Suspense fallback={<p>Loading...</p>}>
        <Books />
      </Suspense>
    </main>
  );
}

async function Books() {
  const { data } = await supabase
    .from("books")
    .select("id,title,author,sale_price,stock,cover_url")
    .or("publisher.ilike.%বাসাপ%,publisher.ilike.%basap%")
    .order("title");

  if (!data?.length) return <p>এখনো কোনো বই যোগ করা হয়নি</p>;

  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {data.map((b) => (
        <li key={b.id} className="flex flex-col rounded-xl p-3 text-center shadow-sm">
          <a href={`/book/${b.id}`}>
            <div className="aspect-[2/3] overflow-hidden rounded-lg bg-white">
              {b.cover_url && <img src={b.cover_url} alt={b.title} className="h-full w-full object-cover" />}
            </div>
            <b className="mt-2 block">{b.title}</b>
          </a>
          <span className="text-sm text-gray-500">{b.author}</span>
          <b>{b.sale_price !== null ? `৳${b.sale_price}` : "Call for price"}</b>
          <div className="mt-auto">
            {b.stock > 0 && b.sale_price !== null ? (
              <AddButton book={{ id: b.id, title: b.title, price: Number(b.sale_price) }} />
            ) : (
              b.stock === 0 && <span className="text-sm text-red-600">Out of Stock</span>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}