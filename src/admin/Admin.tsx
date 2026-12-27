import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ExternalLink, Inbox, LayoutDashboard, LogOut, Moon, Package, Sun } from "lucide-react";
import { ApiError, get, post } from "./api";
import { Leads } from "./Leads";
import { ProductOrder } from "./ProductOrder";
import { Statistics } from "./Statistics";
import { Button, Failed, errorText } from "./ui";

/** The panel at /admin: one account, no registration. Server side: api/admin.ts. */
const TABS = [
  { id: "baxis", label: "Ümumi baxış", icon: LayoutDashboard },
  { id: "muracietler", label: "Müraciətlər", icon: Inbox },
  { id: "mehsullar", label: "Məhsullar", icon: Package },
];
const fromHash = () => TABS.find((t) => t.id === location.hash.slice(1)) ?? TABS[0];

const NEED: Record<string, string> = {
  database: "Vercel-də Upstash for Redis bazası layihəyə qoşulmayıb.",
  ADMIN_USER: "ADMIN_USER dəyişəni yazılmayıb.",
  ADMIN_PASSWORD: "ADMIN_PASSWORD dəyişəni yazılmayıb.",
  ADMIN_PASSWORD_SHORT: "ADMIN_PASSWORD ən azı 12 simvol olmalıdır.",
};

function NotReady({ missing }: { missing: string[] }) {
  return (
    <main className="mx-auto max-w-[520px] px-5 py-24">
      <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-ink">Panel hələ qurulmayıb</h1>
      <ul className="mt-5 list-disc space-y-2 pl-5 text-[15.5px] leading-[1.6] text-ink-2">
        {missing.map((m) => (
          <li key={m}>{NEED[m] ?? m}</li>
        ))}
      </ul>
      <p className="mt-5 text-[15.5px] leading-[1.6] text-ink-2">Vercel-də bunları əlavə edib saytı yenidən deploy edin.</p>
    </main>
  );
}

function Login({ onDone }: { onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      await post({ action: "login", user: f.get("user"), password: f.get("password") });
      onDone();
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "";
      setError(code === "wrong" ? "İstifadəçi adı və ya şifrə səhvdir." : code === "too_many" ? "Çox cəhd edildi. 15 dəqiqə sonra yenidən yoxlayın." : errorText(err));
      setBusy(false);
    }
  };
  const field = "mt-2 min-h-12 w-full rounded-[var(--r-sm)] border border-field-line bg-surface px-3.5 text-[16px] text-ink focus-visible:outline-2 focus-visible:outline-brand";
  return (
    <main className="grid min-h-[100svh] place-items-center px-5 py-10">
      <form onSubmit={(e) => void submit(e)} className="w-full max-w-[360px]">
        <img src="/brand/logo-mark@2x.webp" alt="" className="h-12 w-auto" />
        <h1 className="mt-6 text-[28px] font-semibold tracking-[-0.025em] text-ink">Strativu admin</h1>
        <label className="mt-8 block text-[14.5px] font-medium text-ink">
          İstifadəçi adı
          <input name="user" required autoComplete="username" autoCapitalize="none" spellCheck={false} className={field} />
        </label>
        <label className="mt-5 block text-[14.5px] font-medium text-ink">
          Şifrə
          <input name="password" type="password" required autoComplete="current-password" className={field} />
        </label>
        {error && (
          <p role="alert" className="mt-4 text-[14.5px] text-warn">
            {error}
          </p>
        )}
        <Button kind="main" type="submit" disabled={busy} className="mt-6 !min-h-12 w-full">
          {busy ? "Yoxlanılır…" : "Daxil ol"}
        </Button>
      </form>
    </main>
  );
}

type State = { step: "check" | "login" | "in" } | { step: "setup"; missing: string[] } | { step: "failed"; error: unknown };

export function Admin() {
  const [state, setState] = useState<State>({ step: "check" });
  const [tab, setTab] = useState(fromHash);
  const [fresh, setFresh] = useState(0); // new messages, shown next to "Müraciətlər"
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  /** The same light/dark choice as on the site (local storage: theme). */
  const toggleTheme = () => {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    document.documentElement.style.colorScheme = next ? "dark" : "light";
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      /* storage is off: the choice lasts until the page is closed */
    }
    setDark(next);
  };
  const check = useCallback(() => {
    get("view=session").then(
      () => setState({ step: "in" }),
      (e: ApiError) => setState(e.code === "not_configured" ? { step: "setup", missing: e.missing } : e.status === 401 ? { step: "login" } : { step: "failed", error: e }),
    );
  }, []);
  useEffect(() => {
    check();
    const out = () => setState({ step: "login" });
    const hash = () => setTab(fromHash());
    window.addEventListener("admin:signed-out", out);
    window.addEventListener("hashchange", hash);
    return () => {
      window.removeEventListener("admin:signed-out", out);
      window.removeEventListener("hashchange", hash);
    };
  }, [check]);

  if (state.step === "check") return <p className="p-10 text-[15px] text-ink-3">Yüklənir…</p>;
  if (state.step === "setup") return <NotReady missing={state.missing} />;
  if (state.step === "login") return <Login onDone={() => setState({ step: "in" })} />;
  if (state.step === "failed")
    return (
      <main className="mx-auto max-w-[640px] px-5 py-24">
        <Failed error={state.error} retry={check} />
      </main>
    );

  const logout = () => post({ action: "logout" }).then(() => setState({ step: "login" }), () => setState({ step: "login" }));
  const side = "flex min-h-11 cursor-pointer items-center gap-3 rounded-[var(--r-sm)] px-3 text-[15px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand";
  const quiet = `${side} text-ink-2 hover:bg-surface-2 hover:text-ink`;
  return (
    <div className="min-h-[100svh] lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <header className="z-20 border-line bg-surface max-lg:sticky max-lg:top-0 max-lg:border-b lg:sticky lg:top-0 lg:flex lg:h-[100svh] lg:flex-col lg:border-r lg:p-4">
        <div className="flex items-center justify-between px-4 lg:px-2 lg:pb-6 lg:pt-2">
          <p className="flex min-h-14 items-center gap-3 text-[17px] font-semibold tracking-[-0.01em] text-ink">
            <img src="/brand/logo-mark@2x.webp" alt="" className="h-7 w-auto" /> Strativu
          </p>
          <div className="flex lg:hidden">
            <button type="button" onClick={toggleTheme} aria-label={dark ? "Açıq rejim" : "Tünd rejim"} className={quiet}>
              {dark ? <Sun aria-hidden className="h-5 w-5" /> : <Moon aria-hidden className="h-5 w-5" />}
            </button>
            <button type="button" onClick={() => void logout()} aria-label="Çıxış" className={quiet}>
              <LogOut aria-hidden className="h-5 w-5" />
            </button>
          </div>
        </div>
        <nav aria-label="Bölmələr" className="flex gap-1 max-lg:overflow-x-auto max-lg:px-3 max-lg:pb-2.5 lg:flex-col">
          {TABS.map((t) => (
            <a
              key={t.id}
              href={`#${t.id}`}
              aria-current={t.id === tab.id ? "page" : undefined}
              className={`${side} whitespace-nowrap ${t.id === tab.id ? "bg-brand-soft text-brand-ink" : "text-ink-2 hover:bg-surface-2 hover:text-ink"}`}
            >
              <t.icon aria-hidden className="h-5 w-5 max-sm:hidden" strokeWidth={1.75} />
              {t.label}
              {t.id === "muracietler" && fresh > 0 && (
                <span className="tabular ml-auto grid h-6 min-w-6 place-items-center rounded-full bg-brand px-1.5 text-[13px] font-semibold text-on-brand">
                  {fresh}
                  <span className="sr-only"> yeni</span>
                </span>
              )}
            </a>
          ))}
        </nav>
        <div className="mt-auto space-y-1 border-t border-line pt-4 max-lg:hidden">
          <a href="/az" target="_blank" rel="noopener" className={quiet}>
            <ExternalLink aria-hidden className="h-5 w-5" strokeWidth={1.75} /> Sayta bax
          </a>
          <button type="button" onClick={toggleTheme} className={`${quiet} w-full`}>
            {dark ? <Sun aria-hidden className="h-5 w-5" strokeWidth={1.75} /> : <Moon aria-hidden className="h-5 w-5" strokeWidth={1.75} />} {dark ? "Açıq rejim" : "Tünd rejim"}
          </button>
          <button type="button" onClick={() => void logout()} className={`${quiet} w-full`}>
            <LogOut aria-hidden className="h-5 w-5" strokeWidth={1.75} /> Çıxış
          </button>
        </div>
      </header>
      <main className="min-w-0 px-4 pb-20 pt-7 md:px-8 lg:px-10 lg:pt-9">
        <div className="mx-auto max-w-[1240px]">
          {tab.id === "baxis" && <Statistics onNew={setFresh} />}
          {tab.id === "muracietler" && <Leads onNew={setFresh} />}
          {tab.id === "mehsullar" && <ProductOrder />}
        </div>
      </main>
    </div>
  );
}
