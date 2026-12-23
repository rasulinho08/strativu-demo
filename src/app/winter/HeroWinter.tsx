import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import { site } from "../data/site";
import { useLang, useT } from "../i18n";
import { Snowfall, clamp, drawLedges, fitCanvas, growLedges, runWhileVisible, scanText, smooth, wipeLedges, type Ledge } from "./snow";

/**
 * Winter layer of the home hero (sits over the section, ignores the pointer except on its two buttons):
 *  - the tree: five Strativu marks stacked by size, each turning on its own; the mark's three spheres are the lights;
 *  - snow falls, settles on the headline's letters and on the ground; moving the pointer over the headline brushes it off;
 *  - pressing the tree shakes the snow off it.
 * Wide screens: the tree stands left of the headline. Narrow ones: it stands in a strip below the buttons.
 */
const TIERS = [0.4, 0.55, 0.7, 0.85, 1];
const RATIO = 144 / 207;
/** Sphere centres in the mark image (share of width / height). */
const LIGHTS = [
  [0.5, 0.096],
  [0.087, 0.6],
  [0.917, 0.6],
];
const COLORS = {
  light: { flake: "#8FB2E2", cap: "#C3D9F6", ground: ["#D3E3F8", "rgba(228,238,251,0)"], trunk: "#33425C" },
  dark: { flake: "#DCE9FF", cap: "#EAF2FF", ground: ["#1E3459", "rgba(10,20,40,0)"], trunk: "#31435F" },
};

export default function HeroWinter() {
  const cvRef = useRef<HTMLCanvasElement>(null);
  const treeRef = useRef<HTMLButtonElement>(null);
  const reduce = useReducedMotion();
  const lang = useLang();
  const t = useT();

  useEffect(() => {
    const cv = cvRef.current;
    const btn = treeRef.current;
    const host = cv?.closest("section");
    const h1 = host?.querySelector("h1");
    if (!cv || !btn || !host || !h1) return;

    let ctx = fitCanvas(cv, 1, 1);
    let W = 1;
    let H = 1;
    let snow = new Snowfall(0, 1, 1);
    let ledges: Ledge[] = [];
    let tree = { x: 0, base: 0, w: 0, h: 0 };
    let load = 0.25; // snow on the branches, 0..1
    let shake = 0;
    let born = -1;
    let lastScroll = window.scrollY;
    const spin = TIERS.map(() => 0);

    const mark = new Image();
    mark.src = site.logo.mark2x;
    mark.onload = () => reduce && still();

    const ground = (x: number) => H - 30 - Math.sin(x * 0.0042 + 1.1) * 9 - Math.sin(x * 0.011) * 4;

    const measure = () => {
      const r = host.getBoundingClientRect();
      W = r.width;
      H = r.height;
      ctx = fitCanvas(cv, W, H);
      const size = parseFloat(getComputedStyle(h1).fontSize);
      ledges = scanText(h1, r, clamp(size * 0.1, 3.5, 8));
      if (reduce) ledges.forEach((l) => l.cap.set(l.max));
      const left = Math.min(W / 2, ...ledges.map((l) => l.x0));
      const side = W >= 1024;
      const w = side ? clamp(left - 70, 110, 250) : 132;
      const h = treeHeight(w);
      const x = side ? Math.max(w / 2 + 22, left / 2) : W * 0.27;
      tree = { x, base: ground(x) + 6, w, h };
      Object.assign(btn.style, { left: `${x - w / 2}px`, top: `${tree.base - h}px`, width: `${w}px`, height: `${h}px` });
      snow = new Snowfall(reduce ? 0 : Math.round(clamp((W * H) / 11000, 32, 120)), W, H);
    };

    const treeHeight = (w: number) => TIERS.reduce((s, k, i) => s + k * w * RATIO * (i ? 0.52 : 1), 0) + w * 0.12;

    const draw = (time: number) => {
      const c = COLORS[document.documentElement.classList.contains("dark") ? "dark" : "light"];
      ctx.clearRect(0, 0, W, H);
      const g = ctx.createLinearGradient(0, H - 48, 0, H);
      g.addColorStop(0, c.ground[0]);
      g.addColorStop(1, c.ground[1]);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W + 8; x += 8) ctx.lineTo(x, ground(x));
      ctx.lineTo(W, H);
      ctx.fill();

      if (mark.complete && mark.naturalWidth) {
        ctx.fillStyle = c.trunk;
        ctx.fillRect(tree.x - tree.w * 0.035, tree.base - tree.w * 0.24, tree.w * 0.07, tree.w * 0.24);
        let bottom = tree.base - tree.w * 0.12;
        for (let i = TIERS.length - 1; i >= 0; i--) {
          const w = TIERS[i] * tree.w;
          const h = w * RATIO;
          // tiers drop in one after another, the lowest first
          const k = reduce ? 1 : clamp((time - born - (TIERS.length - 1 - i) * 0.16) / 0.55);
          if (k > 0) {
            const dir = i % 2 ? -1 : 1;
            const sway = reduce ? 0 : Math.sin(time * 0.55 + i * 0.8) * 0.3;
            const yaw = sway + spin[i] * dir + Math.sin(time * 34 + i) * shake * 0.25;
            const cos = Math.cos(yaw);
            const sx = Math.sign(cos || 1) * Math.max(0.06, Math.abs(cos));
            ctx.save();
            ctx.globalAlpha = k;
            ctx.translate(tree.x + Math.sin(time * 40 + i) * shake * 3, bottom - (1 - smooth(k)) * 60);
            ctx.scale(sx, 1);
            ctx.drawImage(mark, -w / 2, -h, w, h);
            // snow on the two shoulders of the mark
            if (load > 0.03) {
              ctx.strokeStyle = c.cap;
              ctx.lineCap = "round";
              ctx.lineWidth = Math.max(0.5, load * w * 0.034);
              for (const s of [-1, 1]) {
                ctx.beginPath();
                ctx.moveTo(s * w * 0.068, -h * 0.79);
                ctx.quadraticCurveTo(s * w * 0.15, -h * 0.56, s * w * 0.345, -h * 0.485);
                ctx.stroke();
              }
            }
            LIGHTS.forEach(([lx, ly], j) => {
              const on = 0.35 + 0.65 * Math.max(0, Math.sin(time * 1.5 + i * 1.9 + j * 2.4)) + shake * 0.4;
              const rr = w * 0.13;
              const px = (lx - 0.5) * w;
              const py = (ly - 1) * h;
              const glow = ctx.createRadialGradient(px, py, 0, px, py, rr);
              glow.addColorStop(0, `rgba(255,236,190,${clamp(on) * 0.95})`);
              glow.addColorStop(0.35, `rgba(255,205,110,${clamp(on) * 0.45})`);
              glow.addColorStop(1, "rgba(255,205,110,0)");
              ctx.fillStyle = glow;
              ctx.fillRect(px - rr, py - rr, rr * 2, rr * 2);
            });
            ctx.restore();
          }
          bottom -= h * 0.52;
        }
      }
      drawLedges(ctx, ledges, c.cap);
      snow.draw(ctx, c.flake);
    };

    const still = () => {
      load = 0.8;
      draw(2);
    };

    const frame = (dt: number, time: number) => {
      if (born < 0) born = time + 0.3;
      const y = window.scrollY;
      const dy = clamp(y - lastScroll, -120, 120);
      lastScroll = y;
      snow.wind += dy * 0.5;
      // one full turn per tier, one tier after another, so the tree keeps its shape
      const turn = (i: number) => smooth(clamp((y / H) * 2.4 - i * 0.35)) * Math.PI * 2;
      for (let i = 0; i < spin.length; i++) spin[i] += (turn(i) - spin[i]) * Math.min(1, dt * (2.4 + i * 0.7));
      shake *= Math.exp(-dt * 3.2);
      load = Math.min(1, load + dt * 0.035);
      growLedges(ledges, dt);
      snow.step(dt, time, ground);
      draw(time);
    };

    const onShake = () => {
      shake = 1;
      const n = Math.round(12 + load * 26);
      let y = tree.base - tree.w * 0.2;
      for (let i = TIERS.length - 1; i >= 0; i--) {
        for (let k = 0; k < n / 4; k++) snow.puff(tree.x + (Math.random() - 0.5) * TIERS[i] * tree.w, y, 2, 70, 30);
        y -= TIERS[i] * tree.w * RATIO * 0.52;
      }
      load = 0;
    };
    let px = 0;
    const onMove = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      snow.wind += clamp((x - px) * 0.12, -8, 8);
      px = x;
      const off = wipeLedges(ledges, x, y, 26);
      if (off > 3) snow.puff(x, y - 8, Math.min(8, Math.ceil(off / 8)), 60, 30);
    };

    let stop = () => {};
    let alive = true;
    const boot = () => {
      if (!alive) return;
      measure();
      if (reduce) still();
      else stop = runWhileVisible(host, frame);
    };
    // The headline rises into place on load: measure it once it has settled and its font is in.
    const timer = window.setTimeout(() => document.fonts.ready.then(boot), 650);
    let rz = 0;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(rz);
      rz = window.setTimeout(() => {
        const r = host.getBoundingClientRect();
        if (Math.abs(r.width - W) < 1 && Math.abs(r.height - H) < 1) return;
        if (W === 1) return;
        measure();
        if (reduce) still();
      }, 160);
    });
    ro.observe(host);
    if (!reduce) {
      btn.addEventListener("click", onShake);
      host.addEventListener("pointermove", onMove);
    }
    return () => {
      alive = false;
      stop();
      window.clearTimeout(timer);
      window.clearTimeout(rz);
      ro.disconnect();
      btn.removeEventListener("click", onShake);
      host.removeEventListener("pointermove", onMove);
    };
  }, [reduce, lang]);

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      <canvas ref={cvRef} aria-hidden className="absolute inset-0 h-full w-full" />
      <button
        ref={treeRef}
        type="button"
        tabIndex={reduce ? -1 : 0}
        aria-hidden={reduce || undefined}
        aria-label={t({ en: "Shake the snow off the tree", az: "Yolkanın qarını silkələ" })}
        className="pointer-events-auto absolute cursor-pointer rounded-[var(--r-lg)]"
      />
      <a
        href="#new-year"
        className="pointer-events-auto absolute bottom-[58px] left-[52%] flex items-center gap-3 rounded-full border border-line bg-surface/90 py-2 pl-2 pr-4 text-[14px] font-medium text-ink shadow-[var(--e2)] transition-colors hover:border-line-strong lg:bottom-14 lg:left-auto lg:right-[4vw]"
      >
        <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden>
          <circle cx="16" cy="16" r="14" fill="#E6F0FE" stroke="#BDD4FC" />
          <circle cx="11.5" cy="13.5" r="1.7" fill="#0A0E16" />
          <circle cx="20.5" cy="13.5" r="1.7" fill="#0A0E16" />
          <path d="M15.5 16.5 L25 19 L15.5 20 Z" fill="#F0813A" />
        </svg>
        {t({ en: "Build a snowman", az: "Qar adamı düzəlt" })}
      </a>
    </div>
  );
}
