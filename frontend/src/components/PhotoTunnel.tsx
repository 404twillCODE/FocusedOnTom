import { useEffect, useMemo, useRef } from "react";
import { safeUrl, type Collection, type Photo } from "../lib/catalog";
import { useMotion } from "../motion/MotionProvider";
import { usePortfolio } from "./Portfolio";

const COUNT = 15;
const SPACING = 620;

/** Best-rated first, taking turns between albums so one shoot cannot fill it. */
function pickShots(catalog: Collection[]) {
  const queues = catalog.map((collection) => ({
    collection,
    photos: [...collection.photos].sort(
      (a, b) => (b.starRating ?? 0) - (a.starRating ?? 0),
    ),
  }));
  const shots: { collection: Collection; photo: Photo }[] = [];
  for (let round = 0; shots.length < COUNT; round++) {
    const before = shots.length;
    for (const { collection, photos } of queues)
      if (photos[round] && shots.length < COUNT)
        shots.push({ collection, photo: photos[round] });
    if (shots.length === before) break;
  }
  return shots;
}

export default function PhotoTunnel() {
  const { catalog } = usePortfolio();
  const { disabled } = useMotion();
  const section = useRef<HTMLElement>(null);
  const shots = useMemo(() => pickShots(catalog), [catalog]);

  useEffect(() => {
    const element = section.current;
    if (!element || disabled || !shots.length) return;
    const cards = [...element.querySelectorAll<HTMLElement>(".tunnel-card")];
    let frame = 0,
      shown = -1,
      last = 0;
    const readout = element.querySelector<HTMLElement>(".tunnel-readout");
    function draw(time: number) {
      frame = 0;
      const box = element!.getBoundingClientRect();
      if (box.bottom < 0 || box.top > innerHeight) {
        shown = -1;
        return;
      }
      const target = Math.min(
        1,
        Math.max(0, -box.top / Math.max(1, box.height - innerHeight)),
      );
      // Glide toward the scroll position so wheel notches do not show.
      const step = 1 - Math.exp(-Math.min(64, time - last) / 110);
      last = time;
      shown = shown < 0 ? target : shown + (target - shown) * step;
      if (Math.abs(target - shown) < 0.0002) shown = target;

      // The heading arrives alone; photographs start once it has been read.
      const arrive = Math.min(1, Math.max(0, 1 - box.top / (innerHeight * 0.6)));
      const leave = Math.min(1, Math.max(0, (shown - 0.13) / 0.08));
      element!.style.setProperty("--title", (arrive * (1 - leave)).toFixed(3));

      const travel = Math.max(0, (shown - 0.12) / 0.88);
      const camera = -2700 + travel * (cards.length * SPACING + 2200);
      const narrow = innerWidth <= 760;
      let nearest = -1,
        best = 0.75;
      cards.forEach((card, index) => {
        const z = camera - index * SPACING - 150;
        const opacity =
          Math.min(1, Math.max(0, (z + 2900) / 1400)) *
          Math.min(1, Math.max(0, (520 - z) / 320));
        const side = index % 2 ? 1 : -1;
        const x = side * (narrow ? 22 : 25 + (index % 3) * 4);
        const y = narrow ? side * 17 : [-13, 11, -3, 15, -16, 6][index % 6];
        card.style.transform = `translate(-50%, -50%) translate3d(${x}vw, ${y}vh, ${z}px) rotateY(${-side * 14}deg)`;
        card.style.opacity = opacity.toFixed(3);
        card.style.visibility = opacity > 0.02 ? "visible" : "hidden";
        // Only cards large enough to aim at take clicks.
        card.style.pointerEvents = opacity > 0.6 ? "auto" : "none";
        if (opacity > best) {
          best = opacity;
          nearest = index;
        }
      });
      // What the closest photograph was taken with, from its own details.
      const photo = shots[nearest]?.photo;
      const details = photo
        ? photo.techCaption ||
          [photo.camera, photo.lens, photo.settings].filter(Boolean).join(" · ")
        : "";
      if (readout && readout.textContent !== details) readout.textContent = details;
      if (shown !== target) request();
    }
    const request = () => {
      frame ||= requestAnimationFrame(draw);
    };
    request();
    addEventListener("scroll", request, { passive: true });
    addEventListener("resize", request);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", request);
      removeEventListener("resize", request);
    };
  }, [shots, disabled]);

  // With motion off, the album grid below already shows the work.
  if (disabled) return null;
  return (
    <section
      ref={section}
      className="photo-tunnel"
      aria-label="Fly through selected photographs"
    >
      <div className="tunnel-stage">
        <p className="tunnel-title" aria-hidden="true">
          <span>THROUGH THE</span>
          <em>VIEWFINDER.</em>
          <small>SCROLL TO FLY THROUGH ↓</small>
        </p>
        <p className="tunnel-readout" aria-hidden="true" />
        {shots.map(({ collection, photo }) => (
          <a
            key={photo.id}
            className="tunnel-card"
            href={`#photo/${collection.id}/${photo.id}`}
            aria-label={`View a photograph from ${collection.name}`}
          >
            <img
              src={safeUrl(photo.thumbnailUrl || photo.url)}
              alt=""
              loading="lazy"
              decoding="async"
            />
            <span>{collection.name}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
