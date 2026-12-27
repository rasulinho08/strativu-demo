import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { ADMIN_COOKIE, clientIp, cookie, readBody, sameOrigin, type Req, type Res } from "./_lib/http.js";
import { deleteLead, LEAD_ID, listLeads, setLeadStatus, type LeadStatus } from "./_lib/leads.js";
import { cleanSettings, readSettings, writeSettings } from "./_lib/settings.js";
import { day, key, run, storeReady } from "./_lib/store.js";

/**
 * /api/admin: everything the panel at /admin does. One account, no registration and no password reset.
 *   ADMIN_USER, ADMIN_PASSWORD (12+ characters) → Vercel → Settings → Environment Variables (Sensitive).
 * Changing either one and redeploying signs every device out.
 * GET  ?view=session | stats&days=7|30|90 | leads | products
 * POST { action: login | logout | lead-status | lead-delete | products }
 */
declare const process: { env: Record<string, string | undefined> };

const SESSION = 12 * 3600;
const TRIES = 8;
const sha = (s: string) => createHash("sha256").update(s).digest();
const same = (a: string, b: string) => timingSafeEqual(sha(a), sha(b));

const account = () => ({ user: process.env.ADMIN_USER ?? "", password: process.env.ADMIN_PASSWORD ?? "" });
function missing() {
  const { user, password } = account();
  return [!storeReady() && "database", !user && "ADMIN_USER", !password ? "ADMIN_PASSWORD" : password.length < 12 && "ADMIN_PASSWORD_SHORT"].filter(Boolean);
}
/** Sessions belong to the current user name and password: change them and old sessions stop working. */
const accountMark = () => sha(`session|${account().user}|${account().password}`).toString("hex");
const sessionKey = (token: string) => key(`session:${sha(token).toString("hex")}`);
const setCookie = (res: Res, value: string, age: number) =>
  res.setHeader("Set-Cookie", `${ADMIN_COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`);

async function signedIn(req: Req) {
  const token = cookie(req, ADMIN_COOKIE);
  if (!/^[\w-]{43}$/.test(token)) return false;
  const [mark] = await run([["GET", sessionKey(token)]]);
  return typeof mark === "string" && same(mark, accountMark());
}

type Totals = Record<string, number>;
async function stats(days: number) {
  const dates = Array.from({ length: days * 2 }, (_, i) => day(days * 2 - 1 - i));
  const out = await run([...dates.map((d) => ["HGETALL", key(`stats:${d}`)]), ...dates.map((d) => ["PFCOUNT", key(`people:${d}`)])]);
  const rows = dates.map((date, i) => {
    // HGETALL comes back as [name, value, …] or, from newer servers, as an object
    const raw = (out[i] ?? []) as string[] | Record<string, string>;
    const pairs = Array.isArray(raw) ? raw.flatMap((name, j) => (j % 2 ? [] : [[name, raw[j + 1]]])) : Object.entries(raw);
    const f: Totals = Object.fromEntries(pairs.map(([name, n]) => [name, Number(n)]));
    return { date, people: Number(out[dates.length + i]), views: f.views ?? 0, out: f.out ?? 0, f };
  });
  const before = rows.slice(0, days);
  const now = rows.slice(days);
  const sum = (list: typeof rows, k: "people" | "views" | "out") => list.reduce((n, r) => n + r[k], 0);
  const group = (prefix: string) => {
    const t: Totals = {};
    for (const r of now) for (const [k, n] of Object.entries(r.f)) if (k.startsWith(`${prefix}:`)) t[k.slice(prefix.length + 1)] = (t[k.slice(prefix.length + 1)] ?? 0) + n;
    return Object.entries(t).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 12);
  };
  const start = Date.parse(`${dates[days]}T00:00:00+04:00`);
  const [leads, leadsBefore] = (await run([
    ["ZCOUNT", key("leads"), start, "+inf"],
    ["ZCOUNT", key("leads"), start - days * 86_400_000, `(${start}`],
  ])) as [number, number];
  return {
    days: now.map(({ date, people, views }) => ({ date, people, views })),
    now: { people: sum(now, "people"), views: sum(now, "views"), out: sum(now, "out"), leads },
    // Compared only when the whole earlier period was counted
    before: before[0].views > 0 ? { people: sum(before, "people"), views: sum(before, "views"), out: sum(before, "out"), leads: leadsBefore } : null,
    pages: group("page"),
    from: group("from"),
    countries: group("country"),
    sites: group("out"),
    langs: group("lang"),
    devices: group("device"),
  };
}

async function login(req: Req, res: Res, body: Record<string, unknown>) {
  const need = missing();
  if (need.length) return res.status(503).json({ error: "not_configured", missing: need });
  const tries = key(`limit:login:${sha(clientIp(req)).toString("hex").slice(0, 24)}`);
  const [count] = await run([["INCR", tries], ["EXPIRE", tries, 900, "NX"]]);
  if (Number(count) > TRIES) return res.status(429).json({ error: "too_many" });
  const { user, password } = account();
  const okUser = same(String(body.user ?? "").trim(), user);
  const okPassword = same(String(body.password ?? ""), password);
  if (!(okUser && okPassword)) return res.status(401).json({ error: "wrong" });
  const token = randomBytes(32).toString("base64url");
  await run([["SET", sessionKey(token), accountMark(), "EX", SESSION], ["DEL", tries]]);
  setCookie(res, token, SESSION);
  return res.status(200).json({ ok: true });
}

export default async function handler(req: Req, res: Res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "GET") {
      const view = String(req.query?.view ?? "");
      const need = missing();
      if (need.length) return res.status(503).json({ error: "not_configured", missing: need });
      if (!(await signedIn(req))) return res.status(401).json({ error: "signed_out" });
      if (view === "session") return res.status(200).json({ ok: true });
      if (view === "stats") {
        const days = Number(req.query?.days);
        return res.status(200).json(await stats([7, 30, 90].includes(days) ? days : 30));
      }
      if (view === "leads") return res.status(200).json(await listLeads());
      if (view === "products") return res.status(200).json({ products: await readSettings() });
      return res.status(404).json({ error: "unknown_view" });
    }
    if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
    if (!sameOrigin(req)) return res.status(403).json({ error: "Forbidden" });
    const body = readBody(req);
    if (!body) return res.status(400).json({ error: "Invalid request" });
    if (body.action === "login") return await login(req, res, body);
    if (!(await signedIn(req))) return res.status(401).json({ error: "signed_out" });

    const id = String(body.id ?? "");
    switch (body.action) {
      case "logout":
        await run([["DEL", sessionKey(cookie(req, ADMIN_COOKIE))]]);
        setCookie(res, "", 0);
        return res.status(200).json({ ok: true });
      case "lead-status": {
        const status = String(body.status);
        if (!LEAD_ID.test(id) || !["new", "replied", "closed"].includes(status)) return res.status(400).json({ error: "Invalid request" });
        return (await setLeadStatus(id, status as LeadStatus)) ? res.status(200).json({ ok: true }) : res.status(404).json({ error: "not_found" });
      }
      case "lead-delete":
        if (!LEAD_ID.test(id)) return res.status(400).json({ error: "Invalid request" });
        await deleteLead(id);
        return res.status(200).json({ ok: true });
      case "products": {
        const s = cleanSettings(body.products);
        if (!s) return res.status(400).json({ error: "Invalid request" });
        await writeSettings(s);
        return res.status(200).json({ products: s });
      }
    }
    return res.status(400).json({ error: "unknown_action" });
  } catch (e) {
    console.error("admin", String(e).slice(0, 200));
    return res.status(502).json({ error: "store_failed" });
  }
}
