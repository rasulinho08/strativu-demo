import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { useLang, useT } from "../i18n";
import { Garland } from "./garland";
import { Snowfall, clamp, crystalSprites, drawLedges, fitCanvas, growLedges, runWhileVisible, scanText, smooth, wipeLedges, type Ledge } from "./snow";
import { Snowman } from "./snowman";
import { makeTree, type Tree } from "./tree";

/**
 * Winter layer of the home hero. Two canvases: crystals fall behind the text; the fairy lights, tree, snowman and the snow
 * lying on the headline are in front of it.
 *  - fairy lights (garland.ts): swing when the pointer passes, press a bulb to send a wave of colour;
 *  - tree (tree.ts): press it to shake the snow off and change its lights;
 *  - snowman (snowman.ts): roll three snowballs (drag, arrow keys or one press each);
 *  - headline: snow settles on the letters, the pointer brushes it off.
 * Wide screens: tree left, snowman right of the text. Narrow ones: both stand in a strip below the buttons.
 */
const STEPS = [
  { en: "Find the problem", az: "Problemi tap" },
  { en: "Build the solution", az: "Həlli qur" },
  { en: "Prove the value", az: "Dəyəri sübut et" },
];
const COLORS = {
  light: { ice: "#5C8FD6", shine: "#EAF3FF", bit: "#A9C6EE", cap: "#C3D9F6", ground: ["#D3E3F8", "rgba(228,238,251,0)"] },
  dark: { ice: "#BFD8FF", shine: "#FFFFFF", bit: "#E3EDFF", cap: "#EAF2FF", ground: ["#2A4470", "rgba(10,20,40,0)"] },
};

export default function HeroWinter() {
  const backRef = useRef<HTMLCanvasElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null);
  const treeRef = useRef<HTMLButtonElement>(null);
  const ballRef = useRef<HTMLButtonElement>(null);
  const manRef = useRef<HTMLButtonElement>(null);
  const againRef = useRef<HTMLButtonElement>(null);
  const [step, setStep] = useState(0);
  const reduce = useReducedMotion();
  const lang = useLang();
  const t = useT();

  useEffect(() => {
    const cv = cvRef.current!;
    const back = backRef.current!;
    const treeBtn = treeRef.current!;
    const ballBtn = ballRef.current!;
    const manBtn = manRef.current!;
    const again = againRef.current!;
    const host = cv.closest("section")!;
    const h1 = host.querySelector("h1")!;

    let ctx = fitCanvas(cv, 1, 1);
    let bctx = fitCanvas(back, 1, 1);
    let W = 1;
    let H = 1;
    let snow = new Snowfall(0, 1, 1);
    let ledges: Ledge[] = [];
    let tree: Tree | null = null;
    let treeAt = { x: 0, y: 0 };
    let garland: Garland | null = null;
    let man: Snowman | null = null;
    let load = 0.55;
    let shake = 0;
    let lean = 0;
    let mood = 0;
    let born = -1;
    let lastScroll = window.scrollY;
    const sprites = { light: crystalSprites(COLORS.light.ice, COLORS.light.shine), dark: crystalSprites(COLORS.dark.ice, COLORS.dark.shine) };

    const ground = (x: number) => H - 34 - Math.sin(x * 0.0042 + 1.1) * 8 - Math.sin(x * 0.011) * 4;

    const measure = () => {
      const r = host.getBoundingClientRect();
      W = r.width;
      H = r.height;
      ctx = fitCanvas(cv, W, H);
      bctx = fitCanvas(back, W, H);
      ledges = scanText(h1, r, clamp(parseFloat(getComputedStyle(h1).fontSize) * 0.1, 3.5, 8));
      if (reduce) ledges.forEach((l) => l.cap.set(l.max));
      const left = Math.min(W / 2, ...ledges.map((l) => l.x0));
      const wide = W >= 1024;
      const tw = wide ? clamp(left - 56, 150, 290) : 116;
      tree = makeTree(tw);
      treeAt = { x: wide ? Math.max(tw / 2 + 18, left / 2) : W * 0.18, y: ground(W * 0.1) + 8 };
      Object.assign(treeBtn.style, { left: `${treeAt.x - tw / 2}px`, top: `${treeAt.y - tree.h}px`, width: `${tw}px`, height: `${tree.h}px` });
      snow = new Snowfall(Math.round(clamp((W * H) / 17000, 22, 78)), W, H);
      garland = new Garland(W);
      const R = wide ? clamp(W * 0.032, 32, 54) : clamp(W * 0.088, 30, 44);
      man = new Snowman(W * (wide ? 0.905 : 0.8), W * (wide ? 0.725 : 0.5), W, R, ground, snow, setStep, reduce ? 3 : (man?.step ?? 0));
      if (reduce) man.whenReady(still);
      const top = man.slot(2);
      const mh = ground(man.homeX) - top.y + top.r;
      Object.assign(manBtn.style, { left: `${man.homeX - R}px`, top: `${top.y - top.r}px`, width: `${R * 2}px`, height: `${mh}px` });
      Object.assign(again.style, { left: `${man.homeX}px`, top: `${top.y - top.r * 2.9}px` });
    };

    const draw = (time: number) => {
      const dark = document.documentElement.classList.contains("dark");
      const c = COLORS[dark ? "dark" : "light"];
      bctx.clearRect(0, 0, W, H);
      snow.drawFlakes(bctx, sprites[dark ? "dark" : "light"], time);
      ctx.clearRect(0, 0, W, H);
      const g = ctx.createLinearGradient(0, H - 50, 0, H);
      g.addColorStop(0, c.ground[0]);
      g.addColorStop(1, c.ground[1]);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W + 8; x += 8) ctx.lineTo(x, ground(x));
      ctx.lineTo(W, H);
      ctx.fill();
      const grow = reduce ? 1 : smooth(clamp((time - born) / 0.8));
      if (grow > 0) tree?.draw(ctx, treeAt.x, treeAt.y, time, { load, shake, lean, mood, grow });
      man?.draw(ctx, time, dark);
      drawLedges(ctx, ledges, c.cap);
      garland?.draw(ctx, time, dark);
      snow.drawBits(ctx, c.bit);
    };
    const still = () => draw(2);

    const frame = (dt: number, time: number) => {
      if (born < 0) born = time + 0.1;
      const y = window.scrollY;
      const dy = clamp(y - lastScroll, -120, 120);
      lastScroll = y;
      snow.wind = clamp(snow.wind + dy * 0.4, -160, 160);
      shake *= Math.exp(-dt * 2.6);
      lean += (clamp(snow.wind * 0.0006, -0.05, 0.05) + Math.sin(time * 0.8) * 0.006 - lean) * Math.min(1, dt * 3);
      load = Math.min(1, load + dt * 0.03);
      growLedges(ledges, dt);
      garland?.step(dt, time, snow.wind);
      man?.update(dt);
      snow.step(dt, time, ground);
      draw(time);
      if (man && man.step < 3) {
        const p = man.ballPos();
        const d = Math.max(52, man.ball.r * 2 + 14);
        ballBtn.style.width = ballBtn.style.height = `${d}px`;
        ballBtn.style.transform = `translate(${p.x - d / 2}px, ${p.y - d / 2}px)`;
      }
    };

    // ── input ──
    const onShake = () => {
      if (!tree) return;
      shake = 1;
      mood++;
      const n = Math.round(10 + load * 40);
      for (let k = 0; k < n; k++) {
        const u = Math.random();
        snow.puff(treeAt.x + (Math.random() - 0.5) * tree.w * (0.15 + 0.8 * u), treeAt.y - tree.h * (0.93 - 0.75 * u), 1, 60, 20);
      }
      load = 0;
    };
    let last = { x: 0, y: 0 };
    const local = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onMove = (e: PointerEvent) => {
      const p = local(e);
      const vx = p.x - last.x;
      const vy = p.y - last.y;
      last = p;
      snow.wind += clamp(vx * 0.08, -6, 6);
      garland?.push(p.x, p.y, vx, vy);
      host.style.cursor = garland?.near(p.x, p.y) ? "pointer" : "";
      if (man) {
        const h = man.slot(2);
        man.look = { x: clamp((p.x - h.x) / (W * 0.25), -1, 1), y: clamp((p.y - h.y) / (H * 0.35), -1, 1) };
      }
      const off = wipeLedges(ledges, p.x, p.y, 26);
      if (off > 3) snow.puff(p.x, p.y - 8, Math.min(8, Math.ceil(off / 8)), 60, 30);
    };
    const onPress = (e: PointerEvent) => {
      const p = local(e);
      const b = garland?.near(p.x, p.y);
      if (b) garland!.press(b);
    };
    let drag: { id: number; dx: number; moved: number } | null = null;
    let skipClick = false;
    const down = (e: PointerEvent) => {
      if (!man || man.ball.hop || man.step > 2) return;
      man.auto = false;
      drag = { id: e.pointerId, dx: e.clientX - man.ball.x, moved: 0 };
      ballBtn.setPointerCapture(e.pointerId);
    };
    const dragMove = (e: PointerEvent) => {
      if (!man || !drag || drag.id !== e.pointerId) return;
      const d = e.clientX - drag.dx - man.ball.x;
      drag.moved += Math.abs(d);
      man.roll(d);
      if (man.ball.hop) {
        drag = null;
        skipClick = true;
      }
    };
    const up = () => {
      if (drag) skipClick = drag.moved > 6;
      drag = null;
    };
    const click = () => {
      if (!skipClick && man) man.auto = true;
      skipClick = false;
    };
    const key = (e: KeyboardEvent) => {
      if (!man || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
      e.preventDefault();
      man.auto = false;
      man.roll(e.key === "ArrowRight" ? 20 : -20);
    };
    const poke = () => man?.poke();
    const restart = () => man?.reset();

    let stop = () => {};
    let alive = true;
    // The headline rises into place on load: measure it once it has settled and its font is in.
    const timer = window.setTimeout(
      () =>
        document.fonts.ready.then(() => {
          if (!alive) return;
          if (reduce) setStep(3);
          measure();
          if (reduce) still();
          else stop = runWhileVisible(host, frame);
        }),
      650,
    );
    let rz = 0;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(rz);
      rz = window.setTimeout(() => {
        if (W === 1 || (Math.abs(host.clientWidth - W) < 1 && Math.abs(host.clientHeight - H) < 1)) return;
        measure();
        if (reduce) still();
      }, 160);
    });
    ro.observe(host);
    const off = new AbortController();
    if (!reduce) {
      const o = { signal: off.signal };
      treeBtn.addEventListener("click", onShake, o);
      host.addEventListener("pointermove", onMove, o);
      host.addEventListener("pointerdown", onPress, o);
      ballBtn.addEventListener("pointerdown", down, o);
      ballBtn.addEventListener("pointermove", dragMove, o);
      ballBtn.addEventListener("pointerup", up, o);
      ballBtn.addEventListener("pointercancel", up, o);
      ballBtn.addEventListener("click", click, o);
      ballBtn.addEventListener("keydown", key, o);
      manBtn.addEventListener("click", poke, o);
      again.addEventListener("click", restart, o);
    }
    return () => {
      alive = false;
      stop();
      off.abort();
      window.clearTimeout(timer);
      window.clearTimeout(rz);
      ro.disconnect();
      host.style.cursor = "";
      setStep(0);
    };
  }, [reduce, lang]);

  const tag = "whitespace-nowrap rounded-full border border-line bg-surface px-3 py-1 text-[13px] font-medium text-ink shadow-[var(--e2)]";
  return (
    <>
      <canvas ref={backRef} aria-hidden className="pointer-events-none absolute inset-0 z-0 h-full w-full" />
      <div className="pointer-events-none absolute inset-0 z-10">
        <canvas ref={cvRef} aria-hidden className="absolute inset-0 h-full w-full" />
        <button
          ref={treeRef}
          type="button"
          hidden={!!reduce}
          aria-label={t({ en: "Shake the snow off the tree", az: "Yolkanın qarını silkələ" })}
          className="pointer-events-auto absolute cursor-pointer rounded-[var(--r-lg)]"
        />
        <button
          ref={ballRef}
          type="button"
          hidden={step > 2 || !!reduce}
          aria-label={t({ en: "Roll the snowball", az: "Qar topunu diyirlə" }) + (step < 3 ? `: ${STEPS[step][lang]}` : "")}
          style={{ transform: "translateX(-300px)" }}
          className="pointer-events-auto absolute left-0 top-0 cursor-grab touch-pan-y select-none rounded-full active:cursor-grabbing"
        >
          {step < 3 && (
            <span aria-hidden className={`${tag} pointer-events-none absolute bottom-full left-1/2 mb-1 -translate-x-1/2`}>
              {step === 0 ? t({ en: "Roll me", az: "Məni diyirlə" }) : STEPS[step][lang]}
            </span>
          )}
        </button>
        <button
          ref={manRef}
          type="button"
          hidden={step < 3 || !!reduce}
          aria-label={t({ en: "Say hello to the snowman", az: "Qar adamına salam ver" })}
          className="pointer-events-auto absolute cursor-pointer rounded-[var(--r-xl)]"
        />
        <button
          ref={againRef}
          type="button"
          hidden={step < 3 || !!reduce}
          className={`${tag} pointer-events-auto absolute -translate-x-1/2 -translate-y-full transition-colors hover:border-line-strong`}
        >
          {t({ en: "Build another", az: "Birini də düzəlt" })}
        </button>
      </div>
    </>
  );
}
