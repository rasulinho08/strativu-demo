import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ApiError, get, post } from "./api";
import { Leads } from "./Leads";
import { ProductOrder } from "./ProductOrder";
import { Statistics } from "./Statistics";
import { Button, Failed, errorText } from "./ui";

/** The panel at /admin: one account, no registration. Server side: api/admin.ts. */
const TABS = [
  { id: "statistika", label: "Statistika", view: Statistics },
  { id: "muracietler", label: "Müraciətlər", view: Leads },
  { id: "mehsullar", label: "Məhsullar", view: ProductOrder },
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

  const View = tab.view;
  const logout = () => post({ action: "logout" }).then(() => setState({ step: "login" }), () => setState({ step: "login" }));
  return (
    <div className="min-h-[100svh]">
      <header className="sticky top-0 z-20 border-b border-line bg-ground">
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center gap-x-8 px-5 md:px-8">
          <a href="/az" className="flex min-h-14 items-center gap-2.5 text-[15.5px] font-semibold text-ink">
            <img src="/brand/logo-mark@2x.webp" alt="" className="h-6 w-auto" /> Strativu
          </a>
          <nav aria-label="Bölmələr" className="flex gap-6 max-sm:order-3 max-sm:w-full max-sm:justify-between max-sm:gap-2">
            {TABS.map((t) => (
              <a
                key={t.id}
                href={`#${t.id}`}
                aria-current={t.id === tab.id ? "page" : undefined}
                className={`flex min-h-12 items-center border-b-2 text-[15px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand sm:min-h-14 ${
                  t.id === tab.id ? "border-brand text-ink" : "border-transparent text-ink-2 hover:text-ink"
                }`}
              >
                {t.label}
              </a>
            ))}
          </nav>
          <button type="button" onClick={() => void logout()} className="ml-auto min-h-11 cursor-pointer text-[14.5px] text-ink-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-brand">
            Çıxış
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-[1120px] px-5 pb-20 pt-8 md:px-8 md:pt-10">
        <View />
      </main>
    </div>
  );
}
