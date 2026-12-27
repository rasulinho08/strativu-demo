import type { ProductSettings } from "../app/lib/siteProducts";

export type Named = { name: string; count: number };
export type Totals = { people: number; views: number; out: number; leads: number };
export type Stats = {
  days: { date: string; people: number; views: number }[];
  now: Totals;
  before: Totals | null;
  pages: Named[];
  from: Named[];
  countries: Named[];
  sites: Named[];
  langs: Named[];
  devices: Named[];
};
export type LeadStatus = "new" | "replied" | "closed";
export type Lead = { id: string; at: number; status: LeadStatus; fields: Record<string, string> };
export type Saved = { products: ProductSettings | null };

export class ApiError extends Error {
  constructor(public status: number, public code: string, public missing: string[] = []) {
    super(code);
  }
}

async function call<T>(input: string, init?: RequestInit): Promise<T> {
  const r = await fetch(input, { credentials: "same-origin", ...init }).catch(() => null);
  if (!r) throw new ApiError(0, "network");
  const body = (await r.json().catch(() => null)) as (T & { error?: string; missing?: string[] }) | null;
  if (!r.ok || !body) {
    // the 12-hour session ended while the panel was open
    if (r.status === 401 && body?.error === "signed_out") window.dispatchEvent(new Event("admin:signed-out"));
    throw new ApiError(r.status, body?.error ?? "unknown", body?.missing);
  }
  return body;
}
export const get = <T,>(query: string) => call<T>(`/api/admin?${query}`);
export const post = <T,>(data: Record<string, unknown>) =>
  call<T>("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
