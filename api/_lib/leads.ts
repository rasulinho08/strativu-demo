import { randomBytes } from "node:crypto";
import { key, run, storeReady } from "./store.js";

/** Form messages for the admin panel. Deleted by themselves after 12 months, as the Privacy Policy says. */
export type LeadStatus = "new" | "replied" | "closed";
export type Lead = { id: string; at: number; status: LeadStatus; fields: Record<string, string> };

const YEAR = 365 * 86_400;
const MAX = 500;
export const LEAD_ID = /^[a-z0-9]{8,40}$/;

export async function saveLead(fields: Record<string, string>) {
  if (!storeReady()) return;
  const at = Date.now();
  const id = at.toString(36) + randomBytes(6).toString("hex");
  const lead: Lead = { id, at, status: "new", fields };
  await run([
    ["SET", key(`lead:${id}`), JSON.stringify(lead), "EX", YEAR],
    ["ZADD", key("leads"), at, id],
    ["ZREMRANGEBYSCORE", key("leads"), "-inf", at - YEAR * 1000],
  ]);
}

export async function listLeads(): Promise<{ total: number; leads: Lead[] }> {
  const [ids, total] = (await run([
    ["ZREVRANGE", key("leads"), 0, MAX - 1],
    ["ZCARD", key("leads")],
  ])) as [string[], number];
  if (!ids.length) return { total: 0, leads: [] };
  const [rows] = (await run([["MGET", ...ids.map((id) => key(`lead:${id}`))]])) as [(string | null)[]];
  return { total, leads: rows.filter((r): r is string => Boolean(r)).map((r) => JSON.parse(r) as Lead) };
}

export async function setLeadStatus(id: string, status: LeadStatus) {
  const [raw] = await run([["GET", key(`lead:${id}`)]]);
  if (typeof raw !== "string") return false;
  // XX + KEEPTTL: never brings a deleted message back and never extends its 12 months
  const [ok] = await run([["SET", key(`lead:${id}`), JSON.stringify({ ...(JSON.parse(raw) as Lead), status }), "XX", "KEEPTTL"]]);
  return ok === "OK";
}

export const deleteLead = (id: string) =>
  run([
    ["DEL", key(`lead:${id}`)],
    ["ZREM", key("leads"), id],
  ]);
