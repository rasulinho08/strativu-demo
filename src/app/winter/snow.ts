/** Shared canvas parts of the winter scenes: falling flakes and snow that settles on the letters of real page text. */

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const STEP = 2; // px per snow column

/** Snow lying on one word: `top` is the first inked pixel of every column, `max` how much snow that slope can hold. */
export type Ledge = { x0: number; top: Float32Array; cap: Float32Array; max: Float32Array };

/** Finds the upper outline of the text inside `el`, in the coordinates of `host`. `perGlyph`: for tabular digits (each centred in its cell). */
export function scanText(el: Element, host: DOMRect, depth: number, perGlyph = false): Ledge[] {
  const cv = document.createElement("canvas");
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  const out: Ledge[] = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent ?? "";
    const cs = getComputedStyle(node.parentElement!);
    for (const m of text.matchAll(perGlyph ? /\S/g : /\S+/g)) {
      range.setStart(node, m.index!);
      range.setEnd(node, m.index! + m[0].length);
      const r = range.getBoundingClientRect();
      if (r.width < 4) continue;
      const w = Math.ceil(r.width);
      const h = Math.ceil(r.height);
      cv.width = w;
      cv.height = h;
      ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      if ("letterSpacing" in ctx) (ctx as { letterSpacing: string }).letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
      const mt = ctx.measureText(m[0]);
      const box = mt.fontBoundingBoxAscent + mt.fontBoundingBoxDescent;
      if (!perGlyph) ctx.scale(w / Math.max(1, mt.width), 1);
      ctx.fillText(m[0], perGlyph ? (w - mt.width) / 2 : 0, (h - box) / 2 + mt.fontBoundingBoxAscent);
      const px = ctx.getImageData(0, 0, w, h).data;
      const n = Math.floor(w / STEP);
      const top = new Float32Array(n).fill(NaN);
      for (let i = 0; i < n; i++) {
        for (let y = 0; y < h; y++) {
          if (px[(y * w + i * STEP) * 4 + 3] > 120) {
            top[i] = r.top - host.top + y;
            break;
          }
        }
      }
      // Flat parts hold snow, steep parts and edges do not.
      const raw = top.map((t, i) => {
        const a = top[i - 1];
        const b = top[i + 1];
        if (Number.isNaN(t) || !(a >= 0 || a < 0) || !(b >= 0 || b < 0)) return 0;
        return depth * clamp(1.15 - Math.abs(b - a) / (2 * STEP));
      });
      const max = raw.map((v, i) => Math.min(v, ((raw[i - 2] ?? 0) + (raw[i - 1] ?? 0) + v + (raw[i + 1] ?? 0) + (raw[i + 2] ?? 0)) / 5 + 0.4));
      out.push({ x0: r.left - host.left, top, cap: new Float32Array(n), max });
    }
  }
  return out;
}

export function growLedges(ledges: Ledge[], dt: number) {
  for (const l of ledges)
    for (let i = 0; i < l.cap.length; i++) if (l.cap[i] < l.max[i]) l.cap[i] += dt * l.max[i] * 0.16 * Math.random();
}

/** Wipes snow near a point; returns how much came off (for the puff). */
export function wipeLedges(ledges: Ledge[], x: number, y: number, radius: number) {
  let off = 0;
  for (const l of ledges) {
    const a = Math.max(0, Math.floor((x - radius - l.x0) / STEP));
    const b = Math.min(l.cap.length - 1, Math.ceil((x + radius - l.x0) / STEP));
    for (let i = a; i <= b; i++) {
      if (Math.abs(l.top[i] - y) > radius * 1.6) continue;
      off += l.cap[i];
      l.cap[i] = 0;
    }
  }
  return off;
}

export function drawLedges(ctx: CanvasRenderingContext2D, ledges: Ledge[], fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (const l of ledges) {
    const cap = (i: number) => (l.cap[Math.max(0, i - 2)] + l.cap[Math.max(0, i - 1)] + l.cap[i] * 2 + l.cap[Math.min(l.cap.length - 1, i + 1)] + l.cap[Math.min(l.cap.length - 1, i + 2)]) / 6;
    let start = -1;
    for (let i = 0; i <= l.cap.length; i++) {
      const on = i < l.cap.length && l.cap[i] > 0.25 && (start < 0 || Math.abs(l.top[i] - l.top[i - 1]) < 5);
      if (on && start < 0) start = i;
      if (!on && start >= 0) {
        ctx.moveTo(l.x0 + start * STEP, l.top[start] + 1);
        for (let j = start; j < i; j++) ctx.lineTo(l.x0 + j * STEP, l.top[j] - cap(j));
        for (let j = i - 1; j >= start; j--) ctx.lineTo(l.x0 + j * STEP, l.top[j] + 1 + l.cap[j] * 0.3);
        ctx.closePath();
        start = -1;
      }
    }
  }
  ctx.fill();
}

type Flake = { x: number; y: number; r: number; v: number; p: number };
type Bit = { x: number; y: number; vx: number; vy: number; r: number; life: number; max: number };

/** Falling snow plus short-lived loose bits (puffs, bursts). */
export class Snowfall {
  flakes: Flake[] = [];
  bits: Bit[] = [];
  wind = 0;
  constructor(count: number, public w: number, public h: number) {
    for (let i = 0; i < count; i++) this.flakes.push(this.make(Math.random() * h));
  }
  private make(y: number): Flake {
    const near = Math.random() ** 2.2;
    return { x: Math.random() * this.w, y, r: 0.8 + near * 2.4, v: 22 + near * 58, p: Math.random() * 6.28 };
  }
  puff(x: number, y: number, n: number, speed = 60, up = 40) {
    for (let i = 0; i < n && this.bits.length < 420; i++) {
      const a = Math.random() * 6.28;
      const s = speed * (0.25 + Math.random() * 0.75);
      const max = 0.7 + Math.random() * 1.1;
      this.bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - up, r: 0.8 + Math.random() * 1.9, life: max, max });
    }
  }
  step(dt: number, t: number, floor: (x: number) => number) {
    this.wind *= Math.exp(-dt * 1.4);
    for (const f of this.flakes) {
      f.y += f.v * dt;
      f.x += (Math.sin(t * 0.7 + f.p) * 9 + this.wind * (0.4 + f.r * 0.3)) * dt;
      if (f.x < -6) f.x += this.w + 12;
      if (f.x > this.w + 6) f.x -= this.w + 12;
      if (f.y > floor(f.x)) Object.assign(f, this.make(-8));
    }
    for (const b of this.bits) {
      b.vy += 130 * dt;
      b.vx *= 1 - 1.4 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
    }
    this.bits = this.bits.filter((b) => b.life > 0);
  }
  draw(ctx: CanvasRenderingContext2D, color: string) {
    ctx.fillStyle = color;
    for (const f of this.flakes) {
      ctx.globalAlpha = 0.35 + (f.r / 3.2) * 0.55;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, 6.29);
      ctx.fill();
    }
    for (const b of this.bits) {
      ctx.globalAlpha = clamp((b.life / b.max) * 1.4);
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, 6.29);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

/** Runs `frame` only while `el` is on screen and the tab is visible. Returns a stop function. */
export function runWhileVisible(el: Element, frame: (dt: number, t: number) => void) {
  let id = 0;
  let last = 0;
  let seen = false;
  const loop = (ms: number) => {
    id = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (ms - last) / 1000 || 0.016);
    last = ms;
    frame(dt, ms / 1000);
  };
  const sync = () => {
    cancelAnimationFrame(id);
    id = 0;
    if (seen && !document.hidden) {
      last = performance.now();
      id = requestAnimationFrame(loop);
    }
  };
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    sync();
  });
  io.observe(el);
  document.addEventListener("visibilitychange", sync);
  return () => {
    cancelAnimationFrame(id);
    io.disconnect();
    document.removeEventListener("visibilitychange", sync);
  };
}

/** Sizes a canvas to its host at a capped pixel ratio and sets up CSS-pixel drawing. */
export function fitCanvas(cv: HTMLCanvasElement, w: number, h: number) {
  const dpr = Math.min(window.devicePixelRatio || 1, w < 700 ? 2 : 1.5);
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  const ctx = cv.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}
