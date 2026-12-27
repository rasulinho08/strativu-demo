import { useEffect, useState, type ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, Check, Eye, Inbox, MousePointerClick, Users, X } from "lucide-react";
import { localizeProduct, products } from "../app/data/products";
import { productSlug } from "../app/lib/siteProducts";
import { get, getPublic, type Named, type Stats } from "./api";
import { topicText } from "./Leads";
import { Choice, Failed, Loading, Panel, dayText, num, timeText, useLoad } from "./ui";

const PAGES: Record<string, string> = {
  "/": "Ana səhifə",
  "/products": "Məhsullar",
  "/products/grc360": "GRC360",
  "/products/grc360/early-access": "GRC360 erkən giriş",
  "/products/hackos": "HackOS",
  "/products/uniaz": "UniAz",
  "/products/argos": "Argos",
  "/about": "Haqqımızda",
  "/contact": "Əlaqə",
  "/contact/thank-you": "Müraciət göndərildi",
  "/trust": "Təhlükəsizlik",
  "/privacy": "Məxfilik siyasəti",
  "/terms": "İstifadə şərtləri",
  "/cookies": "Cookie siyasəti",
  other: "Olmayan səhifələr (404)",
};
/* Azerbaijani names of the likeliest countries; not every browser knows them. */
const COUNTRIES: Record<string, string> = { AZ: "Azərbaycan", TR: "Türkiyə", US: "ABŞ", DE: "Almaniya", GB: "Böyük Britaniya", RU: "Rusiya", GE: "Gürcüstan", KZ: "Qazaxıstan", UZ: "Özbəkistan", UA: "Ukrayna", FR: "Fransa", NL: "Niderland", AE: "BƏƏ", PL: "Polşa", IT: "İtaliya", ES: "İspaniya", IN: "Hindistan", CN: "Çin", IL: "İsrail", CA: "Kanada" };
const country = (code: string) => {
  let name = COUNTRIES[code];
  if (!name)
    try {
      name = new Intl.DisplayNames(["az", "en"], { type: "region" }).of(code) ?? code;
    } catch {
      name = code;
    }
  const flag = String.fromCodePoint(...[...code].map((c) => 127397 + c.charCodeAt(0)));
  return `${flag} ${name}`;
};
const source = (x: string) => ({ direct: "Birbaşa və ya bilinmir", "l.instagram.com": "Instagram", "instagram.com": "Instagram", "linkedin.com": "LinkedIn", "lnkd.in": "LinkedIn", "google.com": "Google", "l.facebook.com": "Facebook" })[x] ?? x;

const share = (n: number, all: number) => (n && n / all < 0.01 ? "<1%" : `${Math.round((n / all) * 100)}%`);

/* ── Key numbers ── */
function Figure({ icon, label, now, before, range, line }: { icon: ReactNode; label: string; now: number; before?: number; range: number; line?: number[] }) {
  const diff = before === undefined ? null : now - before;
  const max = Math.max(1, ...(line ?? []));
  const pts = line && line.filter(Boolean).length > 2 ? line.map((v, i) => `${(i / (line.length - 1)) * 100},${30 - (v / max) * 26}`).join(" ") : "";
  return (
    <div className="flex flex-col overflow-hidden rounded-[var(--r-xl)] border border-line bg-surface p-4 md:p-5">
      <dt className="flex items-center gap-3 text-[14.5px] font-medium leading-[1.35] text-ink-2">
        <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-[var(--r-sm)] bg-brand-soft text-brand-ink">
          {icon}
        </span>
        {label}
      </dt>
      <dd className="tabular mt-4 text-[38px] font-semibold leading-none tracking-[-0.035em] text-ink">{num(now)}</dd>
      <dd className="mt-3 flex flex-wrap items-center gap-x-1 text-[13.5px] leading-[1.4] text-ink-3">
        {diff === null ? (
          range === 1 ? "Müqayisə sabahdan" : "Müqayisə üçün data hələ azdır"
        ) : (
          <>
            {diff !== 0 && (
              <span className={`inline-flex items-center font-medium ${diff > 0 ? "text-ok" : "text-warn"}`}>
                {diff > 0 ? <ArrowUpRight aria-hidden className="h-4 w-4" /> : <ArrowDownRight aria-hidden className="h-4 w-4" />}
                {num(Math.abs(diff))} {diff > 0 ? "çox" : "az"}
              </span>
            )}
            {diff === 0 && "Dəyişməyib"}
            <span>{range === 1 ? "dünəndən" : `əvvəlki ${range} gündən`}</span>
          </>
        )}
      </dd>
      {pts && (
        <svg aria-hidden viewBox="0 0 100 30" preserveAspectRatio="none" className="-mx-5 -mb-5 mt-auto h-14 w-[calc(100%+40px)] shrink-0 pt-3">
          <polygon points={`0,30 ${pts} 100,30`} fill="var(--brand)" opacity={0.09} />
          <polyline points={pts} fill="none" stroke="var(--brand)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" opacity={0.55} />
        </svg>
      )}
    </div>
  );
}

/* ── Columns ── */
type Bar = { key: string; label: string; value: number; text: string; later?: boolean };
function Columns({ title, bars, ends, first }: { title: string; bars: Bar[]; ends: string[]; first: number }) {
  const [at, setAt] = useState<number | null>(null);
  const max = Math.max(...bars.map((b) => b.value));
  const top = max <= 4 ? 4 : Math.ceil(max / 4) * 4;
  const shown = bars[at ?? first] ?? bars[bars.length - 1];
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="text-[17px] font-semibold text-ink">{title}</h2>
        <p aria-live="polite" className="text-[14.5px] text-ink-2">
          <span className="font-semibold text-ink">{shown.label}:</span> {shown.text}
        </p>
      </div>
      <div className="mt-7 flex gap-3">
        <div aria-hidden className="tabular relative w-7 text-right text-[12.5px] text-ink-3">
          {[4, 2, 0].map((k) => (
            <span key={k} className="absolute right-0 -translate-y-1/2" style={{ top: `${100 - k * 25}%` }}>
              {num((top / 4) * k)}
            </span>
          ))}
        </div>
        <div className="relative h-56 min-w-0 flex-1">
          {[0, 50, 100].map((y) => (
            <div key={y} aria-hidden className="absolute inset-x-0 border-t border-line" style={{ top: `${y}%` }} />
          ))}
          <ul className="absolute inset-0 flex" onPointerLeave={() => setAt(null)}>
            {bars.map((b, i) => (
              <li key={b.key} className="h-full min-w-0 flex-1">
                <button
                  type="button"
                  aria-label={`${b.label}: ${b.text}`}
                  onPointerEnter={() => setAt(i)}
                  onFocus={() => setAt(i)}
                  onBlur={() => setAt(null)}
                  className={`flex h-full w-full items-end justify-center px-[12%] transition-colors focus-visible:outline-2 focus-visible:outline-brand ${at === i ? "bg-surface-2" : ""}`}
                >
                  <span
                    className={`block w-full max-w-11 rounded-t-[5px] ${b.value ? "bg-brand" : b.later ? "bg-transparent" : "bg-line-strong"}`}
                    style={{ height: b.value ? `${(b.value / top) * 100}%` : 3 }}
                  />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div aria-hidden className="ml-10 mt-2.5 flex justify-between text-[12.5px] text-ink-3">
        {ends.map((e, i) => (
          <span key={i}>{e}</span>
        ))}
      </div>
    </>
  );
}

/* ── Ranked lists ── */
function Ranked({ title, items, name = (x) => x, empty, className }: { title: string; items: Named[]; name?: (x: string) => string; empty: string; className?: string }) {
  // Two addresses of the same place (m. and www., apps) are shown as one
  const merged = Object.values(
    items.reduce<Record<string, Named>>((all, i) => {
      const n = name(i.name);
      all[n] = { name: n, count: (all[n]?.count ?? 0) + i.count };
      return all;
    }, {}),
  ).sort((a, b) => b.count - a.count);
  const all = merged.reduce((n, i) => n + i.count, 0);
  return (
    <Panel title={title} className={className}>
      {merged.length ? (
        <ul className="mt-4 space-y-1.5">
          {merged.slice(0, 7).map((i) => (
            <li key={i.name} className="relative flex min-h-10 items-center justify-between gap-4 overflow-hidden rounded-[var(--r-xs)] px-3 text-[14.5px]">
              <span aria-hidden className="absolute inset-y-0 left-0 rounded-[var(--r-xs)] bg-brand-soft" style={{ width: `${(i.count / merged[0].count) * 100}%` }} />
              <span className="relative min-w-0 truncate leading-[1.5] text-ink" title={i.name}>
                {i.name}
              </span>
              <span className="tabular relative shrink-0 text-ink-2">
                <span className="font-semibold text-ink">{num(i.count)}</span> <span className="inline-block w-10 text-right text-[13px]">{share(i.count, all)}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-[14.5px] leading-[1.6] text-ink-3">{empty}</p>
      )}
    </Panel>
  );
}

/** One bar split in parts, with the names under it. */
function Split({ label, items, names }: { label: string; items: Named[]; names?: Record<string, string> }) {
  const all = items.reduce((n, i) => n + i.count, 0);
  const shade = [1, 0.62, 0.38, 0.24, 0.16];
  const parts = items.slice(0, 5);
  return (
    <div>
      <h3 className="text-[14px] text-ink-2">{label}</h3>
      {all ? (
        <>
          <div aria-hidden className="mt-2 flex h-3 gap-0.5 overflow-hidden rounded-full">
            {parts.map((i, k) => (
              <span key={i.name} className="bg-brand" style={{ width: `${(i.count / all) * 100}%`, opacity: shade[k] }} />
            ))}
          </div>
          <ul className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-[14px] text-ink-2">
            {parts.map((i, k) => (
              <li key={i.name} className="flex items-center gap-2">
                <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-brand" style={{ opacity: shade[k] }} />
                {names?.[i.name] ?? i.name} <span className="tabular font-semibold text-ink">{share(i.count, all)}</span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="mt-2 h-3 rounded-full bg-surface-2" />
      )}
    </div>
  );
}

/* ── Interest in each product ── */
const host = (url?: string) => (url ? new URL(url).hostname.replace("www.", "") : "");
function ProductInterest({ s }: { s: Stats }) {
  const count = (list: Named[], name: string) => list.find((i) => i.name === name)?.count ?? 0;
  const cell = "tabular py-3 xl:py-[23px] text-right text-[16px] font-semibold text-ink";
  return (
    <Panel title="Məhsullara maraq" note="Neçə dəfə baxılıb, öz saytına keçilib və müraciət gəlib">
      <table className="mt-4 w-full">
        <thead>
          <tr className="text-[13px] text-ink-3 [&>th]:pb-2 [&>th]:font-medium">
            <th className="text-left">Məhsul</th>
            <th className="w-[19%] text-right">Baxış</th>
            <th className="w-[19%] text-right">Sayta keçid</th>
            <th className="w-[21%] text-right">Müraciət</th>
          </tr>
        </thead>
        <tbody>
          {products.map((base) => {
            const slug = productSlug(base);
            const p = localizeProduct(base, "az");
            return (
              <tr key={slug} className="border-t border-line">
                <th scope="row" className="py-3 text-left xl:py-[19px]">
                  <span className="flex items-center gap-3 text-[15.5px] font-semibold text-ink">
                    {p.mark && <img src={p.mark.src} alt="" width={32} height={32} className="h-9 w-9 shrink-0 rounded-[var(--r-xs)] object-contain max-sm:hidden" />}
                    {p.name}
                  </span>
                </th>
                <td className={cell}>{num(count(s.pages, `/products/${slug}`))}</td>
                <td className={cell}>{p.site ? num(count(s.sites, host(p.site))) : <span className="text-[13.5px] font-normal text-ink-3">saytı yoxdur</span>}</td>
                <td className={cell}>{slug in s.asks ? num(s.asks[slug]) : <span className="text-[13.5px] font-normal text-ink-3">forması yoxdur</span>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Panel>
  );
}

function LatestLeads({ s }: { s: Stats }) {
  return (
    <Panel>
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-[17px] font-semibold text-ink">Son müraciətlər</h2>
        <a href="#muracietler" className="link-line text-[14.5px] font-medium text-brand-ink">
          Hamısı
        </a>
      </div>
      {s.latest.length ? (
        <ul className="mt-3">
          {s.latest.map((l) => (
            <li key={l.id} className="border-t border-line py-3 first:border-t-0">
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate text-[15px] font-semibold leading-[1.5] text-ink">{l.name}</span>
                {l.status === "new" && <span className="shrink-0 rounded-full bg-brand-soft px-2.5 text-[13px] font-medium leading-[1.8] text-brand-ink">Yeni</span>}
              </div>
              <p className="truncate text-[14px] leading-[1.5] text-ink-2">{[topicText(l.topic), l.company].filter(Boolean).join(", ")}</p>
              <p className="text-[13px] text-ink-3">{timeText(l.at)}</p>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-5 flex items-start gap-4">
          <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface-2 text-ink-3">
            <Inbox className="h-5 w-5" strokeWidth={1.75} />
          </span>
          <p className="text-[14.5px] leading-[1.6] text-ink-2">Bu gündən gələn hər müraciət burada çıxacaq. Yoxlamaq üçün saytın əlaqə formasından özünüzə bir test mesajı göndərin.</p>
        </div>
      )}
    </Panel>
  );
}

/* ── What is live elsewhere ── */
type Community = {
  events: { id: string; slug: string; title: string; startsAt: string; location: string }[];
  posts: { id: string; slug: string; title: string; author: string; publishedAt: string }[];
};
type Instagram = { posts: { id: string; image: string; caption: string; permalink: string; timestamp: string }[] };

function Channels({ mail, since }: { mail: boolean; since: string }) {
  const community = useLoad(() => getPublic<Community>("/api/community"), []);
  const insta = useLoad(() => getPublic<Instagram>("/api/instagram"), []);
  const c = community.data;
  const items = c ? [...c.events.map((e) => ({ id: e.id, kind: "Tədbir", title: e.title, note: timeText(Date.parse(e.startsAt)) })), ...c.posts.map((p) => ({ id: p.id, kind: "Yazı", title: p.title, note: `${p.author}, ${timeText(Date.parse(p.publishedAt))}` }))] : [];
  const posts = insta.data?.posts ?? [];
  const state = [
    { ok: true, label: "Baza", text: "qoşulub" },
    { ok: mail, label: "Müraciətlərin mailə göndərilməsi", text: mail ? "açar qoşulub" : "açar yoxdur" },
    { ok: Boolean(c && items.length), label: "Community", text: community.loading ? "yoxlanılır" : items.length ? "cavab verir" : "data gəlmir", wait: community.loading },
    { ok: posts.length > 0, label: "Instagram", text: insta.loading ? "yoxlanılır" : posts.length ? "postlar gəlir" : "postlar gəlmir", wait: insta.loading },
  ];
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <Panel title="Community-də indi">
        {items.length ? (
          <ul className="mt-3">
            {items.slice(0, 4).map((i) => (
              <li key={i.id} className="border-t border-line py-3 first:border-t-0">
                <p className="text-[15px] font-medium leading-[1.45] text-ink">{i.title}</p>
                <p className="mt-0.5 text-[13.5px] leading-[1.5] text-ink-3">
                  {i.kind}, {i.note}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-[14.5px] text-ink-3">{community.loading ? "Yüklənir…" : "İndi göstəriləcək tədbir və yazı yoxdur."}</p>
        )}
      </Panel>
      <Panel title="Instagram-da son postlar">
        {posts.length ? (
          <ul className="mt-4 grid grid-cols-3 gap-2">
            {posts.slice(0, 6).map((p) => (
              <li key={p.id}>
                <a href={p.permalink} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-[var(--r-xs)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
                  <img src={p.image} alt={p.caption || "Instagram postu"} loading="lazy" className="aspect-square w-full bg-surface-2 object-cover" />
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-[14.5px] text-ink-3">{insta.loading ? "Yüklənir…" : "Postlar gəlmir. Instagram açarının vaxtı bitmiş ola bilər."}</p>
        )}
      </Panel>
      <Panel title="Sistem">
        <ul className="mt-3">
          {state.map((x) => (
            <li key={x.label} className="flex items-center gap-3 border-t border-line py-3 text-[14.5px] leading-[1.45] first:border-t-0">
              <span aria-hidden className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${x.wait ? "bg-surface-2 text-ink-3" : x.ok ? "bg-ok-soft text-ok" : "bg-warn-soft text-warn"}`}>
                {x.ok || x.wait ? <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> : <X className="h-3.5 w-3.5" strokeWidth={2.5} />}
              </span>
              <span className="text-ink">{x.label}</span>
              <span className="ml-auto text-right text-ink-3">{x.text}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 border-t border-line pt-3 text-[13.5px] leading-[1.55] text-ink-3">Baxışlar {dayText(since)} tarixindən sayılır.</p>
      </Panel>
    </div>
  );
}

const hh = (h: number) => `${String(h).padStart(2, "0")}:00`;

export function Statistics({ onNew }: { onNew?: (n: number) => void }) {
  const [days, setDays] = useState(0); // 0: the server picks (today in the first days, then 30)
  const { data, error, loading, again } = useLoad(() => get<Stats>(`view=stats${days ? `&days=${days}` : ""}`), [days]);
  useEffect(() => {
    if (data) onNew?.(data.newLeads);
  }, [data, onNew]);
  const range = days || data?.range || 1;
  const hourNow = (new Date().getUTCHours() + 4) % 24;
  const icon = "h-[18px] w-[18px]";
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-ink">Ümumi baxış</h1>
          <p className="mt-1 text-[15px] text-ink-2">strativu.com-da nə baş verir</p>
        </div>
        <Choice label="Müddət" value={range} onChange={setDays} options={[1, 7, 30, 90].map((d) => ({ value: d, label: d === 1 ? "Bu gün" : `${d} gün` }))} />
      </div>
      {Boolean(error) && <Failed error={error} retry={again} />}
      {!data && loading && <Loading />}
      {data && (
        <div className={`space-y-5 transition-opacity ${loading ? "opacity-60" : ""}`}>
          <dl className="grid grid-cols-2 gap-3 md:gap-5 xl:grid-cols-4">
            <Figure icon={<Users className={icon} />} label="Ziyarətçi" now={data.now.people} before={data.before?.people} range={data.range} line={data.range > 1 ? data.days.map((d) => d.people) : undefined} />
            <Figure icon={<Eye className={icon} />} label="Səhifə baxışı" now={data.now.views} before={data.before?.views} range={data.range} line={data.range > 1 ? data.days.map((d) => d.views) : data.hours.slice(0, hourNow + 1)} />
            <Figure icon={<MousePointerClick className={icon} />} label="Digər saytlarımıza keçid" now={data.now.out} before={data.before?.out} range={data.range} />
            <Figure icon={<Inbox className={icon} />} label="Müraciət" now={data.now.leads} before={data.before?.leads} range={data.range} />
          </dl>

          <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Panel>
              {data.range === 1 ? (
                <Columns
                  title="Bu gün, saat-saat"
                  first={hourNow}
                  bars={data.hours.map((v, h) => ({ key: String(h), label: hh(h), value: v, text: `${num(v)} baxış`, later: h > hourNow }))}
                  ends={["00:00", "06:00", "12:00", "18:00", "23:00"]}
                />
              ) : (
                <Columns
                  key={data.range}
                  title="Gün-gün ziyarətçilər"
                  first={data.days.length - 1}
                  bars={data.days.map((d) => ({ key: d.date, label: dayText(d.date), value: d.people, text: `${num(d.people)} ziyarətçi, ${num(d.views)} baxış` }))}
                  ends={data.days.length > 1 ? [dayText(data.days[0].date), dayText(data.days[data.days.length - 1].date)] : [dayText(data.days[0].date)]}
                />
              )}
            </Panel>
            <LatestLeads s={data} />
          </div>

          <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <ProductInterest s={data} />
            <Panel title="Nə ilə girirlər">
              <div className="mt-5 space-y-6">
                <Split label="Cihaz" items={data.devices} names={{ mobile: "Telefon", desktop: "Kompüter" }} />
                <Split label="Sistem" items={data.systems} names={{ other: "Digər" }} />
                <Split label="Brauzer" items={data.browsers} names={{ other: "Digər" }} />
                <Split label="Dil" items={data.langs} names={{ az: "Azərbaycan", en: "İngilis" }} />
              </div>
            </Panel>
          </div>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            <Ranked title="Səhifələr" items={data.pages} name={(p) => PAGES[p] ?? p} empty="Kimsə saytı açanda baxdığı səhifə burada çıxacaq." />
            <Ranked title="Haradan gəlirlər" items={data.from} name={source} empty="Google, LinkedIn, Instagram və başqa saytlardan gələnlər burada çıxacaq." />
            <Ranked title="Ölkələr" items={data.countries} name={country} empty="Ziyarətçilərin ölkələri burada çıxacaq." className="md:max-xl:col-span-2" />
          </div>

          {data.range > 1 && (
            <Panel>
              <Columns title="Ən çox hansı saatda girirlər" first={data.hours.indexOf(Math.max(...data.hours))} bars={data.hours.map((v, h) => ({ key: String(h), label: hh(h), value: v, text: `${num(v)} baxış` }))} ends={["00:00", "06:00", "12:00", "18:00", "23:00"]} />
            </Panel>
          )}

          <Channels mail={data.mail} since={data.since} />
          <p className="max-w-[80ch] text-[13.5px] leading-[1.6] text-ink-3">
            Eyni adam gündə bir dəfə sayılır. Panelə girdiyiniz brauzerdən öz baxışlarınız, botlar və izlənmək istəməyən brauzerlər sayılmır.
          </p>
        </div>
      )}
    </div>
  );
}
