import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { useLang, useT } from "../i18n";
import { Garland } from "./garland";
import { Puffs, clamp, drawLedges, growLedges, placeCanvas, runWhileVisible, scanText, smooth, wipeLedges, type Ledge } from "./snow";
import { Snowman } from "./snowman";
import { makeTree, type Tree } from "./tree";

/**
 * Winter layer of the home hero (the falling crystals are site-wide: SnowSky.tsx).
 *  - fairy lights (garland.ts): swing when the pointer passes, press a bulb to send a wave of colour;
 *  - tree (tree.ts): press it to shake the snow off and change its lights;
 *  - snowman (snowman.ts): roll three snowballs (drag, arrow keys or one press each);
 *  - headline: snow settles on the letters, the pointer brushes it off.
 * Wide screens: tree left, snowman right of the text. Narrow ones: both stand in a strip below the buttons.
 *
 * Cost: each part has its own small canvas and its own pace. At rest the lights and the tree redraw ~20 times a second and
 * nothing else does; a part runs at full speed only while it is being touched. Parts off screen do not draw at all.
 */
const STEPS = [
  { en: "Find the problem", az: "Problemi tap" },
  { en: "Build the solution", az: "Həlli qur" },
  { en: "Prove the value", az: "Dəyəri sübut et" },
];
const COLORS = {
  light: { bit: "#A9C6EE", cap: "#C3D9F6", ground: ["#D3E3F8", "rgba(228,238,251,0)"] },
  dark: { bit: "#E3EDFF", cap: "#EAF2FF", ground: ["#2A4470", "rgba(10,20,40,0)"] },
};
const REST = 1 / 20;
type Layer = ReturnType<typeof placeCanvas>;

export default function HeroWinter() {
  const boxRef = useRef<HTMLDivElement>(null);
  const treeRef = useRef<HTMLButtonElement>(null);
  const ballRef = useRef<HTMLButtonElement>(null);
  const manRef = useRef<HTMLButtonElement>(null);
  const againRef = useRef<HTMLButtonElement>(null);
  const [step, setStep] = useState(0);
  const reduce = useReducedMotion();
  const lang = useLang();
  const t = useT();

  useEffect(() => {
    const box = boxRef.current!;
    const cvs = Array.from(box.querySelectorAll("canvas"));
    const treeBtn = treeRef.current!;
    const ballBtn = ballRef.current!;
    const manBtn = manRef.current!;
    const again = againRef.current!;
    const host = box.closest("section")!;
    const h1 = host.querySelector("h1")!;

    let W = 1;
    let H = 1;
    let L: Record<"ground" | "caps" | "tree" | "man" | "lights" | "puffs", Layer> | null = null;
    let lightsH = 0;
    let ledges: Ledge[] = [];
    let tree: Tree | null = null;
    let treeAt = { x: 0, y: 0 };
    let garland: Garland | null = null;
    let man: Snowman | null = null;
    let wind = 0;
    let load = 0.55;
    let shake = 0;
    let lean = 0;
    let mood = 0;
    let born = -1;
    let lastScroll = window.scrollY;
    let capsDirty = false;
    let capsFull = 0;
    let hadBits = false;
    const due = { tree: 0, man: 0, lights: 0, caps: 0 };
    const puffs = new Puffs();
    const isDark = () => document.documentElement.classList.contains("dark");
    const colors = () => COLORS[isDark() ? "dark" : "light"];

    const ground = (x: number) => H - 34 - Math.sin(x * 0.0042 + 1.1) * 8 - Math.sin(x * 0.011) * 4;

    const measure = () => {
      const r = host.getBoundingClientRect();
      W = r.width;
      H = r.height;
      ledges = scanText(h1, r, clamp(parseFloat(getComputedStyle(h1).fontSize) * 0.1, 3.5, 8));
      if (reduce) ledges.forEach((l) => l.cap.set(l.max));
      capsFull = 0;
      const left = Math.min(W / 2, ...ledges.map((l) => l.x0));
      const wide = W >= 1024;
      const tw = Math.round(wide ? clamp(left - 56, 150, 290) : 116);
      if (!tree || tree.w !== tw) tree = makeTree(tw);
      treeAt = { x: wide ? Math.max(tw / 2 + 18, left / 2) : W * 0.18, y: ground(W * 0.1) + 8 };
      Object.assign(treeBtn.style, { left: `${treeAt.x - tw / 2}px`, top: `${treeAt.y - tree.h}px`, width: `${tw}px`, height: `${tree.h}px` });
      garland = new Garland(W);
      const R = wide ? clamp(W * 0.032, 32, 54) : clamp(W * 0.088, 30, 44);
      const startX = W * (wide ? 0.725 : 0.5);
      man = new Snowman(W * (wide ? 0.905 : 0.8), startX, W, R, ground, puffs, setStep, reduce ? 3 : (man?.step ?? 0));
      if (reduce) man.whenReady(drawAll);
      const top = man.slot(2);
      const mh = ground(man.homeX) - top.y + top.r;
      Object.assign(manBtn.style, { left: `${man.homeX - R}px`, top: `${top.y - top.r}px`, width: `${R * 2}px`, height: `${mh}px` });
      Object.assign(again.style, { left: `${man.homeX}px`, top: `${top.y - top.r * 2.9}px` });

      const h = h1.getBoundingClientRect();
      lightsH = (W < 768 ? 70 : 83) + 110;
      const manL = startX - R * 1.8;
      const manT = H - R * 7.2 - 46;
      L = {
        ground: placeCanvas(cvs[0], 0, H - 60, W, 60, 1),
        caps: placeCanvas(cvs[1], h.left - r.left - 4, h.top - r.top - 12, h.width + 8, h.height + 16),
        tree: placeCanvas(cvs[2], treeAt.x - tw * 0.72, treeAt.y - tree.h * 1.12, tw * 1.44, tree.h * 1.12 + 6),
        man: placeCanvas(cvs[3], manL, manT, W - manL, H - manT),
        lights: placeCanvas(cvs[4], 0, 0, W, lightsH),
        puffs: placeCanvas(cvs[5], 0, 0, W, H, 1),
      };
      due.tree = due.man = due.lights = due.caps = 0;
      drawGround();
    };

    const drawGround = () => {
      if (!L) return;
      const { ctx } = L.ground;
      const c = colors();
      L.ground.clear();
      const g = ctx.createLinearGradient(0, H - 50, 0, H);
      g.addColorStop(0, c.ground[0]);
      g.addColorStop(1, c.ground[1]);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W + 8; x += 8) ctx.lineTo(x, ground(x));
      ctx.lineTo(W, H);
      ctx.fill();
    };
    const drawCaps = () => {
      L!.caps.clear();
      drawLedges(L!.caps.ctx, ledges, colors().cap);
    };
    const drawTree = (time: number) => {
      const grow = reduce ? 1 : smooth(clamp((time - born) / 0.8));
      L!.tree.clear();
      if (grow > 0) tree!.draw(L!.tree.ctx, treeAt.x, treeAt.y, time, { load, shake, lean, mood, grow });
      return grow < 1;
    };
    const drawMan = (time: number) => {
      L!.man.clear();
      man!.draw(L!.man.ctx, time, isDark());
    };
    const drawLights = (time: number) => {
      L!.lights.clear();
      garland!.draw(L!.lights.ctx, time, isDark());
    };
    const drawAll = () => {
      if (!L) return;
      drawGround();
      drawCaps();
      drawTree(2);
      drawMan(2);
      drawLights(2);
    };

    let held = 0;
    const frame = (dt: number, time: number) => {
      if (!L || !tree || !man || !garland) return;
      if (born < 0) born = time + 0.1;
      const y = window.scrollY;
      const dy = clamp(y - lastScroll, -120, 120);
      lastScroll = y;
      wind = clamp(wind * Math.exp(-dt * 1.4) + dy * 0.4, -160, 160);
      const vh = window.innerHeight;
      const seen = (top: number, bottom: number) => bottom > y && top < y + vh;

      if (seen(0, lightsH)) {
        // the rope always advances in real time; it is only drawn less often at rest
        held += dt;
        if (garland.busy || Math.abs(wind) > 8 || time >= due.lights) {
          for (let left = Math.min(held, 0.1); left > 0.001; left -= 1 / 60) garland.step(Math.min(left, 1 / 60), time, wind);
          held = 0;
          due.lights = time + REST;
          drawLights(time);
        }
      }
      shake = shake < 0.01 ? 0 : shake * Math.exp(-dt * 2.6);
      load = Math.min(1, load + dt * 0.03);
      lean += (clamp(wind * 0.0006, -0.05, 0.05) + Math.sin(time * 0.8) * 0.006 - lean) * Math.min(1, dt * 3);
      if (seen(treeAt.y - tree.h * 1.12, treeAt.y) && (shake > 0 || time >= due.tree)) {
        due.tree = drawTree(time) ? 0 : time + REST;
      }
      man.update(dt);
      if (seen(H - man.R * 7, H) && (man.busy || drag || time >= due.man)) {
        due.man = time + REST;
        drawMan(time);
        if (man.step < 3) {
          const p = man.ballPos();
          const d = Math.max(52, man.ball.r * 2 + 14);
          ballBtn.style.width = ballBtn.style.height = `${d}px`;
          ballBtn.style.transform = `translate(${p.x - d / 2}px, ${p.y - d / 2}px)`;
        }
      }
      if (capsDirty || (time >= due.caps && capsFull < 130)) {
        if (!capsDirty) {
          growLedges(ledges, due.caps ? 0.25 : 0);
          capsFull++; // about half a minute of growth, then it rests until it is brushed off
        }
        capsDirty = false;
        due.caps = time + 0.25;
        drawCaps();
      }
      puffs.step(dt);
      if (puffs.bits.length || hadBits) {
        L.puffs.clear();
        puffs.draw(L.puffs.ctx, colors().bit);
        hadBits = puffs.bits.length > 0;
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
        puffs.puff(treeAt.x + (Math.random() - 0.5) * tree.w * (0.15 + 0.8 * u), treeAt.y - tree.h * (0.93 - 0.75 * u), 1, 60, 20);
      }
      load = 0;
    };
    let last = { x: 0, y: 0 };
    const local = (e: PointerEvent) => {
      const r = box.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onMove = (e: PointerEvent) => {
      const p = local(e);
      const vx = p.x - last.x;
      const vy = p.y - last.y;
      last = p;
      if (p.y < lightsH + 40 && garland) {
        garland.push(p.x, p.y, vx, vy);
        host.style.cursor = garland.near(p.x, p.y) ? "pointer" : "";
      }
      if (man) {
        const h = man.slot(2);
        man.look = { x: clamp((p.x - h.x) / (W * 0.25), -1, 1), y: clamp((p.y - h.y) / (H * 0.35), -1, 1) };
      }
      const off = wipeLedges(ledges, p.x, p.y, 26);
      if (off > 0) {
        capsDirty = true;
        capsFull = 0;
        if (off > 3) puffs.puff(p.x, p.y - 8, Math.min(8, Math.ceil(off / 8)), 60, 30);
      }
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
      due.man = 0;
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
          if (reduce) drawAll();
          else stop = runWhileVisible(host, frame);
        }),
      650,
    );
    let rz = 0;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(rz);
      rz = window.setTimeout(() => {
        if (!L || (Math.abs(host.clientWidth - W) < 1 && Math.abs(host.clientHeight - H) < 1)) return;
        measure();
        if (reduce) drawAll();
      }, 160);
    });
    ro.observe(host);
    // light / dark switch: the parts that do not redraw by themselves
    const theme = new MutationObserver(() => {
      if (reduce) return drawAll();
      drawGround();
      capsDirty = true;
    });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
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
      theme.disconnect();
      host.style.cursor = "";
      setStep(0);
    };
  }, [reduce, lang]);

  const tag = "whitespace-nowrap rounded-full border border-line bg-surface px-3 py-1 text-[13px] font-medium text-ink shadow-[var(--e2)]";
  return (
    <div ref={boxRef} className="pointer-events-none absolute inset-0 z-10">
      {["ground", "caps", "tree", "man", "lights", "puffs"].map((k) => (
        <canvas key={k} aria-hidden width={1} height={1} className="absolute" />
      ))}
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
  );
}
