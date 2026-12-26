import { Suspense } from "react";
import { supabase } from "@/lib/supabase";
import AddButton from "../../add-button";

type Props = { params: Promise<{ id: string }> };

export default function Page({ params }: Props) {
  return (
    <main className="mx-auto max-w-4xl p-4">
      <Suspense fallback={<p>Loading...</p>}>
        <Details params={params} />
      </Suspense>
    </main>
  );
}

async function Details({ params }: Props) {
  const { id } = await params;
  const { data: b } = await supabase.from("books").select("*").eq("id", Number(id) || 0).maybeSingle();
  if (!b) return <p>Book not found</p>;

  const price = Number(b.sale_price);
  const list = Number(b.list_price);
  const available = b.stock > 0 && b.sale_price !== null;
  const info = [
    ["Writer", b.author],
    ["Publisher", b.publisher],
    ["Category", b.category],
    ["ISBN", b.isbn],
  ].filter(([, value]) => value);

  return (
    <div className="grid gap-6 rounded-xl bg-white p-5 shadow-sm md:grid-cols-[260px_1fr]">
      <div className="aspect-[2/3] overflow-hidden rounded-lg bg-emerald-50">
        {b.cover_url && <img src={b.cover_url} alt={b.title} className="h-full w-full object-cover" />}
      </div>
      <div>
        <h1 className="text-2xl font-bold">{b.title}</h1>
        <p className="my-2 text-2xl font-bold text-emerald-800">
          {b.sale_price !== null ? `৳${price}` : "Call for price"}
          {list > price && b.sale_price !== null && <s className="ml-2 text-base text-gray-500">৳{list}</s>}
        </p>
        <p className={available ? "text-emerald-700" : "text-red-600"}>{b.stock > 0 ? "In Stock" : "Out of Stock"}</p>
        <dl className="my-4">
          {info.map(([label, value]) => (
            <div key={label} className="flex gap-2 border-b py-1">
              <dt className="w-24 text-gray-600">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {available && (
          <div className="flex gap-3">
            <AddButton book={{ id: b.id, title: b.title, price }} />
            <a href={`/cart?buy=${b.id}`} className="rounded bg-emerald-800 px-5 py-1 text-white">Buy Now</a>
          </div>
        )}
        {b.description && <p className="mt-5 whitespace-pre-line">{b.description}</p>}
      </div>
    </div>
  );
}