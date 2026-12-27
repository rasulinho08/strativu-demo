import { useSyncExternalStore } from "react";
import { products, type Product } from "../data/products";

/**
 * The product list as set in the admin panel (/admin → Məhsullar): order, the pinned product (large card, first) and hidden
 * ones. The texts stay in data/products.ts. If the settings do not arrive in time, the order in the code is used.
 */
export type ProductSettings = { pinned: string | null; order: string[]; hidden: string[] };

/** "/products/grc360" → "grc360" */
export const productSlug = (p: Product) => (p.to ?? "").split("/").pop() || p.name.toLowerCase();
export const DEFAULT_SETTINGS: ProductSettings = {
  pinned: productSlug(products.find((p) => p.featured) ?? products[0]),
  order: products.map(productSlug),
  hidden: [],
};

export function arrange(s: ProductSettings, all = products): Product[] {
  const place = (p: Product) => {
    const slug = productSlug(p);
    if (slug === s.pinned) return -1;
    const i = s.order.indexOf(slug);
    return i < 0 ? s.order.length : i; // a product added to the code later goes to the end
  };
  const shown = all.filter((p) => !s.hidden.includes(productSlug(p)));
  return (shown.length ? shown : all)
    .map((p) => ({ ...p, featured: productSlug(p) === s.pinned }))
    .sort((a, b) => place(a) - place(b));
}

type State = { list: Product[]; ready: boolean };
let state: State = { list: products, ready: false };
const listeners = new Set<() => void>();
const set = (next: State) => {
  state = next;
  listeners.forEach((l) => l());
};

let asked = false;
function load() {
  if (asked) return;
  asked = true;
  const wait = window.setTimeout(() => set({ ...state, ready: true }), 900);
  fetch("/api/site")
    .then((r) => (r.ok ? r.json() : null))
    .then((d: { products?: ProductSettings | null } | null) => {
      // too late: the cards are already on screen and must not jump
      if (!state.ready) set({ list: d?.products ? arrange(d.products) : products, ready: true });
    })
    .catch(() => set({ ...state, ready: true }))
    .finally(() => window.clearTimeout(wait));
}

export function useSiteProducts(): State {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      load();
      return () => listeners.delete(l);
    },
    () => state,
  );
}
