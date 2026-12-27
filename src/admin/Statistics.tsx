import { useState } from "react";
import { get, type Named, type Stats } from "./api";
import { Choice, Failed, Loading, Panel, dayText, num, useLoad } from "./ui";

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
const country = (code: string) => {
  try {
    return new Intl.DisplayNames(["az", "en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
};

function Change({ now, before, days }: { now: number; before?: number; days: number }) {
  if (before === undefined) return <span className="text-ink-3">müqayisə üçün hələ tezdir</span>;
  const diff = now - before;
  return (
    <span className={diff > 0 ? "text-ok" : diff < 0 ? "text-warn" : "text-ink-3"}>
      {diff === 0 ? "dəyişməyib" : `${diff > 0 ? "+" : "−"}${num(Math.abs(diff))}`}
      <span className="text-ink-3">, əvvəlki {days} günə görə</span>
    </span>
  );
}

function Ranked({ title, note, items, name = (x) => x, empty }: { title: string; note?: string; items: Named[]; name?: (x: string) => string; empty: string }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <Panel title={title} note={note}>
      {items.length ? (
        <ul className="mt-4 space-y-3.5">
          {items.map((i) => (
            <li key={i.name}>
              <div className="flex items-baseline justify-between gap-4 text-[14.5px]">
                <span className="min-w-0 truncate leading-[1.5] text-ink" title={name(i.name)}>
                  {name(i.name)}
                </span>
                <span className="tabular font-medium text-ink">{num(i.count)}</span>
              </div>
              <div aria-hidden className="mt-1.5 h-1.5 rounded-full bg-surface-2">
                <div className="h-full rounded-full bg-brand" style={{ width: `${(i.count / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-[14.5px] text-ink-3">{empty}</p>
      )}
    </Panel>
  );
}

/** Columns by day; the number of the day under the pointer (or in focus) is written above them. */
function Days({ days }: { days: Stats["days"] }) {
  const [what, setWhat] = useState<"people" | "views">("people");
  const [at, setAt] = useState<number | null>(null);
  const max = Math.max(1, ...days.map((d) => d[what]));
  const top = max <= 4 ? 4 : Math.ceil(max / 4) * 4;
  const shown = days[at ?? days.length - 1];
  return (
    <Panel>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p aria-live="polite" className="text-[15px] text-ink-2">
          <span className="font-semibold text-ink">{at === null ? "Bu gün" : dayText(shown.date)}:</span> {num(shown.people)} ziyarətçi, {num(shown.views)} baxış
        </p>
        <Choice
          label="Qrafikdə nə göstərilsin"
          value={what}
          onChange={setWhat}
          options={[
            { value: "people", label: "Ziyarətçi" },
            { value: "views", label: "Baxış" },
          ]}
        />
      </div>
      <div className="mt-6 flex gap-3">
        <div aria-hidden className="tabular relative w-8 text-right text-[12.5px] text-ink-3">
          {[4, 2, 0].map((k) => (
            <span key={k} className="absolute right-0 -translate-y-1/2" style={{ top: `${100 - k * 25}%` }}>
              {num((top / 4) * k)}
            </span>
          ))}
        </div>
        <div className="relative h-52 min-w-0 flex-1">
          {[0, 50, 100].map((y) => (
            <div key={y} aria-hidden className="absolute inset-x-0 border-t border-line" style={{ top: `${y}%` }} />
          ))}
          <ul className="absolute inset-0 flex" onPointerLeave={() => setAt(null)}>
            {days.map((d, i) => (
              <li key={d.date} className="h-full min-w-0 flex-1">
                <button
                  type="button"
                  aria-label={`${dayText(d.date)}: ${d.people} ziyarətçi, ${d.views} baxış`}
                  onPointerEnter={() => setAt(i)}
                  onFocus={() => setAt(i)}
                  onBlur={() => setAt(null)}
                  className="group flex h-full w-full items-end px-[12%] focus-visible:outline-2 focus-visible:outline-brand"
                >
                  <span
                    className={`block w-full rounded-t-[3px] transition-colors ${at === i ? "bg-brand-ink" : "bg-brand"}`}
                    style={{ height: `${(d[what] / top) * 100}%`, minHeight: d[what] ? 2 : 0 }}
                  />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div aria-hidden className="ml-11 mt-2.5 flex justify-between text-[12.5px] text-ink-3">
        <span>{dayText(days[0].date)}</span>
        <span className="max-sm:hidden">{dayText(days[Math.floor(days.length / 2)].date)}</span>
        <span>{dayText(days[days.length - 1].date)}</span>
      </div>
    </Panel>
  );
}

const share = (list: Named[], name: string) => {
  const all = list.reduce((n, i) => n + i.count, 0);
  return all ? Math.round(((list.find((i) => i.name === name)?.count ?? 0) / all) * 100) : 0;
};

export function Statistics() {
  const [days, setDays] = useState(30);
  const { data, error, loading, again } = useLoad(() => get<Stats>(`view=stats&days=${days}`), [days]);
  const period = data?.days.length ?? days;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-ink">Statistika</h1>
        <Choice label="Müddət" value={days} onChange={setDays} options={[7, 30, 90].map((d) => ({ value: d, label: `${d} gün` }))} />
      </div>
      {Boolean(error) && <Failed error={error} retry={again} />}
      {!data && loading && <Loading />}
      {data && (
        <div className={`space-y-5 transition-opacity ${loading ? "opacity-60" : ""}`}>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[var(--r-lg)] border border-line bg-line lg:grid-cols-4">
            {(
              [
                ["people", "Ziyarətçi"],
                ["views", "Səhifə baxışı"],
                ["out", "Digər saytlarımıza keçid"],
                ["leads", "Müraciət"],
              ] as const
            ).map(([k, label]) => (
              <div key={k} className="bg-surface p-4 md:p-6">
                <dt className="text-[14px] text-ink-2">{label}</dt>
                <dd className="tabular mt-2 text-[30px] font-semibold leading-none tracking-[-0.03em] text-ink md:text-[36px]">{num(data.now[k])}</dd>
                <dd className="mt-3 text-[13px] leading-[1.45]">
                  <Change now={data.now[k]} before={data.before?.[k]} days={period} />
                </dd>
              </div>
            ))}
          </dl>
          {data.now.views === 0 ? (
            <Panel title="Hələ baxış yoxdur" note="Saytı kimsə açan kimi rəqəmlər burada görünəcək. Panelə girdiyiniz brauzerdən öz baxışlarınız sayılmır." >{null}</Panel>
          ) : (
            <>
              <Days days={data.days} />
              <div className="grid gap-5 md:grid-cols-2">
                <Ranked title="Ən çox baxılan səhifələr" items={data.pages} name={(p) => PAGES[p] ?? p} empty="Hələ baxış yoxdur." />
                <Ranked title="Haradan gəlirlər" items={data.from} name={(x) => (x === "direct" ? "Birbaşa və ya bilinmir" : x)} empty="Hələ data yoxdur." />
                <Ranked title="Hansı saytlarımıza keçirlər" items={data.sites} empty="Hələ heç kim linkə basmayıb." />
                <Ranked title="Ölkələr" note="Səhifə baxışına görə" items={data.countries} name={country} empty="Ölkə məlumatı yoxdur." />
              </div>
              <p className="text-[14px] leading-[1.6] text-ink-3">
                Baxışların {share(data.devices, "mobile")}%-i telefondan, {share(data.langs, "az")}%-i Azərbaycan dilindədir. Eyni adam gündə bir dəfə sayılır, sabah gəlsə, yenidən sayılır.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
