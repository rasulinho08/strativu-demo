import { useCallback, useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { ApiError } from "./api";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

export function Button({ kind = "plain", className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: "main" | "plain" | "danger" }) {
  const look = {
    main: "bg-brand text-on-brand hover:bg-brand-hover",
    plain: "border border-line-strong bg-surface text-ink hover:bg-surface-2",
    danger: "border border-warn text-warn hover:bg-warn-soft",
  }[kind];
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[var(--r-sm)] px-4 text-[14.5px] font-medium transition-colors disabled:cursor-default disabled:opacity-45 ${look} ${FOCUS} ${className}`}
      {...rest}
    />
  );
}

/** A row of choices where one is on. */
export function Choice<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="inline-flex max-w-full overflow-x-auto rounded-[var(--r-sm)] bg-surface-2 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`min-h-9 cursor-pointer whitespace-nowrap rounded-[var(--r-xs)] px-3.5 text-[14px] font-medium transition-colors ${FOCUS} ${
            o.value === value ? "bg-surface text-ink shadow-[var(--e1)]" : "text-ink-2 hover:text-ink"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const Panel = ({ title, note, children, className = "" }: { title?: ReactNode; note?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={`min-w-0 rounded-[var(--r-lg)] border border-line bg-surface p-5 md:p-6 ${className}`}>
    {title && <h2 className="text-[16px] font-semibold text-ink">{title}</h2>}
    {note && <p className="mt-1 text-[14px] leading-[1.55] text-ink-3">{note}</p>}
    {children}
  </section>
);

export const errorText = (e: unknown) => {
  const code = e instanceof ApiError ? e.code : "";
  if (code === "network") return "Serverə qoşulmaq olmadı. İnterneti yoxlayın.";
  if (code === "store_failed") return "Baza cavab vermədi. Bir az sonra yenidən yoxlayın.";
  return "Alınmadı. Yenidən yoxlayın.";
};

export function Failed({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--r-lg)] border border-warn bg-warn-soft p-5">
      <p className="text-[15px] text-ink">{errorText(error)}</p>
      <Button onClick={retry}>Yenidən yoxla</Button>
    </div>
  );
}

export const Loading = ({ rows = 3 }: { rows?: number }) => (
  <div aria-busy="true" className="space-y-4">
    <span className="sr-only">Yüklənir</span>
    {Array.from({ length: rows }, (_, i) => (
      <div key={i} className="h-28 rounded-[var(--r-lg)] bg-surface-2 motion-safe:animate-pulse" />
    ))}
  </div>
);

/** Loads data and keeps the last answer on screen while a newer one is on its way. */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<{ data?: T; error?: unknown; loading: boolean }>({ loading: true });
  const [n, setN] = useState(0);
  useEffect(() => {
    let on = true;
    setState((s) => ({ data: s.data, loading: true }));
    load().then(
      (data) => on && setState({ data, loading: false }),
      (error) => on && setState({ error, loading: false }),
    );
    return () => {
      on = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n]);
  const again = useCallback(() => setN((x) => x + 1), []);
  const change = useCallback((f: (d: T) => T) => setState((s) => (s.data === undefined ? s : { ...s, data: f(s.data) })), []);
  return { ...state, again, change };
}

/* Browsers without Azerbaijani month names would mix languages, so they are written here. */
const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avqust", "sentyabr", "oktyabr", "noyabr", "dekabr"];
export const dayText = (iso: string) => `${Number(iso.slice(8))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
const baku = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Baku", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
export function timeText(at: number) {
  const p = Object.fromEntries(baku.formatToParts(at).map((x) => [x.type, x.value]));
  return `${dayText(`${p.year}-${p.month}-${p.day}`)} ${p.year}, ${p.hour}:${p.minute}`;
}
export const num = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
