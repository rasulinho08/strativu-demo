import { clamp } from "./snow";
import { LAMP } from "./tree";

/**
 * Fairy lights hung under the menu bar. The wire is a small rope simulation: the pointer pushes it, scrolling makes it swing.
 * Pressing a bulb switches it and sends a wave of colour along the whole wire.
 */
type P = { x: number; y: number; ox: number; oy: number; pin: boolean };
type Bulb = { rope: number; i: number; c: number; on: boolean; a: number; va: number; x: number; y: number; order: number };

export class Garland {
  ropes: { pts: P[]; len: number }[] = [];
  bulbs: Bulb[] = [];
  private wave = -1;
  private waveFrom = 0;
  private glows = new Map<string, HTMLCanvasElement>();

  constructor(W: number) {
    const phone = W < 768;
    const y = phone ? 70 : 83; // lower edge of the menu bar
    const x0 = Math.max(phone ? 30 : 44, (W - 1240) / 2 + 26);
    const x1 = W - x0;
    const n = Math.max(2, Math.round((x1 - x0) / 290));
    const hooks: [number, number][] = [[-2, phone ? 40 : 20]];
    for (let i = 0; i <= n; i++) hooks.push([x0 + ((x1 - x0) * i) / n, y]);
    hooks.push([W + 2, phone ? 40 : 20]);
    let order = 0;
    for (let r = 0; r < hooks.length - 1; r++) {
      const [ax, ay] = hooks[r];
      const [bx, by] = hooks[r + 1];
      const d = Math.hypot(bx - ax, by - ay);
      const seg = Math.max(3, Math.round(d / 17));
      const pts: P[] = [];
      for (let i = 0; i <= seg; i++) {
        const q = i / seg;
        const px = ax + (bx - ax) * q;
        const py = ay + (by - ay) * q + Math.sin(q * Math.PI) * d * 0.17;
        pts.push({ x: px, y: py, ox: px, oy: py, pin: i === 0 || i === seg });
      }
      this.ropes.push({ pts, len: (d * 1.075) / seg });
      for (let i = 1; i < seg; i += 2) this.bulbs.push({ rope: r, i, c: order % LAMP.length, on: true, a: 0, va: 0, x: 0, y: 0, order: order++ });
    }
    for (let k = 0; k < 90; k++) this.step(1 / 60, 0, 0);
  }

  step(dt: number, t: number, wind: number) {
    const f = Math.min(dt, 1 / 40);
    for (const r of this.ropes) {
      for (const p of r.pts) {
        if (p.pin) continue;
        const vx = (p.x - p.ox) * 0.985;
        const vy = (p.y - p.oy) * 0.985;
        p.ox = p.x;
        p.oy = p.y;
        p.x += vx + (Math.sin(t * 0.9 + p.x * 0.01) * 26 + wind * 5) * f * f;
        p.y += vy + 900 * f * f;
      }
      for (let k = 0; k < 7; k++)
        for (let i = 1; i < r.pts.length; i++) {
          const a = r.pts[i - 1];
          const b = r.pts[i];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy) || 1;
          const m = ((d - r.len) / d) * (a.pin || b.pin ? 1 : 0.5);
          if (!a.pin) {
            a.x += dx * m;
            a.y += dy * m;
          }
          if (!b.pin) {
            b.x -= dx * m;
            b.y -= dy * m;
          }
        }
    }
    for (const b of this.bulbs) {
      const p = this.ropes[b.rope].pts[b.i];
      b.va += (-b.a * 60 - (p.x - p.ox) * 26) * f - b.va * 2.2 * f;
      b.a = clamp(b.a + b.va * f, -1.2, 1.2);
      b.x = p.x - Math.sin(b.a) * 12;
      b.y = p.y + Math.cos(b.a) * 12;
    }
    if (this.wave >= 0) {
      const before = this.wave;
      this.wave += dt * 34;
      for (const b of this.bulbs) {
        const d = Math.abs(b.order - this.waveFrom);
        if (d > before && d <= this.wave) {
          b.c = (b.c + 1) % LAMP.length;
          if (d) b.on = true;
          b.va += b.order > this.waveFrom ? -4 : 4;
        }
      }
      if (this.wave > this.bulbs.length) this.wave = -1;
    }
  }

  push(x: number, y: number, vx: number, vy: number) {
    for (const r of this.ropes)
      for (const p of r.pts) {
        if (p.pin) continue;
        const k = 1 - Math.hypot(p.x - x, p.y + 8 - y) / 58;
        if (k <= 0) continue;
        p.x += clamp(vx, -16, 16) * k * 0.55;
        p.y += clamp(vy, -16, 16) * k * 0.55;
      }
  }
  near(x: number, y: number): Bulb | undefined {
    return this.bulbs.find((b) => Math.hypot(b.x - x, b.y - y) < 17);
  }
  press(b: Bulb) {
    b.on = !b.on;
    this.waveFrom = b.order;
    this.wave = 0;
  }

  private glow(color: string) {
    let cv = this.glows.get(color);
    if (!cv) {
      cv = document.createElement("canvas");
      cv.width = cv.height = 96;
      const c = cv.getContext("2d")!;
      const g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
      g.addColorStop(0, `${color}D0`);
      g.addColorStop(0.3, `${color}55`);
      g.addColorStop(1, `${color}00`);
      c.fillStyle = g;
      c.fillRect(0, 0, 96, 96);
      this.glows.set(color, cv);
    }
    return cv;
  }

  draw(c: CanvasRenderingContext2D, t: number, dark: boolean) {
    c.strokeStyle = dark ? "#58766A" : "#2C4A3E";
    c.lineWidth = 1.6;
    c.beginPath();
    for (const r of this.ropes) {
      const p = r.pts;
      c.moveTo(p[0].x, p[0].y);
      for (let i = 1; i < p.length - 1; i++) c.quadraticCurveTo(p[i].x, p[i].y, (p[i].x + p[i + 1].x) / 2, (p[i].y + p[i + 1].y) / 2);
      c.lineTo(p[p.length - 1].x, p[p.length - 1].y);
    }
    c.stroke();
    for (const b of this.bulbs) {
      const p = this.ropes[b.rope].pts[b.i];
      const col = LAMP[b.c];
      const lit = b.on ? 0.72 + 0.28 * Math.sin(t * 1.4 + b.order * 1.7) : 0;
      if (lit) {
        c.globalAlpha = lit;
        const s = dark ? 62 : 48;
        c.drawImage(this.glow(col), b.x - s / 2, b.y - s / 2, s, s);
        c.globalAlpha = 1;
      }
      c.save();
      c.translate(p.x, p.y);
      c.rotate(b.a);
      c.fillStyle = dark ? "#3D5A4D" : "#21392F";
      c.fillRect(-2.6, 0, 5.2, 6);
      c.beginPath();
      c.moveTo(-3, 6);
      c.bezierCurveTo(-6.6, 11, -4.4, 17, 0, 20);
      c.bezierCurveTo(4.4, 17, 6.6, 11, 3, 6);
      c.closePath();
      c.fillStyle = b.on ? col : dark ? "#33415A" : "#B7C2D2";
      c.fill();
      c.fillStyle = `rgba(255,255,255,${b.on ? 0.75 : 0.35})`;
      c.beginPath();
      c.ellipse(-1.3, 11.5, 1.3, 3, 0.2, 0, 6.29);
      c.fill();
      c.restore();
    }
  }
}
