import { useEffect, useRef, useState } from "react";

const LOGO = 360;
const DURATION = 3000;
const ease = (value: number) => {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
};

/** Loading screen: particles gather into the f/t mark, burst, and the page is
 * there. Click or press a key to skip. */
export default function Intro() {
  const [done, setDone] = useState(false);
  const cover = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const count = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = cover.current,
      surface = canvas.current,
      root = document.documentElement;
    let skip = false;
    try {
      skip = localStorage.getItem("fot-motion") === "off";
    } catch {}
    // Shared photo and section links should land straight on their target.
    // On a very slow load the CSS may already have lifted the cover.
    skip ||=
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      location.hash.length > 1 ||
      (!!element && getComputedStyle(element).visibility === "hidden");
    const context = skip ? null : surface?.getContext("2d");
    if (!element || !surface || !context) {
      root.classList.remove("intro-active");
      setDone(true);
      return;
    }
    root.classList.add("intro-active");

    const ratio = Math.min(devicePixelRatio || 1, 2);
    const width = surface.clientWidth,
      height = surface.clientHeight;
    surface.width = width * ratio;
    surface.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    let particles: {
      x: number;
      y: number;
      color: string;
      fromX: number;
      fromY: number;
      angle: number;
      delay: number;
    }[] = [];
    let frame = 0,
      start = 0,
      leaving = false,
      timer = 0;

    function leave() {
      if (leaving) return;
      leaving = true;
      root.classList.remove("intro-active");
      element!.classList.add("intro-leaving");
      timer = window.setTimeout(() => setDone(true), 700);
    }
    function draw(time: number) {
      start ||= time;
      const progress = Math.min(1, (time - start) / DURATION);
      const mark = Math.min(width * 0.7, height * 0.42);
      context!.clearRect(0, 0, width, height);
      for (const point of particles) {
        const gather = ease((progress - point.delay) / 0.4);
        const burst = ease((progress - 0.8) / 0.2);
        const homeX = width / 2 + point.x * mark,
          homeY = height / 2 + point.y * mark;
        const startX = width / 2 + point.fromX * width * 1.2,
          startY = height / 2 + point.fromY * height * 1.2;
        const reach = burst * burst * Math.max(width, height) * (0.25 + point.delay * 3);
        const x = startX + (homeX - startX) * gather + Math.cos(point.angle) * reach,
          y = startY + (homeY - startY) * gather + Math.sin(point.angle) * reach;
        const radius = 0.9 + gather * 1.1;
        context!.globalAlpha = (0.3 + gather * 0.7) * (1 - burst * 0.8);
        context!.fillStyle = point.color;
        context!.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
      if (count.current)
        count.current.textContent = String(
          Math.round(Math.min(1, progress / 0.8) * 100),
        ).padStart(3, "0");
      if (progress >= 0.86) leave();
      if (progress < 1) frame = requestAnimationFrame(draw);
    }

    const image = new Image();
    image.onload = () => {
      const offscreen = document.createElement("canvas");
      offscreen.width = offscreen.height = LOGO;
      const paint = offscreen.getContext("2d", { willReadFrequently: true })!;
      paint.drawImage(image, 0, 0, LOGO, LOGO);
      const data = paint.getImageData(0, 0, LOGO, LOGO).data;
      const step = innerWidth <= 760 ? 8 : 5;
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
            angle: Math.atan2(y - LOGO / 2, x - LOGO / 2) + Math.random() - 0.5,
            delay: Math.random() * 0.16,
          });
        }
      frame = requestAnimationFrame(draw);
    };
    image.onerror = leave;
    image.src = "/assets/brand/focused-on-tom.svg";
    // Never hold the page hostage, even if frames or the logo never arrive.
    const failsafe = window.setTimeout(leave, DURATION + 900);
    element.addEventListener("pointerdown", leave);
    addEventListener("keydown", leave);
    addEventListener("wheel", leave, { passive: true });
    return () => {
      image.onload = image.onerror = null;
      particles = [];
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      clearTimeout(failsafe);
      element.removeEventListener("pointerdown", leave);
      removeEventListener("keydown", leave);
      removeEventListener("wheel", leave);
      element.classList.remove("intro-leaving");
      root.classList.remove("intro-active");
    };
  }, []);

  if (done) return null;
  return (
    <div ref={cover} className="intro" aria-hidden="true">
      <canvas ref={canvas} />
      <p>CODE. CAMERAS. CURIOSITY.</p>
      <span ref={count} className="intro-count">
        000
      </span>
    </div>
  );
}
