import { useEffect, useMemo, useRef, type CSSProperties } from "react";
import { useReducedMotion } from "motion/react";
import { crystalSprites } from "./snow";

/**
 * Snow crystals falling behind the content of every page, from the menu to the footer. They are plain elements moved by CSS
 * transforms, so the browser's compositor animates them and no script runs per frame: scrolling stays smooth.
 */
export default function SnowSky() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const flakes = useMemo(() => {
    const n = window.innerWidth < 768 ? 13 : 28;
    return Array.from({ length: n }, (_, i) => {
      const near = Math.random() ** 1.7;
      const dur = 26 - near * 13 + Math.random() * 5;
      return {
        kind: near < 0.12 ? i % 2 : 2 + (i % 5),
        style: {
          left: `${((i + Math.random()) / n) * 100}%`,
          width: 9 + near * 32,
          "--dur": `${dur}s`,
          "--delay": `${-Math.random() * dur}s`,
          "--sway": `${14 + Math.random() * 34}px`,
          "--spin": `${(Math.random() < 0.5 ? -1 : 1) * (90 + Math.random() * 200)}deg`,
          "--o": 0.42 + near * 0.45,
        } as CSSProperties,
      };
    });
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const urls: Record<string, string[]> = {};
    const paint = () => {
      const dark = document.documentElement.classList.contains("dark");
      const key = dark ? "dark" : "light";
      urls[key] ??= (dark ? crystalSprites("#BFD8FF", "#FFFFFF") : crystalSprites("#5C8FD6", "#EAF3FF")).map((s) => `url(${s[0].toDataURL()})`);
      urls[key].forEach((u, i) => el.style.setProperty(`--crystal-${i}`, u));
    };
    paint();
    const mo = new MutationObserver(paint);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  if (reduce) return null;
  return (
    <div ref={ref} aria-hidden className="snow-sky pointer-events-none fixed inset-x-0 bottom-0 top-[84px] z-[1] overflow-hidden">
      {flakes.map((f, i) => (
        <span key={i} style={f.style}>
          <i style={{ backgroundImage: `var(--crystal-${f.kind})` }} />
        </span>
      ))}
    </div>
  );
}
