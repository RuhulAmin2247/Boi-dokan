import { Suspense } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AddButton from "./add-button";
import EditLink from "./edit-link";

type Search = { q?: string; cat?: string; page?: string };
type Props = { searchParams: Promise<Search> };
const PER_PAGE = 24;

export default function Home({ searchParams }: Props) {
  return (
    <main className="mx-auto max-w-6xl p-4">
      <Suspense fallback={<p className="p-10 text-center">বই আনা হচ্ছে...</p>}>
        <Shop searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

function link(params: Search) {
  return "/?" + new URLSearchParams(params as Record<string, string>).toString();
}

async function Shop({ searchParams }: Props) {
  const { q = "", cat = "", page = "1" } = await searchParams;
  const current = Math.max(1, Number(page) || 1);

  let query = supabase
    .from("books")
    .select("id,title,author,list_price,sale_price,stock,cover_url", { count: "exact" })
    .order("title")
    .order("id")
    .range((current - 1) * PER_PAGE, current * PER_PAGE - 1);
  if (q) query = query.ilike("search_text", `%${q.toLowerCase()}%`);
  if (cat) query = query.eq("category", cat);

  const [{ data: books, count, error }, { data: categories }] = await Promise.all([
    query,
    supabase.from("categories").select("name,total").order("name"),
  ]);

  const chip = (active: boolean) =>
    `whitespace-nowrap rounded-full border px-4 py-1 transition ${
      active ? "border-emerald-800 bg-emerald-800 text-white" : "border-emerald-800 bg-white text-emerald-800 hover:bg-emerald-50"
    }`;

  return (
    <>
      <form className="flex gap-2">
        <input name="q" defaultValue={q} placeholder="বই, লেখক বা আইএসবিএন খুঁজুন" className="flex-1 rounded-full border px-5 py-3" />
        <button className="rounded-full border px-6">খুঁজুন</button>
      </form>

      <nav className="my-4 flex gap-2 overflow-x-auto pb-2">
        <Link href="/" className={chip(!cat && !q)}>সব বই</Link>
        {categories?.map((c) => (
          <Link key={c.name} href={link({ cat: c.name })} className={chip(cat === c.name)}>
            {c.name} ({c.total})
          </Link>
        ))}
      </nav>

      <h1 className="mb-3 text-xl font-bold">{q ? `"${q}" খোঁজার ফল` : cat || "সব বই"}</h1>
      {error && <p>বই আনা যায়নি</p>}
      {books?.length === 0 && <p>কোনো বই পাওয়া যায়নি</p>}

      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {books?.map((b) => {
          const price = Number(b.sale_price);
          const list = Number(b.list_price);
          const off = price && list > price ? Math.round((1 - price / list) * 100) : 0;
          return (
            <li key={b.id} className="flex flex-col rounded-xl bg-white p-3 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-emerald-50">
                <a href={`/book/${b.id}`} aria-label={b.title} className="absolute inset-0 z-10" />
                {b.cover_url ? (
                  <img src={b.cover_url} alt={b.title} loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full items-center justify-center p-2 font-bold text-emerald-800">{b.title}</span>
                )}
                {off > 0 && <span className="absolute left-2 top-2 rounded-full bg-red-600 px-2 py-1 text-xs text-white">{off}% ছাড়</span>}
              </div>
              <a href={`/book/${b.id}`}><b className="mt-2 line-clamp-2">{b.title}</b></a>
              <span className="line-clamp-1 text-sm text-gray-500">{b.author}</span>
              <div className="my-1">
                <b className="text-lg">{b.sale_price !== null ? `৳${price}` : "দাম জানতে ফোন করুন"}</b>
                {off > 0 && <s className="ml-2 text-sm text-gray-400">৳{list}</s>}
              </div>
              <EditLink id={b.id} />
              <div className="mt-auto">
                {b.stock > 0 && b.sale_price !== null ? (
                  <AddButton book={{ id: b.id, title: b.title, price }} />
                ) : (
                  b.stock === 0 && <span className="text-sm text-red-600">Out of Stock</span>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-6 flex justify-center gap-6">
        {current > 1 && <Link href={link({ q, cat, page: String(current - 1) })} className="underline">আগের পাতা</Link>}
        {current * PER_PAGE < (count ?? 0) && <Link href={link({ q, cat, page: String(current + 1) })} className="underline">পরের পাতা</Link>}
      </div>
    </>
  );
}