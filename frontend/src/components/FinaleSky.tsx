import { useEffect, useRef } from "react";
import { useMotion } from "../motion/MotionProvider";

type Star = { angle: number; reach: number; speed: number; color: string };
type Spark = { x: number; y: number; vx: number; vy: number; life: number; color: string };
const COLORS = ["#f4f0e8", "#a7dce9", "#ff8054"];
const pick = () => COLORS[Math.floor(Math.random() * COLORS.length)];

/** Behind the closing wordmark: stars streaming past, fireworks that go up on
 * their own, and one wherever you click. */
export default function FinaleSky() {
  const { disabled } = useMotion();
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const surface = canvas.current,
      area = surface?.parentElement,
      context = surface?.getContext("2d");
    if (!surface || !area || !context || disabled) return;
    const narrow = innerWidth <= 760;
    const stars: Star[] = Array.from({ length: narrow ? 70 : 190 }, () => ({
      angle: Math.random() * Math.PI * 2,
      reach: Math.random(),
      speed: 0.08 + Math.random() * 0.28,
      color: pick(),
    }));
    let sparks: Spark[] = [],
      frame = 0,
      last = 0,
      next = 0,
      visible = false,
      width = 0,
      height = 0;

    function size() {
      const ratio = Math.min(devicePixelRatio || 1, 1.5);
      width = surface!.clientWidth;
      height = surface!.clientHeight;
      surface!.width = width * ratio;
      surface!.height = height * ratio;
      context!.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    function burst(x: number, y: number) {
      const color = pick(),
        count = narrow ? 34 : 70;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2,
          force = 70 + Math.random() * 190;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * force,
          vy: Math.sin(angle) * force,
          life: 1,
          color: i % 5 ? color : "#f4f0e8",
        });
      }
    }
    function line(x1: number, y1: number, x2: number, y2: number, color: string, alpha: number, thick: number) {
      context!.globalAlpha = alpha;
      context!.strokeStyle = color;
      context!.lineWidth = thick;
      context!.beginPath();
      context!.moveTo(x1, y1);
      context!.lineTo(x2, y2);
      context!.stroke();
    }
    function draw(time: number) {
      frame = 0;
      if (!visible || document.hidden) return;
      const delta = Math.min(0.05, (time - last) / 1000);
      last = time;
      context!.clearRect(0, 0, width, height);
      const cx = width / 2,
        cy = height * 0.52,
        far = Math.hypot(width, height) * 0.62;
      for (const star of stars) {
        star.reach += star.speed * delta * (0.4 + star.reach * 2.2);
        if (star.reach > 1) star.reach = 0.03;
        const x = Math.cos(star.angle),
          y = Math.sin(star.angle),
          out = star.reach * far,
          tail = out * (1 - 0.14 * star.reach);
        line(cx + x * tail, cy + y * tail, cx + x * out, cy + y * out, star.color, star.reach * 0.8, 0.6 + star.reach * 1.6);
      }
      if (time > next) {
        next = time + 900 + Math.random() * 900;
        burst(width * (0.1 + Math.random() * 0.8), height * (0.12 + Math.random() * 0.34));
      }
      for (const spark of sparks) {
        spark.life -= delta * 0.75;
        spark.vx *= 0.965;
        spark.vy = spark.vy * 0.965 + 90 * delta;
        spark.x += spark.vx * delta;
        spark.y += spark.vy * delta;
        line(spark.x - spark.vx * 0.05, spark.y - spark.vy * 0.05, spark.x, spark.y, spark.color, Math.max(0, spark.life), 2);
      }
      sparks = sparks.filter((spark) => spark.life > 0);
      context!.globalAlpha = 1;
      frame = requestAnimationFrame(draw);
    }
    const start = () => {
      if (visible && !frame) frame = requestAnimationFrame(draw);
    };
    const click = (event: MouseEvent) => {
      const box = surface.getBoundingClientRect();
      burst(event.clientX - box.left, event.clientY - box.top);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    });
    size();
    observer.observe(surface);
    area.addEventListener("click", click);
    addEventListener("resize", size);
    document.addEventListener("visibilitychange", start);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      area.removeEventListener("click", click);
      removeEventListener("resize", size);
      document.removeEventListener("visibilitychange", start);
      context.clearRect(0, 0, width, height);
    };
  }, [disabled]);

  return <canvas ref={canvas} className="finale-sky" />;
}
