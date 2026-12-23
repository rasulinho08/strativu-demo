import { site } from "../data/site";
import { Puffs, clamp, smooth } from "./snow";

/**
 * The snowman on the hero's snow: three balls to roll, one for each step of how Strativu works. A ball grows as it rolls and
 * hops into place when it is big enough. The finished snowman wears the Strativu mark as a hat and looks at the pointer.
 */
const SIZES = [1, 0.74, 0.54];

export class Snowman {
  step = 0;
  awake = 0;
  joy = 0;
  auto = false;
  look = { x: 0, y: 0 };
  ball = { x: 0, r: 10, rot: 0, rolled: 0, hop: 0, fromX: 0, fromY: 0 };
  private eye = { x: 0, y: 0 };
  private hat = new Image();
  constructor(
    public homeX: number,
    private startX: number,
    private maxX: number,
    public R: number,
    private ground: (x: number) => number,
    private snow: Puffs,
    private onStep: (n: number) => void,
    step = 0,
  ) {
    this.hat.src = site.logo.mark2x;
    this.step = step;
    if (step === 3) this.awake = 1;
    this.next();
  }
  whenReady(f: () => void) {
    this.hat.addEventListener("load", f);
  }
  private next() {
    this.auto = false;
    if (this.step < 3) this.ball = { x: this.startX, r: SIZES[this.step] * this.R * 0.42, rot: 0, rolled: 0, hop: 0, fromX: 0, fromY: 0 };
  }
  reset() {
    this.step = 0;
    this.awake = 0;
    this.next();
    this.onStep(0);
  }
  slot(i: number) {
    let y = this.ground(this.homeX) + this.R * 0.12;
    for (let k = 0; k <= i; k++) y -= SIZES[k] * this.R * (k ? 0.82 : 1);
    for (let k = 0; k < i; k++) y -= SIZES[k] * this.R * 0.78;
    return { x: this.homeX, y, r: SIZES[i] * this.R };
  }
  /** Centre of the ball being rolled. */
  ballPos() {
    const b = this.ball;
    if (!b.hop) return { x: b.x, y: this.ground(b.x) - b.r * 0.88 };
    const s = this.slot(Math.min(2, this.step));
    const h = smooth(clamp(b.hop));
    return { x: b.fromX + (s.x - b.fromX) * h, y: b.fromY + (s.y - b.fromY) * h - Math.sin(h * Math.PI) * this.R * 1.2 };
  }
  roll(dx: number) {
    const b = this.ball;
    if (this.step > 2 || b.hop) return;
    const x = clamp(b.x + dx, this.startX - this.R * 0.6, this.maxX - b.r);
    const d = x - b.x;
    if (!d) return;
    b.x = x;
    b.rolled += Math.abs(d);
    b.rot += d / b.r;
    const full = SIZES[this.step] * this.R;
    const k = clamp(b.rolled / (Math.abs(this.homeX - this.startX) * 0.8));
    b.r = full * (0.42 + 0.58 * Math.sqrt(k));
    if (Math.random() < 0.4) this.snow.puff(x - Math.sign(d) * b.r * 0.7, this.ground(x) - 3, 1, 34, 30);
    if (k >= 1) {
      const p = this.ballPos();
      Object.assign(b, { r: full, hop: 0.001, fromX: p.x, fromY: p.y });
      this.auto = false;
    }
  }
  poke() {
    this.joy = 1;
    const h = this.slot(2);
    this.snow.puff(h.x, h.y, 26, 170, 60);
  }
  update(dt: number) {
    const b = this.ball;
    if (this.auto) this.roll(dt * Math.max(150, (this.homeX - this.startX) * 0.75));
    if (b.hop && this.step < 3) {
      b.hop += dt / 0.65;
      b.rot += dt * 3;
      if (b.hop >= 1) {
        const s = this.slot(this.step);
        this.snow.puff(s.x, s.y + s.r * 0.8, 20, 130, 30);
        this.step++;
        this.onStep(this.step);
        if (this.step === 3) {
          b.hop = 0;
          this.joy = 1;
          this.snow.puff(this.homeX, this.slot(2).y, 60, 260, 100);
        } else this.next();
      }
    }
    if (this.step === 3) this.awake = Math.min(1, this.awake + dt * 1.8);
    this.joy = Math.max(0, this.joy - dt * 0.7);
    this.eye.x += (this.look.x - this.eye.x) * Math.min(1, dt * 7);
    this.eye.y += (this.look.y - this.eye.y) * Math.min(1, dt * 7);
  }

  /** Something is moving fast enough to need every frame. */
  get busy() {
    return this.auto || this.ball.hop > 0 || this.joy > 0 || (this.step === 3 && this.awake < 1) || Math.abs(this.look.x - this.eye.x) + Math.abs(this.look.y - this.eye.y) > 0.02;
  }

  private drawBall(c: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number) {
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r);
    g.addColorStop(0, "#FFFFFF");
    g.addColorStop(0.55, "#E6EFFC");
    g.addColorStop(1, "#9DBAE4");
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r, 0, 6.29);
    c.fill();
    c.fillStyle = "rgba(110,145,198,0.26)";
    for (let i = 0; i < 5; i++) {
      const an = rot + i * 1.26;
      const d = r * (0.35 + (i % 3) * 0.2);
      c.beginPath();
      c.ellipse(x + Math.cos(an) * d, y + Math.sin(an) * d, r * 0.1, r * 0.055, an + 1.5, 0, 6.29);
      c.fill();
    }
  }

  draw(c: CanvasRenderingContext2D, t: number, dark: boolean) {
    const { R, homeX, eye, awake, joy } = this;
    const base = this.ground(homeX);
    c.fillStyle = dark ? "rgba(0,0,0,0.35)" : "rgba(60,100,165,0.2)";
    if (this.step > 0) {
      c.beginPath();
      c.ellipse(homeX, base + R * 0.1, R * 1.05, R * 0.14, 0, 0, 6.29);
      c.fill();
    }
    const parts = [0, 1, 2].map((i) => this.slot(i));
    c.save();
    c.translate(homeX, base - Math.abs(Math.sin(joy * 9)) * joy * R * 0.35);
    c.rotate(Math.sin(t * 1.3) * 0.015 * awake);
    c.translate(-homeX, -base);
    for (let i = 0; i < Math.min(3, this.step); i++) {
      if (i === 1 && awake) {
        const p = parts[1];
        c.strokeStyle = dark ? "#8A6B52" : "#5B4636";
        c.lineCap = "round";
        c.lineWidth = Math.max(2.2, R * 0.055);
        const wave = -0.75 + Math.sin(t * 7) * 0.28 * clamp(joy * 2 + 0.25);
        for (const [s, an] of [[-1, 0.35], [1, wave]] as const) {
          const x0 = p.x + s * p.r * 0.8;
          const y0 = p.y - p.r * 0.1;
          const x1 = x0 + s * Math.cos(an) * R * 0.95 * awake;
          const y1 = y0 + Math.sin(an) * R * 0.95 * awake;
          c.beginPath();
          c.moveTo(x0, y0);
          c.lineTo(x1, y1);
          c.moveTo(x0 + (x1 - x0) * 0.7, y0 + (y1 - y0) * 0.7);
          c.lineTo(x1 - s * R * 0.02, y1 - R * 0.24);
          c.stroke();
        }
      }
      this.drawBall(c, parts[i].x, parts[i].y, parts[i].r, i * 1.7);
    }
    if (awake) this.face(c, t, parts[1], parts[2]);
    c.restore();

    if (this.step < 3) {
      const s = this.slot(this.step);
      if (!this.ball.hop) {
        c.setLineDash([4, 6]);
        c.lineWidth = 1.5;
        c.strokeStyle = dark ? "#8FAEEE" : "#6E97D6";
        c.globalAlpha = 0.6 + Math.sin(t * 2.4) * 0.25;
        c.beginPath();
        c.arc(s.x, s.y, s.r, 0, 6.29);
        c.stroke();
        c.setLineDash([]);
        c.globalAlpha = 1;
      }
      const p = this.ballPos();
      this.drawBall(c, p.x, p.y, this.ball.r, this.ball.rot);
    }
  }

  private face(c: CanvasRenderingContext2D, t: number, body: { x: number; y: number; r: number }, head: { x: number; y: number; r: number }) {
    const { eye, awake, joy } = this;
    const r = head.r;
    c.globalAlpha = awake;
    c.fillStyle = "#14233F";
    for (const k of [-0.32, 0.12, 0.54]) {
      c.beginPath();
      c.arc(body.x + eye.x * 2, body.y + body.r * k, body.r * 0.07, 0, 6.29);
      c.fill();
    }
    const sy = head.y + r * 0.82;
    c.lineCap = "round";
    c.strokeStyle = "#D9302C";
    c.lineWidth = r * 0.34;
    c.beginPath();
    c.moveTo(head.x - r * 0.68, sy - r * 0.06);
    c.quadraticCurveTo(head.x, sy + r * 0.3, head.x + r * 0.68, sy - r * 0.06);
    c.stroke();
    c.strokeStyle = "#A81F1C";
    c.lineWidth = r * 0.28;
    c.beginPath();
    c.moveTo(head.x - r * 0.5, sy + r * 0.08);
    c.quadraticCurveTo(head.x - r * 0.72, sy + r * 0.5, head.x - r * (0.62 + Math.sin(t * 2.2) * 0.12), sy + r);
    c.stroke();
    const fx = head.x + eye.x * r * 0.24;
    const fy = head.y + eye.y * r * 0.14;
    c.fillStyle = "#0A0E16";
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(fx + s * r * 0.32, fy - r * 0.16, r * 0.1, r * 0.12 * (t % 4.3 < 0.13 ? 0.12 : 1), 0, 0, 6.29);
      c.fill();
    }
    c.fillStyle = "#F0813A";
    c.beginPath();
    c.moveTo(fx - r * 0.03, fy);
    c.lineTo(fx + r * (0.2 + eye.x * 0.6), fy + r * (0.14 + eye.y * 0.16));
    c.lineTo(fx - r * 0.03, fy + r * 0.2);
    c.closePath();
    c.fill();
    c.strokeStyle = "#0A0E16";
    c.lineWidth = Math.max(1.3, r * 0.055);
    c.beginPath();
    c.arc(fx, fy + r * 0.18, r * 0.36, 0.45, Math.PI - 0.45);
    c.stroke();
    if (this.hat.complete && this.hat.naturalWidth) {
      const w = r * 1.75;
      const h = (w * 144) / 207;
      c.save();
      c.translate(head.x + eye.x * r * 0.08, head.y - r * 0.55 - (1 - smooth(awake)) * 50 - Math.sin(clamp(joy) * 3.14) * r * 0.5);
      c.rotate(eye.x * 0.08 - 0.06);
      c.drawImage(this.hat, -w / 2, -h, w, h);
      c.restore();
    }
    c.globalAlpha = 1;
  }
}
