import { createHash, randomBytes } from "node:crypto";
import { ADMIN_COOKIE, clientIp, cookie, header, readBody, sameOrigin, type Req, type Res } from "./_lib/http.js";
import { COUNTED_PAGES, COUNTED_SITES } from "./_lib/pages.js";
import { day, hour, key, run, storeReady } from "./_lib/store.js";

/**
 * POST /api/track: counts a page view or a press on a link to another site. No cookies, no profiles.
 * Only totals by day and hour are stored. To count a person once a day, the IP address and browser name are turned into a code with a
 * random key that changes every day and is deleted after two; the address itself is never stored.
 */
const KEEP = 400 * 86_400;
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python|axios|node-fetch/i;
const HOST = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/;
const SYSTEMS: [RegExp, string][] = [[/iphone|ipad|ipod/i, "iOS"], [/android/i, "Android"], [/windows/i, "Windows"], [/mac os/i, "macOS"], [/linux|cros/i, "Linux"]];
// Order matters: Edge and the rest also call themselves Chrome, and Chrome calls itself Safari.
const BROWSERS: [RegExp, string][] = [[/instagram|fban|fbav|linkedinapp/i, "Tətbiq içindən"], [/edg/i, "Edge"], [/opr\/|opera/i, "Opera"], [/samsungbrowser/i, "Samsung"], [/yabrowser/i, "Yandex"], [/firefox|fxios/i, "Firefox"], [/chrome|crios/i, "Chrome"], [/safari/i, "Safari"]];
const nameOf = (list: [RegExp, string][], ua: string) => list.find(([re]) => re.test(ua))?.[1] ?? "other";
let salt = { day: "", value: "" };

async function dailySalt(today: string) {
  if (salt.day === today) return salt.value;
  const k = key(`salt:${today}`);
  const [, value] = await run([
    ["SET", k, randomBytes(24).toString("hex"), "NX", "EX", 2 * 86_400],
    ["GET", k],
  ]);
  salt = { day: today, value: String(value) };
  return salt.value;
}

export default async function handler(req: Req, res: Res) {
  res.setHeader("Cache-Control", "no-store");
  const done = () => res.status(200).json({ ok: true });
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!sameOrigin(req)) return res.status(403).json({ error: "Forbidden" });
  const ua = header(req, "user-agent");
  // Not counted: bots, the admin's own visits, browsers that ask not to be tracked.
  if (!storeReady() || !ua || BOT.test(ua) || cookie(req, ADMIN_COOKIE) || header(req, "dnt") === "1" || header(req, "sec-gpc") === "1") return done();
  const body = readBody(req);
  if (!body) return res.status(400).json({ error: "Invalid request" });

  const fields: string[] = [];
  if (body.type === "out") {
    const site = String(body.site ?? "").replace(/^www\./, "");
    if (!COUNTED_SITES.includes(site)) return done();
    fields.push("out", `out:${site}`);
  } else {
    const path = String(body.path ?? "");
    const az = path === "/az" || path.startsWith("/az/");
    const page = (az ? path.slice(3) || "/" : path).replace(/(.)\/$/, "$1");
    const country = header(req, "x-vercel-ip-country");
    const from = String(body.from ?? "").toLowerCase().replace(/^www\./, "");
    fields.push("views", `page:${COUNTED_PAGES.includes(page) ? page : "other"}`, `lang:${az ? "az" : "en"}`, `device:${/mobi|android|iphone|ipad/i.test(ua) ? "mobile" : "desktop"}`);
    fields.push(`hour:${hour()}`, `system:${nameOf(SYSTEMS, ua)}`, `browser:${nameOf(BROWSERS, ua)}`);
    if (/^[A-Z]{2}$/.test(country)) fields.push(`country:${country}`);
    if (body.first === true) fields.push(from.length <= 60 && HOST.test(from) ? `from:${from}` : "from:direct");
  }

  try {
    const today = day();
    const visitor = createHash("sha256").update(`${await dailySalt(today)}|${clientIp(req)}|${ua}`).digest("base64url").slice(0, 22);
    const limit = key(`limit:track:${visitor}`);
    const [count] = await run([["INCR", limit], ["EXPIRE", limit, 60, "NX"]]);
    if (Number(count) > 40) return done();
    const stats = key(`stats:${today}`);
    const people = key(`people:${today}`);
    await run([
      ...fields.map((f) => ["HINCRBY", stats, f, 1]),
      ["EXPIRE", stats, KEEP],
      ["SET", key("since"), today, "NX"],
      ["PFADD", people, visitor],
      ["EXPIRE", people, KEEP],
    ]);
  } catch (e) {
    console.error("track", String(e).slice(0, 200));
  }
  return done();
}
