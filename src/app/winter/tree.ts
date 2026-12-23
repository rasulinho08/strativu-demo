import { clamp, glowSprite } from "./snow";

/** A green fir with snow, twinkling lights, hanging baubles and a gold star. Needles are drawn once into a sprite. */
export const LAMP = ["#FFC94D", "#FF5A4F", "#4FB3FF", "#5FE08A"];
const BAUBLES = ["#D9302C", "#E8B02E", "#1E74E0", "#D9302C", "#C9D3E2"];
const LAYERS = 8;

export type Tree = ReturnType<typeof makeTree>;

export function makeTree(w: number) {
  const h = w * 1.52;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const K = Math.min(1.5, window.devicePixelRatio || 1); // sprite pixels per CSS pixel
  const sheet = () => {
    const cv = document.createElement("canvas");
    cv.width = Math.ceil(w * 1.12 * K);
    cv.height = Math.ceil(h * 1.05 * K);
    const c = cv.getContext("2d")!;
    c.scale(K, K);
    c.translate(w * 0.56, h * 1.0);
    c.lineCap = "round";
    return { cv, c };
  };
  const green = sheet();
  const white = sheet();
  const g = green.c;
  // origin: foot of the trunk; y goes up as negative
  g.fillStyle = "#5A3D28";
  g.fillRect(-w * 0.04, -h * 0.16, w * 0.08, h * 0.16);
  g.fillStyle = "rgba(0,0,0,0.25)";
  g.fillRect(w * 0.005, -h * 0.16, w * 0.035, h * 0.16);

  const lights: { x: number; y: number; c: number; p: number }[] = [];
  const baubles: { x: number; y: number; r: number; c: string; p: number }[] = [];
  const half = (u: number) => w * 0.5 * (0.13 + 0.87 * u); // u: 0 top, 1 bottom
  for (let i = LAYERS - 1; i >= 0; i--) {
    const u = i / (LAYERS - 1);
    const hw = half(u);
    const y0 = -h * (0.93 - 0.74 * u);
    const drop = h * (0.05 + 0.055 * u);
    const boughs = 9 + Math.round(u * 12);
    for (let pass = 0; pass < 2; pass++) {
      for (let b = 0; b <= boughs; b++) {
        const k = (b / boughs) * 2 - 1 + (rnd() - 0.5) * 0.12;
        const len = pass ? 0.8 + rnd() * 0.12 : 0.94 + rnd() * 0.08;
        const ex = k * hw * len;
        const ey = y0 + drop * (1.15 - Math.abs(k) * 0.35) * (pass ? 0.82 : 1);
        const sx = k * hw * 0.12;
        const sy = y0 - h * 0.055;
        const n = Math.round(9 + hw * 0.16);
        const dx = ex - sx;
        const dy = ey - sy;
        const an = Math.atan2(dy, dx);
        for (let j = 2; j <= n; j++) {
          const q = j / n;
          const x = sx + dx * q;
          const y = sy + dy * q + Math.sin(q * 3.14) * -h * 0.008;
          const light = (pass ? 33 : 22) + q * 9 + rnd() * 8 - (k > 0 ? 3 : 0);
          g.strokeStyle = `hsl(${146 + rnd() * 14} ${44 + rnd() * 12}% ${light}%)`;
          g.lineWidth = Math.max(0.7, w * 0.0052);
          const nl = w * (0.03 + rnd() * 0.016);
          for (const s of [-1, 1]) {
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x + Math.cos(an + s * 0.62) * nl, y + Math.sin(an + s * 0.62) * nl);
            g.stroke();
          }
        }
        // snow lies on the ends of the upper boughs
        if (pass && rnd() > 0.42) {
          white.c.fillStyle = rnd() > 0.5 ? "#FFFFFF" : "#DDE9FA";
          const from = 0.55 + rnd() * 0.3;
          for (let j = 0; j < 3 + rnd() * 2; j++) {
            const q = from + j * 0.055;
            white.c.beginPath();
            white.c.ellipse(sx + dx * q, sy + dy * q - w * 0.008, w * (0.014 + rnd() * 0.012), w * (0.008 + rnd() * 0.006), an * 0.4 + (rnd() - 0.5) * 0.5, 0, 6.29);
            white.c.fill();
          }
        }
      }
    }
    if (i > 0) {
      const nl = 2 + Math.round(u * 4);
      for (let j = 0; j < nl; j++) {
        const k = nl === 1 ? 0 : (j / (nl - 1)) * 1.6 - 0.8 + (rnd() - 0.5) * 0.1;
        lights.push({ x: k * hw, y: y0 + drop * (0.45 + 0.3 * (1 - k * k)), c: (i + j) % LAMP.length, p: rnd() * 6.28 });
      }
      const nb = 1 + Math.round(u * 2.6);
      for (let j = 0; j < nb; j++) {
        const k = ((j + 0.5) / nb) * 2 - 1;
        baubles.push({
          x: (k * 0.88 + (rnd() - 0.5) * 0.14) * hw,
          y: y0 + drop * 0.98,
          r: w * (0.024 + rnd() * 0.009),
          c: BAUBLES[(i * 2 + j) % BAUBLES.length],
          p: rnd() * 6.28,
        });
      }
    }
  }

  const star = (c: CanvasRenderingContext2D, r: number) => {
    c.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      const q = k % 2 ? r * 0.45 : r;
      c.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    c.closePath();
  };
  const glow = (c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, a: number) => {
    c.globalAlpha = a;
    c.drawImage(glowSprite(color), x - r, y - r, r * 2, r * 2);
    c.globalAlpha = 1;
  };
  // every bauble colour once, at the largest size
  const B = 48;
  const balls = new Map(
    [...new Set(BAUBLES)].map((color) => {
      const cv = document.createElement("canvas");
      cv.width = B;
      cv.height = B * 1.2;
      const c = cv.getContext("2d")!;
      const r = B / 2 - 1;
      c.fillStyle = "#D8B25A";
      c.fillRect(B / 2 - r * 0.22, 0, r * 0.44, r * 0.45);
      const y = B * 1.2 - r - 1;
      const gr = c.createRadialGradient(B / 2 - r * 0.35, y - r * 0.35, r * 0.08, B / 2, y, r * 1.05);
      gr.addColorStop(0, "#FFFFFF");
      gr.addColorStop(0.25, color);
      gr.addColorStop(1, "#0B1220");
      c.beginPath();
      c.arc(B / 2, y, r, 0, 6.29);
      c.fillStyle = color;
      c.fill();
      c.globalAlpha = 0.62;
      c.fillStyle = gr;
      c.fill();
      return [color, cv] as const;
    }),
  );

  /** `mood` moves the colours of the lights one step on; `lean` tilts the tree; `load` is the snow on it (0–1). */
  const draw = (c: CanvasRenderingContext2D, x: number, y: number, t: number, o: { load: number; shake: number; lean: number; mood: number; grow: number }) => {
    c.save();
    c.translate(x, y);
    c.transform(1, 0, -o.lean - Math.sin(t * 38) * o.shake * 0.035, 1, 0, 0);
    c.scale(o.grow, o.grow);
    const put = (s: HTMLCanvasElement) => c.drawImage(s, -w * 0.56, -h * 1.0, s.width / K, s.height / K);
    // presents
    for (const [gx, gw, gh, box, rib] of [[0.2, 0.19, 0.14, "#C92E2A", "#F4D9A0"], [-0.31, 0.15, 0.17, "#1660C9", "#EAF2FF"]] as const) {
      c.fillStyle = box;
      c.fillRect(gx * w, -gh * w, gw * w, gh * w);
      c.fillStyle = rib;
      c.fillRect((gx + gw * 0.42) * w, -gh * w, gw * 0.16 * w, gh * w);
      c.strokeStyle = rib;
      c.lineWidth = w * 0.012;
      for (const s of [-1, 1]) {
        c.beginPath();
        c.ellipse((gx + gw * 0.5 + s * 0.026) * w, (-gh - 0.016) * w, w * 0.026, w * 0.013, s * -0.5, 0, 6.29);
        c.stroke();
      }
    }
    put(green.cv);
    c.globalAlpha = clamp(o.load);
    put(white.cv);
    c.globalAlpha = 1;
    for (const b of baubles) {
      const sw = Math.sin(t * 1.6 + b.p) * 0.07 + Math.sin(t * 15 + b.p) * o.shake * 0.6 + o.lean * 2;
      c.save();
      c.translate(b.x, b.y);
      c.rotate(sw);
      c.drawImage(balls.get(b.c)!, -b.r, 0, b.r * 2, b.r * 2.4);
      c.restore();
    }
    for (const l of lights) {
      const on = clamp(0.5 + 0.6 * Math.sin(t * 1.9 + l.p) + o.shake);
      const col = LAMP[(l.c + o.mood) % LAMP.length];
      glow(c, l.x, l.y, w * 0.062, col, on * 0.85);
      c.fillStyle = on > 0.35 ? "#FFF8E6" : col;
      c.beginPath();
      c.arc(l.x, l.y, w * 0.0095, 0, 6.29);
      c.fill();
    }
    // star
    c.translate(0, -h * 0.985);
    glow(c, 0, 0, w * 0.2, "#FFD667", 0.55 + Math.sin(t * 2) * 0.15);
    c.rotate(Math.sin(t * 0.9) * 0.06 + Math.sin(t * 24) * o.shake * 0.14);
    star(c, w * 0.078);
    const sg = c.createLinearGradient(-w * 0.07, -w * 0.07, w * 0.07, w * 0.07);
    sg.addColorStop(0, "#FFF0B0");
    sg.addColorStop(0.5, "#F6BE35");
    sg.addColorStop(1, "#D48A12");
    c.fillStyle = sg;
    c.fill();
    c.restore();
  };
  return { w, h, draw };
}
