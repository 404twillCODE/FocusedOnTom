/**
 * Premium motion layer.
 *
 * Everything here is additive: it reads pointer / scroll input, eases it with
 * critically-damped springs on one shared rAF loop, and writes only compositor
 * friendly properties (translate, transform, custom properties). Nothing runs
 * when motion is off, when the tab is hidden, or on touch-only devices where a
 * feature needs a hover pointer.
 */

// Resolved lazily: the prerender step imports this module in Node, with no DOM.
let root!: HTMLElement;
let reducedMedia!: MediaQueryList;
function init() {
  root = document.documentElement;
  reducedMedia = matchMedia("(prefers-reduced-motion: reduce)");
}
const still = () =>
  root.classList.contains("motion-off") || reducedMedia.matches;

const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));
/** Frame-rate independent exponential smoothing. */
const damp = (from: number, to: number, rate: number, dt: number) =>
  from + (to - from) * (1 - Math.exp((-rate * dt) / 1000));
const easeInOutExpo = (t: number) =>
  t <= 0
    ? 0
    : t >= 1
      ? 1
      : t < 0.5
        ? Math.pow(2, 20 * t - 10) / 2
        : (2 - Math.pow(2, -20 * t + 10)) / 2;

/* ------------------------------------------------------------------ */
/* Shared loop: runs only while at least one task still has work to do. */
/* ------------------------------------------------------------------ */
type Task = (dt: number, time: number) => boolean;
const tasks = new Set<Task>();
let frame = 0;
let lastTime = 0;
function loop(time: number) {
  const dt = Math.min(48, time - lastTime || 16.67);
  lastTime = time;
  for (const task of [...tasks]) if (!task(dt, time)) tasks.delete(task);
  frame = tasks.size && !document.hidden ? requestAnimationFrame(loop) : 0;
}
function wake(task: Task) {
  tasks.add(task);
  if (!frame) {
    lastTime = performance.now();
    frame = requestAnimationFrame(loop);
  }
}

/* ------------------------------------------------------------------ */
/* 1. Hero title: split into letters before first paint.                */
/* ------------------------------------------------------------------ */
/** Call from a layout effect so the page never paints an unsplit title. */
export function splitHeroTitle() {
  init();
  const rows = document.querySelectorAll<HTMLElement>(
    ".hero-depth h1 .title-row",
  );
  let order = 0;
  rows.forEach((row) => {
    if (row.dataset.split) return;
    row.dataset.split = "true";
    const label = row.textContent ?? "";
    row.setAttribute("aria-label", label);
    const nodes = [...row.childNodes];
    for (const node of nodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        const fragment = document.createDocumentFragment();
        let previous = "";
        for (const char of node.textContent ?? "") {
          const span = document.createElement("span");
          // Splitting drops font kerning; restore the one pair this title needs.
          if (previous === "T" && char === "O")
            span.style.marginLeft = "-0.04em";
          previous = char;
          span.className = "title-char";
          span.setAttribute("aria-hidden", "true");
          span.style.setProperty("--char", String(order++));
          span.textContent = char;
          fragment.append(span);
        }
        node.replaceWith(fragment);
      } else if (node instanceof HTMLElement) {
        node.classList.add("title-char");
        node.setAttribute("aria-hidden", "true");
        node.style.setProperty("--char", String(order++));
      }
    }
  });
  splitScrubWords();
  root.classList.add("hero-split-ready");
}

/** Wrap paragraph words so CSS scroll timelines can scrub them in. */
function splitScrubWords() {
  document
    .querySelectorAll<HTMLElement>(
      ".about-copy > p, .section-heading > div > p, .contact-intro > p",
    )
    .forEach((paragraph) => {
      if (paragraph.dataset.scrub) return;
      paragraph.dataset.scrub = "true";
      let index = 0;
      for (const node of [...paragraph.childNodes]) {
        if (node.nodeType !== Node.TEXT_NODE) continue;
        const fragment = document.createDocumentFragment();
        for (const part of (node.textContent ?? "").split(/(\s+)/)) {
          if (!part) continue;
          if (/^\s+$/.test(part)) {
            fragment.append(part);
            continue;
          }
          const span = document.createElement("span");
          span.className = "scrub-word";
          span.style.setProperty("--w", String(index++));
          span.textContent = part;
          fragment.append(span);
        }
        node.replaceWith(fragment);
      }
    });
}

/* ------------------------------------------------------------------ */
/* 2. Hero pointer parallax. Only light foreground layers move (never   */
/*    the full-screen photograph) and writes go straight to `translate`  */
/*    so the compositor does the work with no style invalidation.        */
/* ------------------------------------------------------------------ */
function heroParallax(): () => void {
  const stage = document.querySelector<HTMLElement>(".hero-stage");
  if (!stage) return () => {};
  const layers = (
    [
      [".hero-title-group", 11, 6],
      [".hero-depth-print:nth-child(1)", -22, -12],
      [".hero-depth-print:nth-child(2)", -30, -16],
      [".hero-intro", 5, 3],
    ] as const
  ).flatMap(([selector, dx, dy]) => {
    const el = stage.querySelector<HTMLElement>(selector);
    return el ? [{ el, dx, dy }] : [];
  });
  let tx = 0,
    ty = 0,
    x = 0,
    y = 0;
  const step: Task = (dt) => {
    if (still()) tx = ty = 0;
    x = damp(x, tx, 4.5, dt);
    y = damp(y, ty, 4.5, dt);
    const done = Math.abs(tx - x) < 0.0008 && Math.abs(ty - y) < 0.0008;
    for (const { el, dx, dy } of layers)
      el.style.translate =
        done && !tx && !ty
          ? ""
          : `${(x * dx).toFixed(2)}px ${(y * dy).toFixed(2)}px`;
    return !done;
  };
  const move = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" || still()) return;
    if (root.classList.contains("hero-out-of-view")) return;
    tx = (event.clientX / innerWidth) * 2 - 1;
    ty = (event.clientY / innerHeight) * 2 - 1;
    wake(step);
  };
  const leave = () => {
    tx = ty = 0;
    wake(step);
  };
  addEventListener("pointermove", move, { passive: true });
  document.addEventListener("pointerleave", leave);
  return () => {
    removeEventListener("pointermove", move);
    document.removeEventListener("pointerleave", leave);
    for (const { el } of layers) el.style.translate = "";
  };
}

/* ------------------------------------------------------------------ */
/* 4. Scroll-velocity ribbon: speeds up, reverses, and skews its type.  */
/* ------------------------------------------------------------------ */
function velocityRibbon(): () => void {
  const ticker = document.querySelector<HTMLElement>(".ticker");
  const track = ticker?.querySelector<HTMLElement>(".ticker-track");
  if (!ticker || !track) return () => {};
  let lastY = scrollY,
    velocity = 0,
    seeded: Animation | null = null;
  const animation = () => {
    const found = track
      .getAnimations()
      .find((a) => (a as CSSAnimation).animationName === "personal-ribbon");
    if (found && found !== seeded) {
      // Start deep into an infinite loop so reverse playback never hits t=0.
      const timing = found.effect?.getComputedTiming();
      const duration = Number(timing?.duration) || 60000;
      found.currentTime = duration * 400 + (Number(found.currentTime) || 0);
      seeded = found;
    }
    return found;
  };
  const step: Task = (dt) => {
    const y = scrollY;
    const instant = (y - lastY) / Math.max(dt, 1); // px per ms
    lastY = y;
    velocity = damp(velocity, instant, 7, dt);
    const calm = still();
    const rate = calm ? 1 : 1 + clamp(velocity * 5.5, -9, 9);
    const anim = animation();
    if (anim) anim.updatePlaybackRate(rate);
    ticker.style.setProperty(
      "--ribbon-skew",
      (calm ? 0 : clamp(velocity * 7, -9, 9)).toFixed(3),
    );
    const settled = Math.abs(velocity) < 0.004 && Math.abs(instant) < 0.004;
    if (settled) {
      anim?.updatePlaybackRate(1);
      ticker.style.setProperty("--ribbon-skew", "0");
    }
    return !settled;
  };
  const onScroll = () => wake(step);
  addEventListener("scroll", onScroll, { passive: true });
  return () => {
    removeEventListener("scroll", onScroll);
    animation()?.updatePlaybackRate(1);
    ticker.style.removeProperty("--ribbon-skew");
  };
}

/* ------------------------------------------------------------------ */
/* 5. Cinematic anchor travel (expo ease-in-out, cancels on input).     */
/* ------------------------------------------------------------------ */
function anchorTravel(): () => void {
  let cancel = () => {};
  const offset = () => parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
  const click = (event: MouseEvent) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      still()
    )
      return;
    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>(
      'a[href^="#"]',
    );
    if (!link) return;
    const id = decodeURIComponent(link.hash.slice(1));
    // Photo deep links (#photo/…) and empty hashes belong to other handlers.
    if (!id || id.includes("/")) return;
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    cancel();
    const from = scrollY;
    const to = clamp(
      id === "home" ? 0 : from + target.getBoundingClientRect().top - offset(),
      0,
      Math.max(0, root.scrollHeight - innerHeight),
    );
    const distance = Math.abs(to - from);
    const duration = clamp(500 + distance * 0.42, 700, 1700);
    const start = performance.now();
    let raf = 0;
    const stop = () => {
      cancelAnimationFrame(raf);
      removeEventListener("wheel", stop);
      removeEventListener("touchstart", stop);
      removeEventListener("keydown", stop);
      cancel = () => {};
    };
    const tick = (now: number) => {
      const t = clamp((now - start) / duration);
      scrollTo({
        top: from + (to - from) * easeInOutExpo(t),
        behavior: "instant",
      });
      if (t < 1) raf = requestAnimationFrame(tick);
      else {
        stop();
        history.replaceState(null, "", "#" + id);
      }
    };
    cancel = stop;
    addEventListener("wheel", stop, { passive: true });
    addEventListener("touchstart", stop, { passive: true });
    addEventListener("keydown", stop);
    raf = requestAnimationFrame(tick);
  };
  document.addEventListener("click", click);
  return () => {
    document.removeEventListener("click", click);
    cancel();
  };
}

/* ------------------------------------------------------------------ */
/* 6. Decode-in labels for the monospace section tags.                  */
/* ------------------------------------------------------------------ */
const GLYPHS = "01<>/_#+*=";
function decodeLabels(): () => void {
  const targets = document.querySelectorAll<HTMLElement>(
    ".section-index > span:first-child, .hero-kicker",
  );
  const running = new Set<number>();
  const run = (el: HTMLElement) => {
    const node = el.childNodes.length === 1 ? el.firstChild : null;
    if (!node || node.nodeType !== Node.TEXT_NODE || still()) return;
    const final = node.nodeValue ?? "";
    if (!final.trim()) return;
    const duration = 520 + final.length * 22;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const progress = clamp((now - start) / duration);
      const settled = Math.floor(progress * final.length);
      let out = "";
      for (let i = 0; i < final.length; i++) {
        const char = final[i];
        out +=
          i < settled || char === " " || char === "/"
            ? char
            : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }
      node.nodeValue = progress >= 1 ? final : out;
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
        running.add(raf);
      }
    };
    raf = requestAnimationFrame(tick);
    running.add(raf);
  };
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          observer.unobserve(entry.target);
          const delay = entry.target.classList.contains("hero-kicker")
            ? 700
            : 120;
          setTimeout(() => run(entry.target as HTMLElement), delay);
        }
    },
    { threshold: 0.9 },
  );
  targets.forEach((el) => observer.observe(el));
  return () => {
    observer.disconnect();
    running.forEach(cancelAnimationFrame);
  };
}

export function startPremiumMotion() {
  init();
  // The loop pauses while the tab is hidden; pick up where it left off.
  const resume = () => {
    if (!document.hidden && tasks.size && !frame) {
      lastTime = performance.now();
      frame = requestAnimationFrame(loop);
    }
  };
  document.addEventListener("visibilitychange", resume);
  const stops = [
    () => document.removeEventListener("visibilitychange", resume),
    heroParallax(),
    velocityRibbon(),
    anchorTravel(),
    decodeLabels(),
  ];
  return () => {
    stops.forEach((stop) => stop());
    tasks.clear();
    cancelAnimationFrame(frame);
    frame = 0;
  };
}
