export type Req = {
  method?: string;
  url?: string;
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
  headers?: Record<string, string | string[] | undefined>;
};
export type Res = {
  setHeader: (k: string, v: string) => void;
  status: (code: number) => { json: (body: unknown) => void };
};

export const header = (req: Req, k: string) => {
  const v = req.headers?.[k];
  return (Array.isArray(v) ? v[0] : v) ?? "";
};

/** The request comes from a page of this same site (browsers always send Origin with POST). */
export function sameOrigin(req: Req) {
  try {
    return new URL(header(req, "origin")).host === header(req, "host");
  } catch {
    return false;
  }
}

export function readBody(req: Req): Record<string, unknown> | null {
  try {
    const b = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    return b && typeof b === "object" && !Array.isArray(b) ? (b as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export const clientIp = (req: Req) => header(req, "x-real-ip") || header(req, "x-forwarded-for").split(",")[0].trim() || "unknown";

/** Name of the admin session cookie (api/admin.ts). Visitors never get a cookie. */
export const ADMIN_COOKIE = "__Host-strativu_admin";
export function cookie(req: Req, name: string) {
  for (const part of header(req, "cookie").split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return "";
}
