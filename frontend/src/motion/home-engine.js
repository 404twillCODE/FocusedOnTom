import { measureWork } from "../lib/workMeasure";
import { createSceneUpdater } from "./scene-layout";
export function startHomeEngine() {
  const stop = [];
  function listen(target, type, listener, options) {
    target.addEventListener(type, listener, options);
    stop.push(() => target.removeEventListener(type, listener, options));
  }
  const canvas = document.querySelector("#ambient-field");
  const ctx = canvas.getContext("2d");
  let width = innerWidth,
    height = innerHeight,
    dpr = Math.min(devicePixelRatio || 1, innerWidth <= 760 ? 1 : 1.25);
  let dirty = true,
    previous = 0,
    frame = 0,
    pointerX = innerWidth / 2,
    pointerY = innerHeight / 2;
  let particles = [],
    meteor = null,
    nextMeteor = 0;
  const reducedMedia = matchMedia("(prefers-reduced-motion: reduce)");
  const still = () =>
    document.documentElement.classList.contains("motion-off") ||
    reducedMedia.matches;
  const mobile = () => innerWidth <= 760;
  function sizeCanvas() {
    width = innerWidth;
    height = innerHeight;
    dpr = Math.min(devicePixelRatio || 1, innerWidth <= 760 ? 1 : 1.25);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    particles = Array.from({ length: mobile() ? 95 : 210 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.05 + 0.25,
      v: 0.035 + Math.random() * 0.065,
      phase: i * 1.7,
      warm: i % 7 === 0,
      spark: i % 29 === 0,
    }));
    meteor = null;
    dirty = true;
  }
  sizeCanvas();
  const scene = createSceneUpdater();
  // Native cursor images can stay stale until the next physical mouse move.
  // Render the chapter cursor from the same CSS state as the rest of the page.
  const cursor = document.createElement("span");
  cursor.className = "theme-pointer";
  cursor.setAttribute("aria-hidden", "true");
  cursor.hidden = true;
  document.body.append(cursor);
  let mouseInPage = false,
    cursorMoved = false;

  // Probing the element under the pointer forces a style flush, so it is
  // throttled. Position itself is written directly from the pointer event.
  let lastProbe = 0,
    probeTimer = 0;
  function probeCursor() {
    probeTimer = 0;
    lastProbe = performance.now();
    if (!mouseInPage) return;
    const target = document.elementFromPoint(pointerX, pointerY);
    // Keep native text, wait and zoom cursors where the page sets them.
    cursor.hidden = !target || getComputedStyle(target).cursor !== "none";
  }
  function updateCursor() {
    if (!mouseInPage) return;
    const wait = 90 - (performance.now() - lastProbe);
    if (wait <= 0) probeCursor();
    else if (!probeTimer) probeTimer = setTimeout(probeCursor, wait);
  }
  function hideCursor() {
    mouseInPage = false;
    cursor.hidden = true;
    document.body.classList.remove("theme-pointer-active");
  }
  scene.configure(still());
  function updateScenes() {
    dirty = false;
    scene.update(still());
  }
  function drawAmbient(time, delta, animate = true) {
    ctx.clearRect(0, 0, width, height);
    const mx = animate ? (pointerX / width - 0.5) * 5 : 0,
      my = animate ? (pointerY / height - 0.5) * 5 : 0;
    for (const point of particles) {
      point.y -= (point.v * delta) / 16.67;
      if (point.y < -5) {
        point.y = height + 5;
        point.x = Math.random() * width;
      }
      const alpha = 0.16 + (Math.sin(time * 0.0007 + point.phase) + 1) * 0.2;
      ctx.fillStyle = `rgba(${point.warm ? "255,164,118" : "175,218,242"},${alpha})`;
      ctx.beginPath();
      ctx.arc(point.x + mx, point.y + my, point.r, 0, Math.PI * 2);
      ctx.fill();
      if (point.spark) {
        const shimmer = Math.max(0, Math.sin(time * 0.0008 + point.phase));
        ctx.strokeStyle = `rgba(190,225,248,${shimmer * 0.24})`;
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(point.x + mx - 3, point.y + my);
        ctx.lineTo(point.x + mx + 3, point.y + my);
        ctx.moveTo(point.x + mx, point.y + my - 3);
        ctx.lineTo(point.x + mx, point.y + my + 3);
        ctx.stroke();
      }
    }
    if (!animate) return;
    if (!nextMeteor) nextMeteor = time + 2300;
    if (!meteor && time >= nextMeteor) {
      const direction = Math.random() < 0.78 ? -1 : 1;
      meteor = {
        start: time,
        x:
          width *
          (direction < 0
            ? 0.35 + Math.random() * 0.6
            : 0.05 + Math.random() * 0.5),
        y: height * (0.04 + Math.random() * 0.45),
        direction,
        duration: 1450 + Math.random() * 650,
      };
      nextMeteor = time + 4000 + Math.random() * 3500;
    }
    if (meteor) {
      const progress = (time - meteor.start) / meteor.duration;
      if (progress >= 1) {
        meteor = null;
        return;
      }
      const distance = progress * Math.min(width * 0.5, 520),
        x = meteor.x + meteor.direction * distance,
        y = meteor.y + distance * 0.55;
      const tail = Math.min(mobile() ? 95 : 165, distance),
        fade = Math.sin(progress * Math.PI);
      const tx = x - meteor.direction * tail,
        ty = y - tail * 0.55;
      const length = Math.hypot(x - tx, y - ty) || 1,
        nx = -(y - ty) / length,
        ny = (x - tx) / length;
      const gradient = ctx.createLinearGradient(x, y, tx, ty);
      gradient.addColorStop(0, `rgba(235,248,255,${fade * 0.9})`);
      gradient.addColorStop(0.14, `rgba(162,219,255,${fade * 0.65})`);
      gradient.addColorStop(0.55, `rgba(113,180,229,${fade * 0.2})`);
      gradient.addColorStop(1, "rgba(113,180,229,0)");
      // A widening shoulder and tapered tip give the trail a comet silhouette.
      ctx.fillStyle = gradient;
      ctx.shadowColor = `rgba(141,205,255,${fade * 0.45})`;
      ctx.shadowBlur = 7;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(
        x - (x - tx) * 0.23 + nx * 2.3,
        y - (y - ty) * 0.23 + ny * 2.3,
        x + nx * 0.8,
        y + ny * 0.8,
      );
      ctx.lineTo(x - nx * 0.8, y - ny * 0.8);
      ctx.quadraticCurveTo(
        x - (x - tx) * 0.23 - nx * 2.3,
        y - (y - ty) * 0.23 - ny * 2.3,
        tx,
        ty,
      );
      ctx.fill();
      ctx.shadowBlur = 0;
      const halo = ctx.createRadialGradient(x, y, 0, x, y, 8);
      halo.addColorStop(0, `rgba(247,252,255,${fade * 0.65})`);
      halo.addColorStop(0.25, `rgba(167,220,255,${fade * 0.3})`);
      halo.addColorStop(1, "rgba(133,202,255,0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255,240,223,${fade})`;
      ctx.beginPath();
      ctx.arc(x, y, 1.25, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 1; i <= 3; i++) {
        const behind = 9 + i * 13,
          sparkle = fade * (0.12 + 0.12 * Math.sin(time * 0.013 + i * 2));
        if (behind > distance) continue;
        ctx.fillStyle = `rgba(199,228,255,${sparkle})`;
        ctx.beginPath();
        ctx.arc(
          x - meteor.direction * behind + nx * Math.sin(i * 2) * 3,
          y - behind * 0.55 + ny * Math.sin(i * 2) * 3,
          0.65,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }
  }
  function tick(time) {
    frame = 0;
    if (document.hidden) return;
    if (dirty) updateCursor();
    cursorMoved = false;
    if (dirty) measureWork("fot:scene", updateScenes);
    const reduced = still(),
      delta = Math.min(50, time - previous || 16.67);
    if (!reduced && time - previous > 32) {
      drawAmbient(time, delta);
      previous = time;
    }
    if (!reduced && !scene.overlayOpen()) frame = requestAnimationFrame(tick);
    else drawAmbient(0, 0, false);
  }
  function requestFrame() {
    dirty = true;
    if (!frame) frame = requestAnimationFrame(tick);
  }
  listen(window, "scroll", requestFrame, { passive: true });
  listen(window, "resize", () => {
    sizeCanvas();
    scene.configure(still());
    requestFrame();
  });
  listen(window, "portfolio:motion", () => {
    scene.configure(still());
    requestFrame();
  });
  listen(window, "portfolio:collections", () => {
    scene.refreshCards();
    requestFrame();
  });
  listen(document, "visibilitychange", () => {
    if (!document.hidden) requestFrame();
    else {
      hideCursor();
      cancelAnimationFrame(frame);
      frame = 0;
    }
  });
  listen(
    document,
    "pointermove",
    (event) => {
      if (event.pointerType === "mouse") {
        pointerX = event.clientX;
        pointerY = event.clientY;
        if (!mouseInPage) {
          mouseInPage = true;
          document.body.classList.add("theme-pointer-active");
        }
        cursorMoved = true;
        cursor.style.transform = `translate3d(${pointerX}px, ${pointerY}px, 0)`;
        updateCursor();
      }
    },
    { passive: true },
  );
  listen(document, "pointerout", (event) => {
    if (event.pointerType === "mouse" && !event.relatedTarget) hideCursor();
  });
  listen(document, "pointerdown", (event) => {
    if (event.pointerType !== "mouse") hideCursor();
  });
  listen(window, "blur", hideCursor);
  const dialogObserver = new MutationObserver(() => {
    document.documentElement.classList.toggle(
      "overlay-open",
      scene.overlayOpen(),
    );
    previous = 0;
    requestFrame();
  });
  document.querySelectorAll("dialog").forEach((dialog) =>
    dialogObserver.observe(dialog, {
      attributes: true,
      attributeFilter: ["open"],
    }),
  );
  requestFrame();

  return () => {
    stop.forEach((dispose) => dispose());
    cancelAnimationFrame(frame);
    dialogObserver.disconnect();
    hideCursor();
    clearTimeout(probeTimer);
    cursor.remove();
    document.documentElement.classList.remove(
      "overlay-open",
      "hero-out-of-view",
    );
  };
}
