"use client";

import { useState } from "react";
import { Item, readCart, writeCart } from "@/lib/cart";

export default function AddButton({ book }: { book: Omit<Item, "qty"> }) {
  const [added, setAdded] = useState(false);

  function add() {
    const items = readCart();
    const found = items.find((i) => i.id === book.id);
    if (found) found.qty = Math.min(5, found.qty + 1);
    else items.push({ ...book, qty: 1 });
    writeCart(items);
    setAdded(true);
  }

  return (
    <button onClick={add} className="rounded border px-3 py-1">
      {added ? "ঝুড়িতে আছে (+১)" : "ঝুড়িতে নিন"}
    </button>
  );
}