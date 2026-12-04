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
type Spark = { x: number; y: number; vx: number; vy: number; life: number; color: string };
const COLORS = ["#f4f0e8", "#a7dce9", "#ff8054", "#ffd2a8"];
const pick = () => COLORS[Math.floor(Math.random() * COLORS.length)];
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
  for (let y = 0; y < canvas.height; y += 3)
    for (let x = 0; x < canvas.width; x += 3)
      if (data[(y * canvas.width + x) * 4 + 3] > 128) inside.push([x, y]);
  return Array.from({ length: inside.length ? count : 0 }, () => {
    const [x, y] = inside[Math.floor(Math.random() * inside.length)];
    return [x / 1200 - 0.5, (y - canvas.height / 2) / 1200] as const;
  });
}

/** The closing show, played by scrolling: warp speed, a vortex that spells the
 * name in particles, a shockwave, then fireworks. Move to scatter, click to fire. */
export default function FinaleSky() {
  const { disabled } = useMotion();
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const surface = canvas.current,
      section = surface?.closest<HTMLElement>(".horizon"),
      context = surface?.getContext("2d");
    if (!surface || !section || !context || disabled) return;
    let motes: Mote[] = [],
      sparks: Spark[] = [],
      frame = 0,
      last = 0,
      next = 0,
      shown = -1,
      visible = false,
      width = 0,
      height = 0;
    const pointer = { x: -999, y: -999 };

    function size() {
      const ratio = Math.min(devicePixelRatio || 1, 1.5);
      width = surface!.clientWidth;
      height = surface!.clientHeight;
      surface!.width = width * ratio;
      surface!.height = height * ratio;
      context!.setTransform(ratio, 0, 0, ratio, 0, 0);
      const narrow = innerWidth <= 760;
      motes = wordPoints(narrow ? 2400 : 7000, narrow).map(([hx, hy]) => ({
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
    function burst(x: number, y: number, power = 1) {
      const color = pick(),
        count = Math.round((innerWidth <= 760 ? 40 : 90) * power);
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2,
          force = (80 + Math.random() * 230) * power;
        sparks.push({ x, y, vx: Math.cos(angle) * force, vy: Math.sin(angle) * force, life: 1, color: i % 4 ? color : "#f4f0e8" });
      }
      if (sparks.length > 900) sparks = sparks.slice(-900);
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
      const boom = smooth((p - 0.6) / 0.18);
      section!.style.setProperty("--boom", boom.toFixed(3));
      section!.style.setProperty("--warp", smooth(p / 0.3).toFixed(3));

      context!.clearRect(0, 0, width, height);
      context!.globalCompositeOperation = "lighter";
      const cx = width / 2,
        cy = height * 0.48,
        far = Math.hypot(width, height) * 0.6,
        mark = Math.min(width * 0.94, 1500),
        seconds = time / 1000;
      // the whole word swings in space as it forms, then faces front
      const yaw = (1 - smooth((p - 0.22) / 0.24)) * 1.5 + Math.sin(seconds * 0.7) * 0.14 * (1 - smooth((p - 0.38) / 0.12));
      const cos = Math.cos(yaw),
        sin = Math.sin(yaw);

      for (const mote of motes) {
        const form = smooth((p - 0.17 - mote.delay * 0.6) / 0.22);
        // flying toward the viewer, faster as the section opens
        mote.depth = (mote.depth + delta * (0.12 + smooth(p / 0.25) * 0.55) * (1 - form)) % 1;
        const spin = mote.angle + (1 - mote.depth) * 0.4 + smooth((p - 0.12) / 0.3) * 4 * (1 - mote.radius * 0.5);
        const out = mote.radius * mote.depth * mote.depth * far * 1.5;
        const wx = cx + Math.cos(spin) * out,
          wy = cy + Math.sin(spin) * out;

        const x3 = mote.hx * mark,
          z3 = x3 * sin + (mote.depth - 0.5) * 220 * (1 - form),
          lens = 900 / (900 + z3);
        const hx = cx + x3 * cos * lens,
          hy = cy + mote.hy * mark * lens + Math.sin(seconds * 2 + mote.hx * 14) * 1.5;

        let x = wx + (hx - wx) * form,
          y = wy + (hy - wy) * form;
        // after the shockwave the particles fly out past the solid letters
        const blow = smooth((p - 0.62 - mote.delay * 0.5) / 0.2);
        x += (Math.cos(mote.angle) * far * mote.radius) * blow;
        y += (Math.sin(mote.angle) * far * mote.radius) * blow;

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

        const streak = (1 - form) * mote.depth * 16;
        const dot = 0.8 + form * 1.6 * lens + (1 - form) * mote.depth * 1.6;
        context!.globalAlpha = (0.25 + 0.75 * Math.max(form, mote.depth)) * (1 - blow * 0.8);
        context!.fillStyle = mote.color;
        if (streak > 3) {
          context!.strokeStyle = mote.color;
          context!.lineWidth = dot * 0.8;
          context!.beginPath();
          context!.moveTo(x, y);
          context!.lineTo(x - Math.cos(spin) * streak, y - Math.sin(spin) * streak);
          context!.stroke();
        } else context!.fillRect(x - dot / 2, y - dot / 2, dot, dot);
      }

      // shockwave rings as the name lands
      for (let ring = 0; ring < 3; ring++) {
        const age = (p - 0.6 - ring * 0.04) / 0.22;
        if (age <= 0 || age >= 1) continue;
        context!.globalAlpha = (1 - age) * 0.8;
        context!.strokeStyle = COLORS[ring + 1];
        context!.lineWidth = 10 * (1 - age) + 1;
        context!.beginPath();
        context!.ellipse(cx, cy, age * far, age * far * 0.55, 0, 0, Math.PI * 2);
        context!.stroke();
      }
      if (boom > 0.6 && time > next) {
        next = time + 350 + Math.random() * 550;
        burst(width * (0.06 + Math.random() * 0.88), height * (0.08 + Math.random() * 0.34), 0.8 + Math.random() * 0.5);
      }
      context!.lineWidth = 2.2;
      for (const spark of sparks) {
        spark.life -= delta * 0.7;
        spark.vx *= 0.965;
        spark.vy = spark.vy * 0.965 + 100 * delta;
        spark.x += spark.vx * delta;
        spark.y += spark.vy * delta;
        context!.globalAlpha = Math.max(0, spark.life);
        context!.strokeStyle = spark.color;
        context!.beginPath();
        context!.moveTo(spark.x - spark.vx * 0.06, spark.y - spark.vy * 0.06);
        context!.lineTo(spark.x, spark.y);
        context!.stroke();
      }
      sparks = sparks.filter((spark) => spark.life > 0);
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
      burst(event.clientX - box.left, event.clientY - box.top, 1.5);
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
      section.style.removeProperty("--boom");
      section.style.removeProperty("--warp");
      context.clearRect(0, 0, width, height);
    };
  }, [disabled]);

  return <canvas ref={canvas} className="finale-sky" />;
}
