import { useRef } from "react";
import { useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";

/** A sentence whose words light up one after another as it is scrolled through the screen. Reduced motion: plain text. */
export function TextReveal({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const shown = useRef<string[]>([]);
  const reduce = useReducedMotion();
  const words = text.split(" ");
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  const paint = (p: number) => {
    const el = ref.current;
    if (!el) return;
    const head = p * (words.length + 3);
    for (let i = 0; i < el.children.length; i++) {
      const o = (0.16 + 0.84 * Math.min(1, Math.max(0, (head - i) / 3))).toFixed(2);
      if (shown.current[i] === o) continue;
      shown.current[i] = o;
      (el.children[i] as HTMLElement).style.opacity = o;
    }
  };
  useMotionValueEvent(scrollYProgress, "change", paint);
  if (reduce) return <p className={className}>{text}</p>;
  return (
    <p ref={ref} className={className}>
      {words.map((w, i) => (
        <span key={`${i}-${w}`} style={{ opacity: 0.16 }}>
          {w}{" "}
        </span>
      ))}
    </p>
  );
}
