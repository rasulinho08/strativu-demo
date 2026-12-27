import { key, run, storeReady } from "./store.js";

/** What the admin panel decides about the product lists on the site. Slugs are the last part of /products/<slug>. */
export type SiteSettings = { pinned: string | null; order: string[]; hidden: string[] };

const SLUG = /^[a-z0-9-]{1,40}$/;
const slugs = (v: unknown) => [...new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && SLUG.test(x)) : [])].slice(0, 50);

export function cleanSettings(v: unknown): SiteSettings | null {
  if (!v || typeof v !== "object") return null;
  const s = v as Record<string, unknown>;
  const hidden = slugs(s.hidden);
  const pinned = typeof s.pinned === "string" && SLUG.test(s.pinned) && !hidden.includes(s.pinned) ? s.pinned : null;
  return { pinned, order: slugs(s.order), hidden };
}

/** null: nothing saved yet, the site keeps the order written in the code. */
export async function readSettings(): Promise<SiteSettings | null> {
  if (!storeReady()) return null;
  const [raw] = await run([["GET", key("settings")]]);
  return typeof raw === "string" ? cleanSettings(JSON.parse(raw)) : null;
}
export const writeSettings = (s: SiteSettings) => run([["SET", key("settings"), JSON.stringify(s)]]);
