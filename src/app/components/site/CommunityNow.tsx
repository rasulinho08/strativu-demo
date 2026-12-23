import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { useLang, useT, type Pair } from "../../i18n";
import { Container } from "./primitives";
import { Reveal } from "./Reveal";

/**
 * "Now in the community": the live spotlight of community.strativu.com with its posters, plus up to two more items
 * (upcoming events first, then the newest posts). Everything links to the community site. Data: /api/community.
 * Nothing live or no answer: the section is not shown.
 */
const SITE = "https://community.strativu.com";

type Data = {
  spotlights: { id: string; kicker: Pair<string>; title: Pair<string>; body: Pair<string>; endsAt: string | null; images: string[] }[];
  events: { id: string; slug: string; title: string; summary: string; location: string; startsAt: string; endsAt: string }[];
  posts: { id: string; slug: string; title: string; author: string; publishedAt: string }[];
};

const MONTHS = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  az: ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avqust", "sentyabr", "oktyabr", "noyabr", "dekabr"],
};
/** Date in Baku time; written out by hand because not every browser knows Azerbaijani month names. */
function day(iso: string, lang: "en" | "az", time = false) {
  const d = new Date(new Date(iso).getTime() + 4 * 3600_000);
  const hm = time ? `, ${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}` : "";
  return `${d.getUTCDate()} ${MONTHS[lang][d.getUTCMonth()]}${hm}`;
}
function left(ms: number, lang: "en" | "az") {
  const m = Math.max(1, Math.floor(ms / 60_000));
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  const u = lang === "az" ? [" gün", " saat", " dəqiqə"] : [d === 1 ? " day" : " days", h === 1 ? " hour" : " hours", " min"];
  return d ? `${d}${u[0]} ${h}${u[1]}` : h ? `${h}${u[1]} ${m % 60}${u[2]}` : `${m}${u[2]}`;
}

export function CommunityNow() {
  const [data, setData] = useState<Data | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const lang = useLang();
  const t = useT();

  useEffect(() => {
    let alive = true;
    fetch("/api/community")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: Data | null) => alive && Array.isArray(d?.spotlights) && setData(d))
      .catch(() => {});
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, []);

  if (!data) return null;
  const home = `${SITE}/${lang}`;
  const spots = data.spotlights.filter((s) => !s.endsAt || new Date(s.endsAt).getTime() > now);
  const events = data.events.filter((e) => new Date(e.endsAt).getTime() > now);

  type Item = { id: string; tag: string; title: string; note: string; href: string };
  const items: Item[] = [
    ...spots.slice(1).map((s) => ({ id: s.id, tag: s.kicker[lang], title: s.title[lang], note: s.endsAt ? t({ en: `Until ${day(s.endsAt, "en", true)}`, az: `Son tarix: ${day(s.endsAt, "az", true)}` }) : "", href: home })),
    ...events.map((e) => ({
      id: e.id,
      tag: t({ en: "Event", az: "Tədbir" }),
      title: e.title,
      note: [day(e.startsAt, lang, true), e.location].filter(Boolean).join(", "),
      href: `${home}/events/${e.slug}`,
    })),
    ...data.posts.map((p) => ({ id: p.id, tag: t({ en: "New post", az: "Yeni məqalə" }), title: p.title, note: `${p.author}, ${day(p.publishedAt, lang)}`, href: `${home}/blog/${p.slug}` })),
  ];
  const main = spots[0];
  if (!main && !items.length) return null;
  const newTab = <span className="sr-only">{t({ en: " (opens in a new tab)", az: " (yeni tabda açılır)" })}</span>;

  return (
    <section className="overflow-x-clip pt-20 md:pt-28" aria-labelledby="community-now">
      <Container>
        <Reveal>
          <div className={`grid items-center gap-x-14 gap-y-10 ${main?.images.length ? "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]" : ""}`}>
            {main && main.images.length > 0 && <Posters images={main.images} title={main.title[lang]} />}
            <div>
              <h2 id="community-now" className="flex items-center gap-2.5 text-[15px] font-semibold text-brand-ink">
                <span aria-hidden className="relative flex h-2.5 w-2.5">
                  <span className="absolute inset-0 rounded-full bg-ok opacity-60 motion-safe:animate-ping" />
                  <span className="relative h-2.5 w-2.5 rounded-full bg-ok" />
                </span>
                {t({ en: "Now in Strativu Community", az: "İndi Strativu Community-də" })}
              </h2>
              {main && (
                <>
                  <h3 className="t-h2 mt-5 text-ink">{main.title[lang]}</h3>
                  <p className="mt-5 max-w-[56ch] text-[17px] leading-[1.65] text-ink-2">{main.body[lang]}</p>
                  <p className="mt-5 text-[15px] text-ink-2">
                    <span className="font-semibold text-ink">{main.kicker[lang]}</span>
                    {main.endsAt && (
                      <>
                        {". "}
                        {t({ en: "Closes in", az: "Bitməsinə" })} <span className="font-semibold tabular-nums text-ink">{left(new Date(main.endsAt).getTime() - now, lang)}</span>
                        {t({ en: "", az: " qalıb" })} ({day(main.endsAt, lang, true)})
                      </>
                    )}
                  </p>
                </>
              )}
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
                <a
                  href={home}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-brand px-6 text-[15px] font-medium text-on-brand transition-colors hover:bg-brand-hover"
                >
                  {t({ en: "Open the community", az: "Community-yə keç" })}
                  {newTab}
                  <span aria-hidden>↗</span>
                </a>
                <a href={`${home}/signup`} target="_blank" rel="noopener" className="link-line text-[15px] font-medium text-brand-ink">
                  {t({ en: "Become a member", az: "Üzv ol" })}
                  {newTab}
                </a>
              </div>
              {items.length > 0 && (
                <ul className="mt-9 border-b border-line">
                  {items.slice(0, 2).map((it) => (
                    <li key={it.id} className="border-t border-line">
                      <a href={it.href} target="_blank" rel="noopener" className="group flex items-baseline gap-4 py-4">
                        <span className="w-[92px] shrink-0 text-[13px] font-medium text-ink-3">{it.tag}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[16px] font-medium leading-[1.4] text-ink transition-colors group-hover:text-brand-ink">{it.title}</span>
                          <span className="mt-1 block text-[14px] text-ink-3">{it.note}</span>
                        </span>
                        {newTab}
                        <span aria-hidden className="text-ink-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                          ↗
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

/** The posters as a small fanned pile; the front one goes to the back every few seconds or when pressed. */
function Posters({ images, title }: { images: string[]; title: string }) {
  const [front, setFront] = useState(0);
  const [hold, setHold] = useState(false);
  const reduce = useReducedMotion();
  const t = useT();
  const n = images.length;
  useEffect(() => {
    if (n < 2 || reduce || hold) return;
    const id = window.setInterval(() => !document.hidden && setFront((f) => (f + 1) % n), 4500);
    return () => window.clearInterval(id);
  }, [n, reduce, hold]);
  return (
    <button
      type="button"
      onClick={() => setFront((f) => (f + 1) % n)}
      onPointerEnter={() => setHold(true)}
      onPointerLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={() => setHold(false)}
      aria-label={t({ en: `Next poster (${front + 1} of ${n})`, az: `Növbəti poster (${front + 1} / ${n})` })}
      className="relative mx-auto block aspect-[4/5] w-[min(68vw,380px)] -translate-x-[7%] cursor-pointer"
    >
      {images.map((src, i) => {
        const at = (i - front + n) % n; // 0 = front
        const shown = at < 3;
        return (
          <img
            key={src}
            src={src}
            alt={at === 0 ? title : ""}
            loading="lazy"
            decoding="async"
            width={1080}
            height={1350}
            className="absolute inset-0 h-full w-full rounded-[var(--r-lg)] object-cover shadow-[var(--e3)] transition-[transform,opacity] duration-700 ease-out"
            style={{
              zIndex: n - at,
              opacity: shown ? 1 : 0,
              transform: `translate(${at * 7}%, ${at * 1.5}%) rotate(${at * 4}deg) scale(${1 - at * 0.05})`,
            }}
          />
        );
      })}
    </button>
  );
}
