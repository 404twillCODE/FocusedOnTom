import { useEffect, useRef } from "react";
import { useMotion } from "../motion/MotionProvider";

type Mote = {
  // where it belongs in the wordmark, -0.5..0.5 of the mark's width
  hx: number; hy: number;
  // where it starts out in space
  angle: number; radius: number; depth: number;
  delay: number; color: string;
  ox: number; oy: number; vx: number; vy: number;
};
const COLORS = ["#f4f0e8", "#a7dce9", "#ff8054"];
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };

/** Points covering the words, so thousands of particles can spell them. */
function wordPoints(count: number, stacked: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = stacked ? 640 : 200;
  const draw = canvas.getContext("2d", { willReadFrequently: true })!;
  draw.textAlign = "center";
  draw.textBaseline = "middle";
  const lines = stacked ? ["FOCUSED", "ON TOM."] : ["FOCUSED ON TOM."];
  lines.forEach((text, i) => {
    draw.font = `800 ${stacked ? 270 : 150}px Manrope, Arial, sans-serif`;
    draw.fillText(text, 600, (canvas.height / lines.length) * (i + 0.5), 1180);
  });
  const data = draw.getImageData(0, 0, canvas.width, canvas.height).data;
  const inside: [number, number][] = [];
  for (let y = 0; y < canvas.height; y += 2)
    for (let x = 0; x < canvas.width; x += 2)
      if (data[(y * canvas.width + x) * 4 + 3] > 128) inside.push([x, y]);
  // shuffled and used once each, so stars spread evenly instead of clumping
  for (let i = inside.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [inside[i], inside[j]] = [inside[j], inside[i]];
  }
  return inside.slice(0, count).map(([x, y]) => {
    return [x / 1200 - 0.5, (y - canvas.height / 2) / 1200] as const;
  });
}

/** A crisp dot with only a faint halo, drawn once per colour and stamped. */
function glow(color: string) {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 64;
  const draw = sprite.getContext("2d")!;
  const halo = draw.createRadialGradient(32, 32, 0, 32, 32, 32);
  halo.addColorStop(0, color + "30");
  halo.addColorStop(1, color + "00");
  draw.fillStyle = halo;
  draw.fillRect(0, 0, 64, 64);
  draw.fillStyle = color;
  draw.beginPath();
  draw.arc(32, 32, 18, 0, Math.PI * 2);
  draw.fill();
  return sprite;
}

/** The closing stars: scrolling gathers them into the name. Move to brush
 * them aside, click to send a ripple through them. */
export default function FinaleSky() {
  const { disabled } = useMotion();
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const surface = canvas.current,
      section = surface?.closest<HTMLElement>(".horizon"),
      context = surface?.getContext("2d");
    if (!surface || !section || !context || disabled) return;
    const sprites = new Map(COLORS.map((color) => [color, glow(color)]));
    let motes: Mote[] = [],
      frame = 0,
      last = 0,
      shown = -1,
      visible = false,
      width = 0,
      height = 0;
    const pointer = { x: -999, y: -999 };

    function size() {
      const ratio = Math.min(devicePixelRatio || 1, 2);
      width = surface!.clientWidth;
      height = surface!.clientHeight;
      surface!.width = width * ratio;
      surface!.height = height * ratio;
      context!.setTransform(ratio, 0, 0, ratio, 0, 0);
      const narrow = innerWidth <= 760;
      motes = wordPoints(narrow ? 1300 : 3400, narrow).map(([hx, hy]) => ({
        hx, hy,
        angle: Math.random() * Math.PI * 2,
        radius: 0.08 + Math.pow(Math.random(), 0.6),
        depth: Math.random(),
        delay: Math.random() * 0.16,
        // "TOM." lights up orange so the words read while still particles
        color: (narrow ? hy > 0 && hx > -0.05 : hx > 0.2) ? "#ff8054" : Math.random() < 0.7 ? "#f4f0e8" : "#a7dce9",
        ox: 0, oy: 0, vx: 0, vy: 0,
      }));
    }
    function draw(time: number) {
      frame = 0;
      if (!visible || document.hidden) return;
      const delta = Math.min(0.05, (time - last) / 1000);
      last = time;
      const box = section!.getBoundingClientRect();
      const target = clamp((innerHeight * 0.5 - box.top) / Math.max(1, box.height - innerHeight * 0.5));
      shown = shown < 0 ? target : shown + (target - shown) * (1 - Math.exp(-delta * 7));
      const p = shown;
      // fades up as the section arrives, so stars never begin at a line
      const arrive = smooth((innerHeight - box.top) / (innerHeight * 0.9));

      context!.clearRect(0, 0, width, height);
      context!.globalCompositeOperation = "lighter";
      const cx = width / 2,
        cy = height * 0.5,
        far = Math.hypot(width, height) * 0.6,
        mark = Math.min(width * (width > 760 ? 0.86 : 0.94), 1500),
        seconds = time / 1000;
      // the whole word swings in space as it forms, then faces front
      const yaw = (1 - smooth((p - 0.2) / 0.4)) * 1.5 + Math.sin(seconds * 0.7) * 0.14 * (1 - smooth((p - 0.45) / 0.2));
      const cos = Math.cos(yaw),
        sin = Math.sin(yaw);

      for (const mote of motes) {
        const form = smooth((p - 0.1 - mote.delay) / 0.48);
        // flying toward the viewer, faster as the section opens
        mote.depth = (mote.depth + delta * (0.1 + smooth(p / 0.35) * 0.32) * (1 - form)) % 1;
        const spin = mote.angle + (1 - mote.depth) * 0.4 + smooth((p - 0.08) / 0.45) * 3 * (1 - mote.radius * 0.5);
        const out = mote.radius * mote.depth * mote.depth * far * 1.5;
        const wx = cx + Math.cos(spin) * out,
          wy = cy + Math.sin(spin) * out;

        const x3 = mote.hx * mark,
          z3 = x3 * sin + (mote.depth - 0.5) * 220 * (1 - form),
          lens = 900 / (900 + z3);
        const hx = cx + x3 * cos * lens,
          hy = cy + mote.hy * mark * lens + Math.sin(seconds * 2 + mote.hx * 14) * 0.6;

        let x = wx + (hx - wx) * form,
          y = wy + (hy - wy) * form;
        const dx = x + mote.ox - pointer.x,
          dy = y + mote.oy - pointer.y,
          near = Math.hypot(dx, dy) || 1;
        if (near < 120) {
          mote.vx += (dx / near) * (120 - near) * 0.03;
          mote.vy += (dy / near) * (120 - near) * 0.03;
        }
        mote.vx = (mote.vx - mote.ox * 0.03) * 0.87;
        mote.vy = (mote.vy - mote.oy * 0.03) * 0.87;
        x += mote.ox += mote.vx;
        y += mote.oy += mote.vy;

        const twinkle = 0.82 + 0.18 * Math.sin(seconds * 2.4 + mote.angle * 9);
        // a slow band of light crossing the finished name
        const shine = form * Math.max(0, 1 - Math.abs(mote.hx - (((seconds * 0.22) % 1.8) - 0.9)) * 9);
        // a few bright stars among many small ones, so it never reads as solid paint
        const size = mote.delay > 0.15 ? 1.4 : 0.75 + mote.delay * 2;
        const dot = (2 + form * 0.8 * lens + (1 - form) * mote.depth * 2.2) * (form * size + 1 - form) * (1 + shine * 0.5);
        context!.globalAlpha = arrive * twinkle * Math.min(1, 0.2 + 0.8 * Math.max(form, mote.depth) + shine);
        context!.drawImage(sprites.get(mote.color)!, x - dot, y - dot, dot * 2, dot * 2);
      }

      context!.globalAlpha = 1;
      context!.globalCompositeOperation = "source-over";
      frame = requestAnimationFrame(draw);
    }
    const start = () => {
      if (visible && !frame) frame = requestAnimationFrame(draw);
    };
    const move = (event: PointerEvent) => {
      const box = surface.getBoundingClientRect();
      pointer.x = event.clientX - box.left;
      pointer.y = event.clientY - box.top;
    };
    const leave = () => { pointer.x = pointer.y = -999; };
    const click = (event: MouseEvent) => {
      const box = surface.getBoundingClientRect();
      const x = event.clientX - box.left,
        y = event.clientY - box.top;
      const mark = Math.min(width * (width > 760 ? 0.86 : 0.94), 1500);
      for (const mote of motes) {
        const dx = width / 2 + mote.hx * mark - x,
          dy = height / 2 + mote.hy * mark - y,
          away = Math.hypot(dx, dy) || 1;
        const push = Math.max(0, 1 - away / 320) * 26;
        mote.vx += (dx / away) * push;
        mote.vy += (dy / away) * push;
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) shown = -1;
      start();
    });
    size();
    observer.observe(section);
    section.addEventListener("pointermove", move);
    section.addEventListener("pointerleave", leave);
    section.addEventListener("click", click);
    addEventListener("resize", size);
    document.addEventListener("visibilitychange", start);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      section.removeEventListener("pointermove", move);
      section.removeEventListener("pointerleave", leave);
      section.removeEventListener("click", click);
      removeEventListener("resize", size);
      document.removeEventListener("visibilitychange", start);
      context.clearRect(0, 0, width, height);
    };
  }, [disabled]);

  return <canvas ref={canvas} className="finale-sky" />;
}
