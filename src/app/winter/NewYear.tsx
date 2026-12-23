import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { site } from "../data/site";
import { useLang, useT } from "../i18n";
import { yearPair } from "./season";
import { Snowfall, clamp, drawLedges, fitCanvas, growLedges, runWhileVisible, scanText, smooth, wipeLedges, type Ledge } from "./snow";

/**
 * "2026 → 2027": a pinned night scene. Scrolling rolls the last digit over, then the greeting appears.
 * On the snow below, the visitor builds a snowman by rolling three snowballs, one for each step of how Strativu works
 * (find the problem, build the solution, prove the value). A ball can be dragged, moved with the arrow keys, or
 * pressed once to roll by itself. The finished snowman wears the Strativu mark as a hat and follows the pointer.
 */
const STEPS = [
  { en: "Find the problem", az: "Problemi tap" },
  { en: "Build the solution", az: "Həlli qur" },
  { en: "Prove the value", az: "Dəyəri sübut et" },
];
const SIZES = [1, 0.74, 0.54];
const COL = 6; // px per ground column

type Ball = { x: number; r: number; rot: number; rolled: number; hop: number; fromX: number; fromY: number };

export default function NewYear() {
  const wrapRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null);
  const fixedRef = useRef<HTMLSpanElement>(null);
  const reelRef = useRef<HTMLSpanElement>(null);
  const oldRef = useRef<HTMLSpanElement>(null);
  const newRef = useRef<HTMLSpanElement>(null);
  const greetRef = useRef<HTMLDivElement>(null);
  const ballRef = useRef<HTMLButtonElement>(null);
  const manRef = useRef<HTMLButtonElement>(null);
  const resetRef = useRef<() => void>(() => {});
  /** 0–2: which ball is being rolled; 3: the snowman is finished. */
  const [step, setStep] = useState(0);
  const reduce = useReducedMotion();
  const lang = useLang();
  const t = useT();
  const [from, to] = yearPair();
  const a = String(from);
  const b = String(to);
  // How many trailing digits change (2026 → 2027: one; 2029 → 2030: two).
  let same = 0;
  while (same < 4 && a[same] === b[same]) same++;

  useEffect(() => {
    const wrap = wrapRef.current!;
    const stage = stageRef.current!;
    const cv = cvRef.current!;
    const btn = ballRef.current!;
    const man = manRef.current!;
    let ctx = fitCanvas(cv, 1, 1);
    let W = 1;
    let H = 1;
    let R = 60;
    let homeX = 0;
    let snow = new Snowfall(0, 1, 1);
    let fixed: Ledge[] = [];
    let oldCap: Ledge[] = [];
    let newCap: Ledge[] = [];
    let track = new Float32Array(1); // how deep the rolled path is
    let idx = reduce ? 3 : 0;
    let ball: Ball = { x: 0, r: 10, rot: 0, rolled: 0, hop: 0, fromX: 0, fromY: 0 };
    let auto = false;
    let drag: { id: number; dx: number; moved: number } | null = null;
    let joy = 0;
    let awake = reduce ? 1 : 0;
    let flipped = false;
    let lastP = -1;
    const look = { x: 0, y: 0 };
    const eye = { x: 0, y: 0 };
    const hat = new Image();
    hat.src = site.logo.mark2x;

    const base = (x: number) => H * 0.8 - Math.sin((x / W) * 3.1 + 0.4) * H * 0.02 - Math.sin((x / W) * 8 + 1) * H * 0.008;
    const floor = (x: number) => base(x) + (track[clamp(Math.round(x / COL), 0, track.length - 1)] || 0);
    /** Centre of snowman part i. */
    const slot = (i: number) => {
      let y = base(homeX) + R * 0.12;
      for (let k = 0; k <= i; k++) y -= SIZES[k] * R * (k ? 0.82 : 1);
      for (let k = 0; k < i; k++) y -= SIZES[k] * R * 0.78;
      return { x: homeX, y, r: SIZES[i] * R };
    };
    const newBall = () => {
      const r = SIZES[idx] * R * 0.34;
      ball = { x: W * (W < 700 ? 0.16 : 0.24), r, rot: 0, rolled: 0, hop: 0, fromX: 0, fromY: 0 };
      auto = false;
      drag = null;
    };

    const setYear = (p: number) => {
      const k = smooth(clamp((p - 0.12) / 0.42));
      oldRef.current!.style.transform = `translateY(${-k * 100}%)`;
      newRef.current!.style.transform = `translateY(${(1 - k) * 100}%)`;
      const g = smooth(clamp((p - 0.5) / 0.2));
      greetRef.current!.style.opacity = String(g);
      greetRef.current!.style.transform = `translateY(${(1 - g) * 18}px)`;
      return k;
    };
    const progress = () => {
      const r = wrap.getBoundingClientRect();
      return clamp(-r.top / Math.max(1, r.height - H));
    };

    const measure = () => {
      const r = stage.getBoundingClientRect();
      W = r.width;
      H = r.height;
      ctx = fitCanvas(cv, W, H);
      R = Math.min(H * 0.082, W * 0.13, 78);
      homeX = W * (W < 700 ? 0.76 : 0.77);
      track = new Float32Array(Math.ceil(W / COL) + 1);
      const size = parseFloat(getComputedStyle(fixedRef.current!).fontSize);
      const depth = clamp(size * 0.045, 5, 15);
      fixed = scanText(fixedRef.current!, r, depth, true);
      const rest = reelRef.current!.getBoundingClientRect().top;
      const at = (el: HTMLElement) => {
        const list = scanText(el, r, depth, true);
        const dy = rest - el.getBoundingClientRect().top;
        list.forEach((l) => l.top.forEach((v, i) => (l.top[i] = v + dy)));
        return list;
      };
      oldCap = at(oldRef.current!);
      newCap = at(newRef.current!);
      [fixed, oldCap].forEach((s) => s.forEach((l) => l.cap.set(l.max.map((v) => v * 0.7))));
      if (reduce) newCap.forEach((l) => l.cap.set(l.max));
      snow = new Snowfall(reduce ? 60 : Math.round(clamp((W * H) / 8000, 45, 170)), W, H);
      if (idx < 3) newBall();
    };

    const drawBall = (x: number, y: number, r: number, rot: number) => {
      const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r);
      g.addColorStop(0, "#FFFFFF");
      g.addColorStop(0.6, "#E3EDFC");
      g.addColorStop(1, "#A9C2E8");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 6.29);
      ctx.fill();
      // dents that turn with the ball, so the rolling can be seen
      ctx.fillStyle = "rgba(120,152,200,0.28)";
      for (let i = 0; i < 5; i++) {
        const an = rot + i * 1.26;
        const d = r * (0.35 + (i % 3) * 0.2);
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(an) * d, y + Math.sin(an) * d, r * 0.11, r * 0.06, an + 1.5, 0, 6.29);
        ctx.fill();
      }
    };

    const drawMan = (time: number) => {
      const jump = Math.abs(Math.sin(joy * 9)) * joy * R * 0.35;
      const parts = [0, 1, 2].map((i) => slot(i));
      const lean = Math.sin(time * 1.3) * 0.015 * awake;
      ctx.save();
      ctx.translate(homeX, base(homeX) - jump);
      ctx.rotate(lean);
      ctx.translate(-homeX, -base(homeX));
      for (let i = 0; i < Math.min(3, idx); i++) {
        if (i === 1 && awake) {
          // arms behind the body: the right one waves
          const p = parts[1];
          ctx.strokeStyle = "#5B4636";
          ctx.lineCap = "round";
          ctx.lineWidth = Math.max(2.5, R * 0.05);
          const wave = -0.75 + Math.sin(time * 7) * 0.28 * clamp(joy * 2 + 0.25);
          for (const [s, an] of [[-1, 0.35], [1, wave]] as const) {
            const x0 = p.x + s * p.r * 0.8;
            const y0 = p.y - p.r * 0.1;
            const L = R * 0.95 * awake;
            const x1 = x0 + s * Math.cos(an) * L;
            const y1 = y0 + Math.sin(an) * L;
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(x1, y1);
            ctx.moveTo(x0 + (x1 - x0) * 0.7, y0 + (y1 - y0) * 0.7);
            ctx.lineTo(x1 - s * R * 0.02, y1 - R * 0.24);
            ctx.stroke();
          }
        }
        drawBall(parts[i].x, parts[i].y, parts[i].r, i * 1.7);
      }
      if (awake > 0) {
        const [, body, head] = parts;
        const hr = head.r;
        ctx.globalAlpha = awake;
        ctx.fillStyle = "#14233F";
        for (const k of [-0.32, 0.12, 0.54]) {
          ctx.beginPath();
          ctx.arc(body.x + eye.x * 2, body.y + body.r * k, body.r * 0.07, 0, 6.29);
          ctx.fill();
        }
        // scarf
        const sy = head.y + hr * 0.82;
        ctx.strokeStyle = "#0A8BEB";
        ctx.lineCap = "round";
        ctx.lineWidth = hr * 0.34;
        ctx.beginPath();
        ctx.moveTo(head.x - hr * 0.68, sy - hr * 0.06);
        ctx.quadraticCurveTo(head.x, sy + hr * 0.3, head.x + hr * 0.68, sy - hr * 0.06);
        ctx.stroke();
        ctx.strokeStyle = "#0159C5";
        ctx.lineWidth = hr * 0.28;
        ctx.beginPath();
        ctx.moveTo(head.x - hr * 0.5, sy + hr * 0.08);
        ctx.quadraticCurveTo(head.x - hr * 0.72, sy + hr * 0.5, head.x - hr * (0.62 + Math.sin(time * 2.2) * 0.12 + snow.wind * 0.004), sy + hr * 1.0);
        ctx.stroke();
        // face, turned towards the pointer
        const fx = head.x + eye.x * hr * 0.24;
        const fy = head.y + eye.y * hr * 0.14;
        const blink = time % 4.3 < 0.13 ? 0.12 : 1;
        ctx.fillStyle = "#0A0E16";
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(fx + s * hr * 0.32, fy - hr * 0.16, hr * 0.1, hr * 0.12 * blink, 0, 0, 6.29);
          ctx.fill();
        }
        ctx.fillStyle = "#F0813A";
        ctx.beginPath();
        ctx.moveTo(fx - hr * 0.03, fy + hr * 0.0);
        ctx.lineTo(fx + hr * (0.2 + eye.x * 0.6), fy + hr * (0.14 + eye.y * 0.16));
        ctx.lineTo(fx - hr * 0.03, fy + hr * 0.2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#0A0E16";
        ctx.lineWidth = Math.max(1.4, hr * 0.055);
        ctx.beginPath();
        ctx.arc(fx, fy + hr * 0.18, hr * 0.36, 0.45, Math.PI - 0.45);
        ctx.stroke();
        // the mark as a hat
        if (hat.complete && hat.naturalWidth) {
          const w = hr * 1.75;
          const h = (w * 144) / 207;
          const drop = (1 - smooth(awake)) * -60 - Math.sin(clamp(joy) * 3.14) * hr * 0.5;
          ctx.save();
          ctx.translate(head.x + eye.x * hr * 0.08, head.y - hr * 0.55 + drop);
          ctx.rotate(eye.x * 0.08 - 0.06);
          ctx.drawImage(hat, -w / 2, -h, w, h);
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    };

    const draw = (time: number, k: number) => {
      ctx.clearRect(0, 0, W, H);
      const cap = "#EAF2FF";
      drawLedges(ctx, fixed, cap);
      if (k < 0.04) {
        ctx.globalAlpha = 1 - k / 0.04;
        drawLedges(ctx, oldCap, cap);
        ctx.globalAlpha = 1;
      }
      if (k > 0.995) drawLedges(ctx, newCap, cap);
      // far hill, then the field
      ctx.fillStyle = "#1B3A6B";
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W + 12; x += 12) ctx.lineTo(x, H * 0.765 - Math.sin((x / W) * 4 + 2.2) * H * 0.025);
      ctx.lineTo(W, H);
      ctx.fill();
      const g = ctx.createLinearGradient(0, H * 0.77, 0, H);
      g.addColorStop(0, "#F1F6FF");
      g.addColorStop(1, "#9DBAE6");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let i = 0; i < track.length; i++) ctx.lineTo(i * COL, base(i * COL) + ((track[i - 2] ?? 0) + (track[i - 1] ?? 0) + track[i] + (track[i + 1] ?? 0) + (track[i + 2] ?? 0)) / 5);
      ctx.lineTo(W, H);
      ctx.fill();
      ctx.fillStyle = "rgba(30,62,118,0.22)";
      if (idx > 0) {
        ctx.beginPath();
        ctx.ellipse(homeX, base(homeX) + R * 0.14, R * 1.05, R * 0.16, 0, 0, 6.29);
        ctx.fill();
      }
      drawMan(time);
      if (idx < 3) {
        const s = slot(idx);
        if (!ball.hop) {
          ctx.setLineDash([5, 7]);
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = `rgba(214,230,255,${0.55 + Math.sin(time * 2.4) * 0.25})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, 6.29);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        let bx = ball.x;
        let by = floor(ball.x) - ball.r * 0.9;
        if (ball.hop) {
          const h = smooth(clamp(ball.hop));
          bx = ball.fromX + (s.x - ball.fromX) * h;
          by = ball.fromY + (s.y - ball.fromY) * h - Math.sin(h * Math.PI) * R * 1.3;
        } else {
          ctx.fillStyle = "rgba(30,62,118,0.25)";
          ctx.beginPath();
          ctx.ellipse(bx, floor(ball.x) + 2, ball.r * 0.9, ball.r * 0.16, 0, 0, 6.29);
          ctx.fill();
        }
        drawBall(bx, by, ball.r, ball.rot);
        const d = Math.max(56, ball.r * 2 + 20);
        btn.style.width = btn.style.height = `${d}px`;
        btn.style.transform = `translate(${bx - d / 2}px, ${by - d / 2}px)`;
      }
      snow.draw(ctx, "#E8F1FF");
    };

    const roll = (dx: number) => {
      if (idx > 2 || ball.hop) return;
      const x = clamp(ball.x + dx, ball.r, W - ball.r);
      const d = x - ball.x;
      if (!d) return;
      ball.x = x;
      ball.rolled += Math.abs(d);
      ball.rot += d / ball.r;
      const full = SIZES[idx] * R;
      ball.r = full * (0.34 + 0.66 * Math.sqrt(clamp(ball.rolled / (W * 0.46))));
      const c = Math.round(x / COL);
      const n = Math.ceil((ball.r * 0.5) / COL);
      for (let i = c - n; i <= c + n; i++) if (i >= 0 && i < track.length) track[i] = Math.max(track[i], ball.r * 0.16 * (1 - Math.abs(i - c) / (n + 1)));
      if (Math.random() < 0.35) snow.puff(x - Math.sign(d) * ball.r * 0.7, floor(x) - 3, 1, 34, 30);
      if (ball.r >= full * 0.995) {
        ball.r = full;
        ball.fromX = ball.x;
        ball.fromY = floor(ball.x) - ball.r * 0.9;
        ball.hop = 0.001;
        drag = null;
        auto = false;
      }
    };

    const frame = (dt: number, time: number) => {
      const p = progress();
      const k = setYear(p);
      if (k > 0.995 && !flipped) {
        flipped = true;
        // the new digit lands: a burst of snow
        if (lastP >= 0) {
          const r = reelRef.current!.getBoundingClientRect();
          const s = stage.getBoundingClientRect();
          snow.puff(r.left - s.left + r.width / 2, r.top - s.top + r.height * 0.5, 120, 420, 90);
        }
      }
      if (k < 0.6 && flipped) {
        flipped = false;
        newCap.forEach((l) => l.cap.fill(0));
      }
      lastP = p;
      growLedges(fixed, dt);
      if (k < 0.01) growLedges(oldCap, dt);
      if (flipped) growLedges(newCap, dt * 1.6);
      for (let i = 0; i < track.length; i++) track[i] *= 1 - dt * 0.05;
      if (auto) roll((homeX - R * 2.2 > ball.x || ball.rolled < W * 0.02 ? 1 : -1) * dt * W * 0.34);
      if (ball.hop && idx < 3) {
        ball.hop += dt / 0.7;
        ball.rot += dt * 3;
        if (ball.hop >= 1) {
          const s = slot(idx);
          snow.puff(s.x, s.y + s.r * 0.8, 26, 150, 30);
          idx++;
          setStep(idx);
          if (idx < 3) newBall();
          else {
            joy = 1;
            snow.puff(homeX, slot(2).y, 90, 330, 120);
          }
        }
      }
      if (idx === 3) awake = Math.min(1, awake + dt * 1.8);
      joy = Math.max(0, joy - dt * 0.7);
      eye.x += (look.x - eye.x) * Math.min(1, dt * 7);
      eye.y += (look.y - eye.y) * Math.min(1, dt * 7);
      snow.step(dt, time, floor);
      draw(time, k);
    };

    // ── input ──
    const down = (e: PointerEvent) => {
      if (ball.hop || idx > 2) return;
      auto = false;
      drag = { id: e.pointerId, dx: e.clientX - ball.x, moved: 0 };
      btn.setPointerCapture(e.pointerId);
    };
    const dragMove = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId) return;
      const d = e.clientX - drag.dx - ball.x;
      drag.moved += Math.abs(d);
      roll(d);
    };
    let skipClick = false;
    const up = () => {
      skipClick = !!drag && drag.moved > 6;
      if (ball.hop) skipClick = true;
      drag = null;
    };
    const click = () => {
      if (!skipClick) auto = true;
      skipClick = false;
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      auto = false;
      roll(e.key === "ArrowRight" ? 26 : -26);
    };
    const move = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const h = slot(2);
      look.x = clamp((x - h.x) / (W * 0.3), -1, 1);
      look.y = clamp((y - h.y) / (H * 0.35), -1, 1);
      const off = wipeLedges(fixed, x, y, 30) + (flipped ? wipeLedges(newCap, x, y, 30) : 0);
      if (off > 4) snow.puff(x, y - 8, Math.min(10, Math.ceil(off / 10)), 70, 40);
    };
    const poke = () => {
      joy = 1;
      const h = slot(2);
      snow.puff(h.x, h.y, 30, 200, 60);
    };
    resetRef.current = () => {
      idx = 0;
      awake = 0;
      setStep(0);
      newBall();
    };

    let stop = () => {};
    let alive = true;
    const still = () => {
      setYear(1);
      draw(2, 1);
    };
    document.fonts.ready.then(() => {
      if (!alive) return;
      if (reduce) {
        setYear(1);
        setStep(3);
      }
      measure();
      if (reduce) {
        still();
        hat.onload = still;
      } else stop = runWhileVisible(stage, frame);
    });
    let rz = 0;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(rz);
      rz = window.setTimeout(() => {
        // phones change the height a little when the address bar hides: keep the game going
        if (W === 1 || (Math.abs(stage.clientWidth - W) < 1 && Math.abs(stage.clientHeight - H) < 2)) return;
        measure();
        if (reduce) still();
      }, 160);
    });
    ro.observe(stage);
    if (!reduce) {
      btn.addEventListener("pointerdown", down);
      btn.addEventListener("pointermove", dragMove);
      btn.addEventListener("pointerup", up);
      btn.addEventListener("pointercancel", up);
      btn.addEventListener("click", click);
      btn.addEventListener("keydown", key);
      stage.addEventListener("pointermove", move);
      man.addEventListener("click", poke);
    }
    return () => {
      alive = false;
      stop();
      ro.disconnect();
      window.clearTimeout(rz);
      btn.removeEventListener("pointerdown", down);
      btn.removeEventListener("pointermove", dragMove);
      btn.removeEventListener("pointerup", up);
      btn.removeEventListener("pointercancel", up);
      btn.removeEventListener("click", click);
      btn.removeEventListener("keydown", key);
      stage.removeEventListener("pointermove", move);
      man.removeEventListener("click", poke);
    };
  }, [reduce]);

  const digit = "block leading-none";
  return (
    <section
      ref={wrapRef}
      id="new-year"
      aria-label={t({ en: `Happy New Year ${to}`, az: `Yeni ${to}-ci il` })}
      className={`relative -scroll-mt-[88px] md:-scroll-mt-24 ${reduce ? "h-[100svh]" : "h-[230svh]"}`}
    >
      <div ref={stageRef} className="sticky top-0 h-[100svh] overflow-hidden bg-[linear-gradient(180deg,#050B18_0%,#0A1C3A_52%,#1C4076_100%)] text-white">
        <div className="absolute inset-x-0 top-[13svh] flex flex-col items-center text-center">
          <p className="sr-only">{`${from} → ${to}`}</p>
          <div aria-hidden className="flex text-[min(29vw,35svh)] font-semibold leading-none tracking-[-0.04em] tabular-nums">
            <span ref={fixedRef} className={digit}>
              {b.slice(0, same)}
            </span>
            <span ref={reelRef} className="relative block overflow-hidden">
              <span className={`${digit} invisible`}>{b.slice(same)}</span>
              <span ref={oldRef} className={`${digit} absolute inset-0`}>
                {a.slice(same)}
              </span>
              <span ref={newRef} className={`${digit} absolute inset-0 text-[#4CC9FF]`} style={{ transform: "translateY(100%)" }}>
                {b.slice(same)}
              </span>
            </span>
          </div>
          <div ref={greetRef} className="mt-3 px-5" style={{ opacity: 0 }}>
            <h2 className="text-[clamp(24px,3vw,40px)] font-semibold text-white">{t({ en: "Happy New Year", az: "Yeni iliniz mübarək" })}</h2>
            <p className="mx-auto mt-2 max-w-[44ch] text-[clamp(15px,1.3vw,18px)] leading-[1.5] text-[#C5D6F0]">
              {t({ en: "May your problems get smaller and your value grow.", az: "Problemləriniz kiçilsin, dəyəriniz böyüsün." })}
            </p>
          </div>
        </div>

        <canvas ref={cvRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />

        <button
          ref={ballRef}
          type="button"
          hidden={step > 2 || !!reduce}
          aria-label={
            t({ en: "Roll the snowball", az: "Qar topunu diyirlə" }) + (step < 3 ? `: ${STEPS[step][lang]}` : "")
          }
          className="absolute left-0 top-0 cursor-grab touch-pan-y select-none rounded-full focus-visible:outline-[#0159C5] active:cursor-grabbing"
        />
        <button
          ref={manRef}
          type="button"
          hidden={step < 3 || !!reduce}
          aria-label={t({ en: "Say hello to the snowman", az: "Qar adamına salam ver" })}
          className="absolute bottom-[18%] left-[76%] h-[34%] w-[min(40vw,190px)] -translate-x-1/2 cursor-pointer rounded-[var(--r-xl)]"
        />

        {!reduce && (
          <div className="absolute inset-x-0 bottom-[max(4svh,22px)] flex flex-col items-center gap-2 px-5 text-center text-[#0B2347]">
            <ol className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[13px] font-medium md:text-[14.5px]">
              {STEPS.map((s, i) => (
                <li key={s.en} className={`flex items-center gap-1.5 transition-opacity duration-300 ${i <= step ? "opacity-100" : "opacity-60"}`}>
                  <span aria-hidden className={`inline-block h-2.5 w-2.5 rounded-full border border-[#0159C5] ${i < step ? "bg-[#0159C5]" : ""}`} />
                  {s[lang]}
                </li>
              ))}
            </ol>
            {step < 3 ? (
              <p className="text-[13px] md:text-[14px]">
                {t({ en: "Drag the snowball to roll it, or tap it once.", az: "Qar topunu sürüşdürüb diyirlə və ya bir dəfə toxun." })}
              </p>
            ) : (
              <button type="button" onClick={() => resetRef.current()} className="text-[13px] font-semibold text-[#0149A5] underline underline-offset-4 md:text-[14px]">
                {t({ en: "Build another one", az: "Birini də düzəlt" })}
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
