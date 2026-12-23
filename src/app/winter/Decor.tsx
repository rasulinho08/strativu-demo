import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import { Garland } from "./garland";
import { placeCanvas, runWhileVisible } from "./snow";
import { makeTree } from "./tree";

/** Small New Year pieces used along the site. All of them are decoration only and cost nothing while off screen. */

const BALLS = {
  red: ["#F0625D", "#C92E2A", "#7E1512"],
  gold: ["#FFE09A", "#E8B02E", "#9C6B10"],
  blue: ["#6FC3FF", "#1E74E0", "#0B3F8C"],
};

/** Baubles hanging from the top of a section on threads. They sway a little; the pointer gives them a push. */
export function Baubles({ className = "" }: { className?: string }) {
  const items = [
    { c: "gold", len: 74, r: 13, d: 5.2 },
    { c: "red", len: 128, r: 18, d: 6.1 },
    { c: "blue", len: 52, r: 11, d: 4.7 },
  ] as const;
  return (
    <div aria-hidden className={`pointer-events-none absolute top-0 flex gap-3 ${className}`}>
      {items.map((b) => (
        <Bauble key={b.c} {...b} />
      ))}
    </div>
  );
}
function Bauble({ c, len, r, d }: { c: keyof typeof BALLS; len: number; r: number; d: number }) {
  const [hi, mid, lo] = BALLS[c];
  const w = r * 2 + 4;
  return (
    <div
      className="bauble-push"
      onPointerEnter={(e) => (e.currentTarget.dataset.push = "")}
      onAnimationEnd={(e) => e.target === e.currentTarget && delete e.currentTarget.dataset.push}
    >
      <svg className="bauble pointer-events-auto block" style={{ animationDuration: `${d}s` }} width={w} height={len + r * 2 + 8} viewBox={`0 0 ${w} ${len + r * 2 + 8}`}>
        <defs>
          <radialGradient id={`bauble-${c}`} cx="0.35" cy="0.32" r="0.75">
            <stop offset="0" stopColor={hi} />
            <stop offset="0.45" stopColor={mid} />
            <stop offset="1" stopColor={lo} />
          </radialGradient>
        </defs>
        <line x1={w / 2} x2={w / 2} y1="0" y2={len} stroke="var(--line-strong)" strokeWidth="1" />
        <rect x={w / 2 - r * 0.22} y={len - 2} width={r * 0.44} height={r * 0.4} rx="1" fill="#D8B25A" />
        <circle cx={w / 2} cy={len + r + 2} r={r} fill={`url(#bauble-${c})`} />
        <path d={`M${w / 2 - r * 0.92} ${len + r + 4} q${r * 0.92} ${r * 0.5} ${r * 1.84} 0`} fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.5" />
      </svg>
    </div>
  );
}

/** Snow lying on the top edge of a card or picture; the parent must be `relative`. */
export function SnowCap({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 600 34" preserveAspectRatio="none" className={`pointer-events-none absolute inset-x-[1.5%] bottom-full z-10 mb-[-9px] h-[22px] w-[97%] ${className}`}>
      <path
        d="M2 26 C10 12 34 10 58 13 C84 3 128 3 160 10 C196 0 246 4 280 11 C318 2 372 1 410 9 C446 3 494 4 524 12 C556 9 590 12 598 26 C594 32 582 30 574 27 C560 34 540 33 528 27 C508 31 480 32 462 27 C440 34 418 33 402 28 C372 31 342 32 320 27 C300 34 272 34 256 28 C226 31 196 32 172 27 C152 34 126 34 110 28 C86 31 60 32 44 27 C30 33 8 33 2 26 Z"
        className="fill-[#DCE9FA] dark:fill-[#E6EFFC]"
      />
    </svg>
  );
}

/** Fairy lights under the menu on the pages other than Home (there HeroWinter hangs them). */
export function PageLights() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const cv = ref.current!;
    const host = cv.parentElement!;
    let W = 0;
    let g: Garland | null = null;
    let layer: ReturnType<typeof placeCanvas> | null = null;
    let due = 0;
    let held = 0;
    const size = () => {
      if (Math.abs(host.clientWidth - W) < 1) return;
      W = host.clientWidth;
      layer = placeCanvas(cv, 0, 0, W, (W < 768 ? 70 : 83) + 110);
      g = new Garland(W);
      due = 0;
      if (reduce) g.draw(layer.ctx, 2, document.documentElement.classList.contains("dark"));
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(host);
    let last = { x: 0, y: 0 };
    const move = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      const p = { x: e.clientX - r.left, y: e.clientY - r.top };
      if (p.y < 220) g?.push(p.x, p.y, p.x - last.x, p.y - last.y);
      last = p;
    };
    const press = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      const b = g?.near(e.clientX - r.left, e.clientY - r.top);
      if (b) g!.press(b);
    };
    let stop = () => {};
    if (!reduce) {
      host.addEventListener("pointermove", move);
      host.addEventListener("pointerdown", press);
      stop = runWhileVisible(cv, (dt, t) => {
        if (!g || !layer) return;
        held += dt;
        if (!g.busy && t < due) return;
        for (let left = Math.min(held, 0.1); left > 0.001; left -= 1 / 60) g.step(Math.min(left, 1 / 60), t, 0);
        held = 0;
        due = t + 1 / 20;
        layer.clear();
        g.draw(layer.ctx, t, document.documentElement.classList.contains("dark"));
      });
    }
    return () => {
      stop();
      ro.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerdown", press);
    };
  }, [reduce]);
  return <canvas ref={ref} aria-hidden width={1} height={1} className="pointer-events-none absolute z-10" />;
}

/** A row of lit firs on snowy hills, standing on the top edge of the footer. */
export function FooterForest() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const cv = ref.current!;
    const host = cv.parentElement!;
    const H = 190;
    let W = 0;
    let layer: ReturnType<typeof placeCanvas> | null = null;
    let tree: ReturnType<typeof makeTree> | null = null;
    let due = 0;
    const far = (x: number) => H - 46 - Math.sin(x * 0.005 + 0.6) * 14 - Math.sin(x * 0.013) * 5;
    const near = (x: number) => H - 20 - Math.sin(x * 0.0037 + 2) * 10 - Math.sin(x * 0.009) * 4;
    const draw = (t: number) => {
      if (!layer || !tree) return;
      const { ctx } = layer;
      const dark = document.documentElement.classList.contains("dark");
      layer.clear();
      const hill = (f: (x: number) => number, color: string) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, H);
        for (let x = 0; x <= W + 10; x += 10) ctx.lineTo(x, f(x));
        ctx.lineTo(W, H);
        ctx.fill();
      };
      const spots = W < 768 ? [0.12, 0.3, 0.86] : [0.05, 0.11, 0.19, 0.3, 0.71, 0.8, 0.88, 0.95];
      const row = (back: boolean) =>
        spots.forEach((u, i) => {
          if ((i % 2 === 0) !== back) return;
          const x = u * W;
          const s = (back ? 0.52 : 0.86) * (0.85 + ((i * 37) % 10) / 36);
          ctx.save();
          ctx.translate(x, (back ? far(x) : near(x)) + 5);
          ctx.scale(s, s);
          tree!.draw(ctx, 0, 0, t + i * 1.7, { load: 1, shake: 0, lean: 0, mood: i, grow: 1 });
          ctx.restore();
        });
      hill(far, dark ? "#16294A" : "#E3EDFA");
      row(true);
      hill(near, dark ? "#22395F" : "#D3E3F8");
      row(false);
    };
    const size = () => {
      if (Math.abs(host.clientWidth - W) < 1) return;
      W = host.clientWidth;
      layer = placeCanvas(cv, 0, 0, W, H, 1.25);
      cv.style.top = `${-H}px`; // stands on the footer's top edge
      due = 0;
      if (reduce) draw(2);
    };
    let stop = () => {};
    // built when it comes near, so it does not slow the first screen down
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        tree = makeTree(104);
        size();
        ro.observe(host);
        if (!reduce)
          stop = runWhileVisible(cv, (_, t) => {
            if (t < due) return;
            due = t + 1 / 7;
            draw(t);
          });
      },
      { rootMargin: "700px" },
    );
    const ro = new ResizeObserver(size);
    io.observe(host);
    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
    };
  }, [reduce]);
  return <canvas ref={ref} aria-hidden width={1} height={1} className="pointer-events-none absolute" />;
}
