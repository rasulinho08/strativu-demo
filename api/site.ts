import type { Req, Res } from "./_lib/http.js";
import { readSettings } from "./_lib/settings.js";

/** GET /api/site: the product order, the pinned product and the hidden ones, as set in /admin. Cached for half a minute. */
export default async function handler(_req: Req, res: Res) {
  try {
    const products = await readSettings();
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=30, stale-while-revalidate=30");
    return res.status(200).json({ products });
  } catch (e) {
    console.error("site_settings", String(e).slice(0, 200));
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({ products: null });
  }
}
