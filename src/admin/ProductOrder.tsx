import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Pin } from "lucide-react";
import { localizeProduct, products } from "../app/data/products";
import { arrange, DEFAULT_SETTINGS, productSlug, type ProductSettings } from "../app/lib/siteProducts";
import { get, post, type Saved } from "./api";
import { Button, Failed, Loading, errorText, useLoad } from "./ui";

/** The saved settings with every product of the site in the order (products added to the code later go last). */
const full = (s: ProductSettings | null): ProductSettings => {
  const b = s ?? DEFAULT_SETTINGS;
  const known = DEFAULT_SETTINGS.order;
  return { ...b, order: [...b.order.filter((x) => known.includes(x)), ...known.filter((x) => !b.order.includes(x))] };
};
const icon = "h-[18px] w-[18px]";
const iconBtn =
  "grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-[var(--r-sm)] text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-brand disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent";

export function ProductOrder() {
  const { data, error, loading, again, change } = useLoad(() => get<Saved>("view=products"), []);
  const [draft, setDraft] = useState<ProductSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => {
    if (data) setDraft(full(data.products));
  }, [data]);

  if (error) return <Failed error={error} retry={again} />;
  if (!draft || (loading && !data)) return <Loading rows={4} />;

  const dirty = JSON.stringify(draft) !== JSON.stringify(full(data!.products));
  const edit = (d: Partial<ProductSettings>) => {
    setNote(null);
    setDraft({ ...draft, ...d });
  };
  const move = (i: number, by: number) => {
    const order = [...draft.order];
    [order[i], order[i + by]] = [order[i + by], order[i]];
    edit({ order });
  };
  const save = async () => {
    setBusy(true);
    setNote(null);
    try {
      const saved = await post<Saved>({ action: "products", products: draft });
      change(() => saved);
      setNote({ ok: true, text: "Yadda saxlanıldı. Saytda bir dəqiqəyə görünəcək." });
    } catch (e) {
      setNote({ ok: false, text: errorText(e) });
    }
    setBusy(false);
  };
  const live = arrange(draft).map((p) => p.name);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-ink">Məhsullar</h1>
        <p className="mt-2 max-w-[68ch] text-[15px] leading-[1.6] text-ink-2">
          Pin edilən məhsul siyahıda birinci olur və Məhsullar səhifəsində böyük kartla görünür. Gizlədilən məhsul siyahılardan çıxır, öz səhifəsi isə birbaşa linklə açılır.
        </p>
      </div>
      <ol className="overflow-hidden rounded-[var(--r-lg)] border border-line bg-surface">
        {draft.order.map((slug, i) => {
          const base = products.find((p) => productSlug(p) === slug)!;
          const p = localizeProduct(base, "az");
          const pinned = draft.pinned === slug;
          const hidden = draft.hidden.includes(slug);
          return (
            <li key={slug} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line px-4 py-3.5 first:border-t-0 md:px-6">
              <div className={`flex min-w-0 flex-1 basis-60 items-center gap-4 ${hidden ? "opacity-55" : ""}`}>
                {p.image && <img src={p.image.srcSmall} alt="" width={88} height={55} className="h-[55px] w-[88px] shrink-0 rounded-[var(--r-xs)] object-cover" />}
                <div className="min-w-0">
                  <h2 className="truncate text-[16px] font-semibold leading-[1.5] text-ink">{p.name}</h2>
                  <p className="truncate text-[14px] text-ink-3">{hidden ? "Saytda gizlədilib" : p.status}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 max-sm:w-full max-sm:justify-between">
                <Button
                  aria-pressed={pinned}
                  disabled={hidden}
                  onClick={() => edit({ pinned: pinned ? null : slug })}
                  className={pinned ? "!border-brand !bg-brand-soft !text-brand-ink" : ""}
                >
                  <Pin aria-hidden className="h-4 w-4" fill={pinned ? "currentColor" : "none"} />
                  {pinned ? "Pin edilib" : "Pin et"}
                </Button>
                <span className="flex">
                  <button type="button" className={iconBtn} disabled={i === 0} onClick={() => move(i, -1)} aria-label={`${p.name}: yuxarı`} title="Yuxarı">
                    <ArrowUp aria-hidden className={icon} />
                  </button>
                  <button type="button" className={iconBtn} disabled={i === draft.order.length - 1} onClick={() => move(i, 1)} aria-label={`${p.name}: aşağı`} title="Aşağı">
                    <ArrowDown aria-hidden className={icon} />
                  </button>
                  <button
                    type="button"
                    className={iconBtn}
                    disabled={!hidden && draft.hidden.length >= draft.order.length - 1}
                    onClick={() => edit(hidden ? { hidden: draft.hidden.filter((x) => x !== slug) } : { hidden: [...draft.hidden, slug], pinned: pinned ? null : draft.pinned })}
                    aria-label={`${p.name}: ${hidden ? "saytda göstər" : "gizlət"}`}
                    title={hidden ? "Saytda göstər" : "Gizlət"}
                  >
                    {hidden ? <EyeOff aria-hidden className={icon} /> : <Eye aria-hidden className={icon} />}
                  </button>
                </span>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="text-[15px] text-ink-2">
        Saytdakı sıra: <span className="font-medium text-ink">{live.join(", ")}</span>
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Button kind="main" disabled={!dirty || busy} onClick={() => void save()}>
          {busy ? "Saxlanılır…" : "Yadda saxla"}
        </Button>
        {dirty && !busy && <Button onClick={() => edit(full(data!.products))}>Dəyişiklikləri geri al</Button>}
        <p role="status" className={`text-[14.5px] ${note?.ok === false ? "text-warn" : "text-ok"}`}>
          {note?.text}
        </p>
      </div>
    </div>
  );
}
