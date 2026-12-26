export type Item = { id: number; title: string; price: number; qty: number };

export function readCart(): Item[] {
  try {
    return JSON.parse(localStorage.getItem("cart") ?? "[]");
  } catch {
    return [];
  }
}

export function writeCart(items: Item[]) {
  try {
    localStorage.setItem("cart", JSON.stringify(items));
  } catch {}
}