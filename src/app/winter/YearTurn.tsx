import { useRef } from "react";
import { useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import { useT } from "../i18n";
import { yearPair } from "./season";
import { clamp, smooth } from "./snow";

/** "2026 → 2027" with a short greeting, above the closing question. The last digit rolls over as it scrolls into view. */
export default function YearTurn() {
  const ref = useRef<HTMLDivElement>(null);
  const oldRef = useRef<HTMLSpanElement>(null);
  const newRef = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const t = useT();
  const [from, to] = yearPair().map(String);
  let same = 0;
  while (same < 4 && from[same] === to[same]) same++;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.92", "end 0.62"] });
  useMotionValueEvent(scrollYProgress, "change", (p) => {
    if (reduce || !oldRef.current || !newRef.current) return;
    const k = smooth(clamp((p - 0.2) / 0.8));
    oldRef.current.style.transform = `translateY(${-k * 100}%)`;
    newRef.current.style.transform = `translateY(${(1 - k) * 100}%)`;
  });
  return (
    <div ref={ref} className="mb-12 md:mb-16">
      <p className="sr-only">{`${from} → ${to}`}</p>
      <div aria-hidden className="flex justify-center text-[clamp(72px,10vw,150px)] font-semibold leading-none tracking-[-0.04em] tabular-nums text-ink">
        <span>{to.slice(0, same)}</span>
        <span className="relative overflow-hidden">
          <span className="invisible">{to.slice(same)}</span>
          <span ref={oldRef} className="absolute inset-0" style={{ transform: reduce ? "translateY(-100%)" : undefined }}>
            {from.slice(same)}
          </span>
          <span ref={newRef} className="absolute inset-0 text-brand" style={{ transform: reduce ? undefined : "translateY(100%)" }}>
            {to.slice(same)}
          </span>
        </span>
      </div>
      <p className="mt-4 text-[clamp(17px,1.5vw,21px)] leading-[1.5] text-ink-2">
        <span className="font-semibold text-ink">{t({ en: "Happy New Year.", az: "Yeni iliniz mübarək." })}</span>{" "}
        {t({ en: "May your problems get smaller and your value grow.", az: "Problemləriniz kiçilsin, dəyəriniz böyüsün." })}
      </p>
    </div>
  );
}
