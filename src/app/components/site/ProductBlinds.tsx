import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router";
import { useMotionValueEvent, useScroll } from "motion/react";
import { localizeProduct, productLink, products, type Product } from "../../data/products";
import { screenSrcSet } from "../../data/grc360";
import { useLang, useLocalize } from "../../i18n";
import { Container } from "./primitives";
import { ProductGrid } from "./ProductCard";

/**
 * Products on the home page: one full-screen panel each. The next panel opens over the current one in horizontal slats,
 * like a blind, as the page scrolls. Texts and links come from data/products.ts, so a new product needs no change here;
 * PANEL only adds the background and picture (without an entry: the product's own mark on dark blue).
 * Reduced motion or a very low window: the usual cards.
 */
const SLATS = 11;
const PANEL: Record<string, { bg: string; image?: { src: string; srcSet?: string }; mark?: string }> = {
  GRC360: { bg: "linear-gradient(135deg,#04262F 0%,#0B5568 100%)" },
  HackOS: {
    bg: "linear-gradient(135deg,#1F0708 0%,#7A1817 100%)",
    image: { src: "/projects/hackos/hero-1600.webp", srcSet: "/projects/hackos/hero-800.webp 800w, /projects/hackos/hero-1600.webp 1600w" },
  },
  Argos: { bg: "linear-gradient(135deg,#050F2B 0%,#12429F 100%)", mark: "/projects/argos/mark-512.webp" },
};
const CARDS_ONLY = "(prefers-reduced-motion: reduce), (max-height: 540px)";

/** Clip path of a blind that is `p` open (0–1): every slat opens upwards from its lower edge, the lowest slat first. */
function blind(p: number) {
  if (p <= 0) return "polygon(0 0, 0 0, 0 0)";
  if (p >= 1) return "none";
  const h = 100 / SLATS;
  const pts: string[] = [];
  for (let i = 0; i < SLATS; i++) {
    const order = (SLATS - 1 - i) / SLATS;
    const k = Math.min(1, Math.max(0, (p - order * 0.5) / 0.5));
    const y1 = (i + 1) * h + (k === 1 ? 0.05 : 0);
    const y0 = (i + 1) * h - k * h;
    // each slat is a closed loop that starts and ends on the left edge, so the joins have no area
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
  return <Blinds />;
}

function Blinds() {
  const ref = useRef<HTMLDivElement>(null);
  const panels = useRef<(HTMLElement | null)[]>([]);
  const n = products.length;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const paint = (p: number) => {
    // each change takes 70% of its share of the scroll; the rest is time to read
    const at = p * (n - 1);
    panels.current.forEach((el, i) => {
      if (el && i) el.style.clipPath = blind((at - (i - 1) - 0.2) / 0.7);
    });
  };
  useMotionValueEvent(scrollYProgress, "change", paint);
  useEffect(() => paint(scrollYProgress.get()));

  /** Keyboard: when a link in a covered panel gets focus, scroll to that panel. */
  const reveal = (i: number) => {
    const el = ref.current;
    if (!el || !panels.current[i]?.querySelector(":focus-visible")) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + ((el.offsetHeight - window.innerHeight) * i) / (n - 1) });
  };

  return (
    <div ref={ref} style={{ height: `${100 + (n - 1) * 110}svh` }}>
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        {products.map((p, i) => (
          <article
            key={p.name}
            ref={(el) => {
              panels.current[i] = el;
            }}
            onFocus={() => reveal(i)}
            className="absolute inset-0 text-white"
            style={{ background: PANEL[p.name]?.bg ?? "#0A1C3A", clipPath: i ? blind(0) : undefined } as CSSProperties}
          >
            <Panel p={p} />
          </article>
        ))}
      </div>
    </div>
  );
}

function Panel({ p: base }: { p: Product }) {
  const lang = useLang();
  const L = useLocalize();
  const p = localizeProduct(base, lang);
  const link = productLink(p, lang);
  const look = PANEL[base.name];
  const img = look?.image ?? (p.image && { src: p.image.src, srcSet: screenSrcSet(p.image.src) });
  const cls =
    "mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-[#0A0E16] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-white md:mt-9";
  const inner = (
    <>
      {link.label}
      <span className="sr-only">: {p.name}</span>
      <span aria-hidden>{link.href ? "↗" : "→"}</span>
      {link.href && <span className="sr-only">{lang === "az" ? " (yeni tabda açılır)" : " (opens in a new tab)"}</span>}
    </>
  );
  return (
    <div className="mx-auto grid h-full max-w-[1360px] grid-rows-[auto_minmax(0,1fr)] gap-8 px-5 pt-[104px] md:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-1 lg:items-center lg:gap-14 lg:pt-[72px]">
      <div>
        <h3 className="text-[clamp(44px,7vw,104px)] font-semibold leading-none tracking-[-0.035em] text-white">{p.name}</h3>
        <p className="mt-4 text-[15px] font-medium text-white/80">
          {p.status}
          {p.statusNote ? ` · ${p.statusNote}` : ""}
        </p>
        <p className="mt-4 max-w-[36ch] text-[clamp(17px,1.6vw,22px)] leading-[1.5] text-white/90">{p.summary}</p>
        {link.href ? (
          <a href={link.href} target="_blank" rel="noopener noreferrer" className={cls}>
            {inner}
          </a>
        ) : (
          <Link to={L(link.to ?? "/products")} className={cls}>
            {inner}
          </Link>
        )}
      </div>
      {img ? (
        <div className="relative h-full min-h-0 lg:h-[62svh]">
          <img
            src={img.src}
            srcSet={img.srcSet}
            sizes="(min-width: 1024px) 60vw, 130vw"
            alt={p.image?.alt ?? ""}
            loading="lazy"
            decoding="async"
            className="absolute left-0 top-0 h-auto w-[130%] max-w-none rounded-[var(--r-lg)] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)] lg:h-full lg:w-auto"
          />
        </div>
      ) : (
        <div className="flex h-full min-h-0 items-center justify-center pb-8">
          <img src={look?.mark ?? p.mark?.src} alt="" loading="lazy" decoding="async" className="max-h-[80%] w-[min(58vw,400px)] object-contain" />
        </div>
      )}
    </div>
  );
}
