/**
 * Data store of the admin panel: Upstash Redis over its REST API (no SDK needed).
 * Vercel → Storage → Upstash for Redis → Connect sets the variables by itself. Either pair works:
 *   KV_REST_API_URL + KV_REST_API_TOKEN, or UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN.
 * Keys start with the environment name, so preview deployments never touch the live data.
 */
declare const process: { env: Record<string, string | undefined> };

const url = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
export const storeReady = () => Boolean(url() && token());

export const key = (name: string) => `${process.env.VERCEL_ENV || "local"}:${name}`;

export type Command = (string | number)[];

/** Runs the commands in one request; throws if the store is missing, unreachable or refuses a command. */
export async function run(commands: Command[]): Promise<unknown[]> {
  if (!commands.length) return [];
  if (!storeReady()) throw new Error("store_not_configured");
  const r = await fetch(`${url()!.replace(/\/$/, "")}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
    signal: AbortSignal.timeout(5000),
  });
  if (!r.ok) throw new Error(`store_http_${r.status}`);
  const out = (await r.json()) as { result?: unknown; error?: string }[];
  const failed = out.find((x) => x.error);
  if (failed) throw new Error(`store_command: ${failed.error}`);
  return out.map((x) => x.result);
}

/** "14": the hour in Baku */
export const hour = () => String((new Date().getUTCHours() + 4) % 24).padStart(2, "0");

/** "2026-12-27" in Baku, `back` days ago. */
export function day(back = 0) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Baku", year: "numeric", month: "2-digit", day: "2-digit" }).format(
    new Date(Date.now() - back * 86_400_000),
  );
}
