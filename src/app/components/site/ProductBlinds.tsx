import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useMotionValueEvent, useScroll } from "motion/react";
import { localizeProduct, productLink, products, type Product } from "../../data/products";
import { productPages } from "../../data/productPages";
import { screenSrcSet } from "../../data/grc360";
import { useLang, useLocalize } from "../../i18n";
import { Container } from "./primitives";
import { ProductGrid } from "./ProductCard";
import { isWinter } from "../../winter/season";

const SnowCap = lazy(() => import("../../winter/Decor").then((m) => ({ default: m.SnowCap })));

/**
 * Products on the home page: the list on the left, one picture frame on the right. While the block is held on screen,
 * scrolling moves from product to product and the next picture opens over the last one in slats, like a blind.
 * Names, the picture and the buttons are all links. Texts come from data/products.ts; SHOT has the
 * pictures (no entry: the product's screenshot, or its mark on its colour).
 * Reduced motion or a very low window: the usual cards.
 */
const SLATS = 9;
const set = (slug: string) => ({
  src: `/projects/${slug}/set-1600.webp`,
  srcSet: `/projects/${slug}/set-1000.webp 1000w, /projects/${slug}/set-1600.webp 1600w`,
});
/** One picture per product, composed from its real screens (sample data only). */
const SHOT: Record<string, { src: string; srcSet?: string; mark?: boolean }> = {
  GRC360: set("grc360"),
  HackOS: set("hackos"),
  Argos: set("argos"),
};
const CARDS_ONLY = "(prefers-reduced-motion: reduce), (max-height: 540px)";

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Clip path of a blind that is `p` open (0–1): the slats open downwards, one shortly after another. */
function blind(p: number) {
  if (p <= 0) return "polygon(0 0, 0 0, 0 0)";
  if (p >= 1) return "none";
  const h = 100 / SLATS;
  const pts: string[] = [];
  for (let i = 0; i < SLATS; i++) {
    const k = ease(Math.min(1, Math.max(0, (p - (i / SLATS) * 0.35) / 0.65)));
    const y0 = i * h;
    const y1 = y0 + k * h + (k === 1 ? 0.05 : 0);
    pts.push(`0 ${y0}%`, `100% ${y0}%`, `100% ${y1}%`, `0 ${y1}%`, `0 ${y0}%`);
  }
  return `polygon(${pts.join(",")})`;
}

export function ProductBlinds() {
  const [cards, setCards] = useState(() => window.matchMedia(CARDS_ONLY).matches);
  useEffect(() => {
    const mq = window.matchMedia(CARDS_ONLY);
    const on = () => setCards(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  if (cards)
    return (
      <Container>
        <ProductGrid compact />
      </Container>
    );
  return <Stage />;
}

/** A link inside the site or to the product's own site (new tab). */
function Go({ link, className, children, ...rest }: { link: { to?: string; href?: string }; className?: string; children: React.ReactNode; tabIndex?: number; "aria-hidden"?: boolean }) {
  const L = useLocalize();
  return link.href ? (
    <a href={link.href} target="_blank" rel="noopener noreferrer" className={className} {...rest}>
      {children}
    </a>
  ) : (
    <Link to={L(link.to ?? "/products")} className={className} {...rest}>
      {children}
    </Link>
  );
}

function Stage() {
  const ref = useRef<HTMLDivElement>(null);
  const shots = useRef<(HTMLElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const lang = useLang();
  const n = products.length;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const drawn = useRef<number[]>([]);
  const paint = (p: number) => {
    const at = p * (n - 1);
    shots.current.forEach((el, i) => {
      if (!el || !i) return;
      const k = Math.min(1, Math.max(0, (at - (i - 1) - 0.22) / 0.56));
      if (drawn.current[i] === k) return; // only the picture that is changing is touched
      drawn.current[i] = k;
      el.style.clipPath = blind(k);
    });
    setActive(Math.round(at));
  };
  useMotionValueEvent(scrollYProgress, "change", paint);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => paint(scrollYProgress.get()), []);

  const show = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + ((el.offsetHeight - window.innerHeight) * i) / (n - 1), behavior: "smooth" });
  };

  return (
    <div ref={ref} style={{ height: `${100 + (n - 1) * 80}svh` }}>
      <div className="sticky top-0 flex h-[100svh] items-center pt-[72px]">
        <div className="mx-auto grid w-full max-w-[1360px] px-5 md:px-8 items-center gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:gap-14">
          <ul className="order-2 border-b border-line lg:order-1">
            {products.map((base, i) => {
              const p = localizeProduct(base, lang);
              const link = productLink(p, lang);
              const own = productPages.find((x) => x.name === base.name)?.site;
              const on = i === active;
              return (
                <li key={base.name} className="border-t border-line">
                  <h3>
                    <button
                      type="button"
                      aria-expanded={on}
                      onClick={() => show(i)}
                      className={`flex w-full items-center gap-3 py-3 text-left text-[clamp(22px,2.5vw,34px)] font-semibold leading-tight tracking-[-0.025em] transition-colors duration-300 lg:py-5 ${
                        on ? "text-ink" : "text-ink-3 hover:text-ink"
                      }`}
                    >
                      <span
                        aria-hidden
                        className={`h-2.5 w-2.5 shrink-0 rounded-full transition-transform duration-300 ${on ? "scale-100" : "scale-50 opacity-50"}`}
                        style={{ background: p.color }}
                      />
                      {p.name}
                      <span className="ml-auto text-[13px] font-medium tracking-normal text-ink-3">{p.status}</span>
                    </button>
                  </h3>
                  <div
                    ref={(el) => {
                      if (el) el.inert = !on; // closed texts cannot take focus
                    }}
                    className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out ${on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
                  >
                    <div className="overflow-hidden">
                      <p className="max-w-[42ch] text-[16px] leading-[1.6] text-ink-2">{p.summary}</p>
                      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 pb-5 pt-4 lg:pb-7 lg:pt-5">
                        <Go
                          link={link}
                          className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-5 text-[15px] font-medium text-on-brand transition-colors hover:bg-brand-hover"
                        >
                          {link.label}
                          <span className="sr-only">
                            : {p.name}
                            {link.href && (lang === "az" ? " (yeni tabda açılır)" : " (opens in a new tab)")}
                          </span>
                          <span aria-hidden>{link.href ? "↗" : "→"}</span>
                        </Go>
                        {own && !link.href && (
                          <Go link={{ href: own }} className="link-line text-[15px] font-medium text-brand-ink">
                            {new URL(own).hostname.replace("www.", "")} <span aria-hidden>↗</span>
                          </Go>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="relative order-1 lg:order-2">
          {isWinter() && (
            <Suspense fallback={null}>
              <SnowCap />
            </Suspense>
          )}
          <div className="relative aspect-[16/10] max-h-[36svh] w-full overflow-hidden rounded-[var(--r-xl)] bg-surface-2 shadow-[var(--e3)] [contain:paint] lg:max-h-[68svh]">
            {products.map((base, i) => (
              <div
                key={base.name}
                ref={(el) => {
                  shots.current[i] = el;
                }}
                className="absolute inset-0"
                
              >
                <Shot p={base} />
              </div>
            ))}
          </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Picture of one product; pressing it opens the product (the button in the list is the link for keyboards and screen readers). */
function Shot({ p: base }: { p: Product }) {
  const lang = useLang();
  const p = localizeProduct(base, lang);
  const shot: { src: string; srcSet?: string; mark?: boolean } | undefined =
    SHOT[base.name] ?? (p.image ? { src: p.image.src, srcSet: screenSrcSet(p.image.src) } : p.mark && { src: p.mark.src, mark: true });
  const tint = p.color ?? "var(--brand)";
  return (
    <Go
      link={productLink(p, lang)}
      tabIndex={-1}
      aria-hidden
      className="flex h-full w-full items-center justify-center"
    >
      {shot && (
        <span
          className="flex h-full w-full items-center justify-center"
          style={{ background: shot.mark ? `linear-gradient(135deg, color-mix(in srgb, ${tint} 35%, #050F2B), ${tint})` : "var(--surface)" }}
        >
          <img
            src={shot.src}
            srcSet={shot.srcSet}
            sizes="(min-width: 1024px) 720px, 100vw"
            alt=""
            loading="lazy"
            decoding="async"
            className={shot.mark ? "h-[56%] w-auto object-contain" : "h-full w-full object-cover"}
          />
        </span>
      )}
    </Go>
  );
}
