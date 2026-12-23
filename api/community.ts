/**
 * Vercel serverless function: GET /api/community
 *
 * What is live on community.strativu.com right now: spotlights, upcoming events and the newest posts (public API of
 * strativucommunityback). It runs on the server, so the browser needs no CORS access, and Vercel's CDN keeps the answer:
 * fresh for 5 minutes, then served while it refreshes (the community API may be waking up).
 * If the community does not answer, empty lists come back and the home page hides the section.
 */
const SITE = "https://community.strativu.com";

type Pair = { az: string; en: string };
type Spotlight = { id: string; kicker: Pair; title: Pair; body: Pair; images?: string[]; endsAt: string | null };
type Event = { id: string; slug: string; title: string; summary: string; location: string; startsAt: string; endsAt: string };
type Post = { id: string; slug: string; title: string; authorName: string; publishedAt: string };

async function get<T>(path: string): Promise<T | null> {
  try {
    const r = await fetch(`${SITE}/api/v1${path}`, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(8000) });
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

export default async function handler(_req: unknown, res: {
  setHeader: (k: string, v: string) => void;
  status: (code: number) => { json: (body: unknown) => void };
}) {
  const [spotlights, events, posts] = await Promise.all([
    get<Spotlight[]>("/spotlight"),
    get<{ items: Event[] }>("/events?when=upcoming"),
    get<{ items: Post[] }>("/blog/posts"),
  ]);
  const complete = spotlights && events && posts;
  res.setHeader("Cache-Control", complete ? "s-maxage=300, stale-while-revalidate=86400" : "no-store");
  return res.status(200).json({
    spotlights: (spotlights ?? []).slice(0, 2).map((s) => ({
      id: s.id,
      kicker: s.kicker,
      title: s.title,
      body: s.body,
      endsAt: s.endsAt,
      // The community does not let other sites load its images directly, so its own uploads come through
      // /community-media/:id on this site (vercel.json → rewrites).
      images: (s.images ?? [])
        .filter((u) => u.startsWith("/api/v1/media/"))
        .slice(0, 5)
        .map((u) => u.replace("/api/v1/media/", "/community-media/")),
    })),
    events: (events?.items ?? []).slice(0, 2).map((e) => ({
      id: e.id,
      slug: e.slug,
      title: e.title,
      summary: e.summary,
      location: e.location,
      startsAt: e.startsAt,
      endsAt: e.endsAt,
    })),
    posts: (posts?.items ?? []).slice(0, 2).map((p) => ({ id: p.id, slug: p.slug, title: p.title, author: p.authorName, publishedAt: p.publishedAt })),
  });
}
