import { useEffect, useRef } from "react";
import { useMotion } from "../motion/MotionProvider";

type Particle = {
  x: number;
  y: number;
  color: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  delay: number;
  /** Push from the pointer, springing back to zero. */
  ox: number;
  oy: number;
  vx: number;
  vy: number;
};
const LOGO = 360;
const ease = (value: number) => {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
};

/** Particles gather into the f/t mark as you scroll, then drift off as stars. */
export default function LogoBurst() {
  const { disabled } = useMotion();
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = section.current,
      surface = canvas.current;
    if (!element || !surface || disabled) return;
    const context = surface.getContext("2d");
    if (!context) return;
    let particles: Particle[] = [],
      frame = 0,
      visible = false,
      width = 0,
      height = 0;
    const image = new Image();
    const pointer = { x: -999, y: -999 };
    function locate(event: PointerEvent) {
      const box = surface!.getBoundingClientRect();
      pointer.x = event.clientX - box.left;
      pointer.y = event.clientY - box.top;
    }
    const leave = () => {
      pointer.x = pointer.y = -999;
    };
    function burst(event: PointerEvent) {
      locate(event);
      for (const point of particles) {
        const angle = Math.random() * Math.PI * 2,
          force = 6 + Math.random() * 22;
        point.vx += Math.cos(angle) * force;
        point.vy += Math.sin(angle) * force;
      }
    }
    surface.addEventListener("pointermove", locate);
    surface.addEventListener("pointerdown", burst);
    surface.addEventListener("pointerleave", leave);

    function size() {
      const ratio = Math.min(devicePixelRatio || 1, 2);
      width = surface!.clientWidth;
      height = surface!.clientHeight;
      surface!.width = width * ratio;
      surface!.height = height * ratio;
      context!.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    function sample() {
      const offscreen = document.createElement("canvas");
      offscreen.width = offscreen.height = LOGO;
      const draw = offscreen.getContext("2d", { willReadFrequently: true })!;
      const scale = LOGO / Math.max(image.width || 1, image.height || 1);
      const w = (image.width || 1) * scale,
        h = (image.height || 1) * scale;
      draw.drawImage(image, (LOGO - w) / 2, (LOGO - h) / 2, w, h);
      const data = draw.getImageData(0, 0, LOGO, LOGO).data;
      const step = innerWidth <= 760 ? 8 : 5;
      particles = [];
      for (let y = 0; y < LOGO; y += step)
        for (let x = 0; x < LOGO; x += step) {
          const at = (y * LOGO + x) * 4;
          if (data[at + 3] < 140) continue;
          particles.push({
            x: x / LOGO - 0.5,
            y: y / LOGO - 0.5,
            color: `rgb(${data[at]},${data[at + 1]},${data[at + 2]})`,
            fromX: Math.random() - 0.5,
            fromY: Math.random() - 0.5,
            toX: Math.random() - 0.5,
            toY: Math.random() - 0.5,
            delay: Math.random() * 0.14,
            ox: 0,
            oy: 0,
            vx: 0,
            vy: 0,
          });
        }
    }
    function draw(time: number) {
      frame = 0;
      if (!visible) return;
      const box = element!.getBoundingClientRect();
      // Starts gathering as the section arrives, so there is no empty screen.
      const progress = Math.min(
        1,
        Math.max(
          0,
          (innerHeight * 0.65 - box.top) /
            Math.max(1, box.height - innerHeight * 0.35),
        ),
      );
      const mark = Math.min(width * 0.7, height * 0.55);
      context!.clearRect(0, 0, width, height);
      for (const point of particles) {
        const gather = ease((progress - point.delay) / 0.34);
        const scatter = ease((progress - 0.68 - point.delay) / 0.18);
        const homeX = width / 2 + point.x * mark,
          homeY = height / 2 + point.y * mark;
        let x = width / 2 + point.fromX * width * 1.1;
        let y = height / 2 + point.fromY * height * 1.1;
        x += (homeX - x) * gather;
        y += (homeY - y) * gather;
        x += (width / 2 + point.toX * width * 1.2 - x) * scatter;
        y += (height / 2 + point.toY * height * 1.2 - y) * scatter;
        const dx = x + point.ox - pointer.x,
          dy = y + point.oy - pointer.y,
          distance = Math.hypot(dx, dy) || 1;
        if (distance < 110) {
          const push = ((110 - distance) / 110) * 2.6;
          point.vx += (dx / distance) * push;
          point.vy += (dy / distance) * push;
        }
        point.vx = (point.vx - point.ox * 0.035) * 0.86;
        point.vy = (point.vy - point.oy * 0.035) * 0.86;
        x += point.ox += point.vx;
        y += point.oy += point.vy;
        const shimmer = Math.sin(time * 0.002 + point.delay * 90);
        context!.globalAlpha = (0.3 + gather * 0.7) * (1 - scatter * 0.75);
        context!.fillStyle = point.color;
        const radius = (1 - scatter) * gather * 1.1 + 0.9 + shimmer * 0.25;
        context!.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
      context!.globalAlpha = 1;
      element!.style.setProperty(
        "--logo",
        (ease((progress - 0.3) / 0.2) * (1 - ease((progress - 0.7) / 0.2))).toFixed(3),
      );
      frame = requestAnimationFrame(draw);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame && particles.length)
        frame = requestAnimationFrame(draw);
    });
    image.onload = () => {
      size();
      sample();
      observer.observe(element);
    };
    image.src = "/assets/brand/focused-on-tom.svg";
    addEventListener("resize", size);
    return () => {
      image.onload = null;
      observer.disconnect();
      cancelAnimationFrame(frame);
      removeEventListener("resize", size);
      surface.removeEventListener("pointermove", locate);
      surface.removeEventListener("pointerdown", burst);
      surface.removeEventListener("pointerleave", leave);
    };
  }, [disabled]);

  if (disabled) return null;
  return (
    <section ref={section} className="logo-burst" aria-hidden="true">
      <div className="logo-stage">
        <canvas ref={canvas} />
        <p className="logo-hint">MOVE THROUGH IT · CLICK TO BURST</p>
        <p>CODE. CAMERAS. CURIOSITY.</p>
        <span className="logo-next">
          KEEP SCROLLING
          <i />
        </span>
      </div>
    </section>
  );
}
