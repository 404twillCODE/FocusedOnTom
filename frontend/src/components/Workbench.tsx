import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import { projects } from "../lib/projects";
import { safeUrl } from "../lib/catalog";
import { useMotion } from "../motion/MotionProvider";

const count = projects.length;

/** Every project is a screen on a turntable in 3D; the chosen one faces you,
 * and its details are written out underneath as code. */
export default function Workbench() {
  const [selected, setSelected] = useState(0),
    project = projects[selected];
  const { disabled } = useMotion();
  const step = (by: number) =>
    setSelected((value) => (value + by + count) % count);

  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (disabled || event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5,
      y = (event.clientY - box.top) / box.height - 0.5;
    event.currentTarget.style.setProperty("--tilt-turn", `${x * 9}deg`);
    event.currentTarget.style.setProperty("--tilt-tip", `${y * -7}deg`);
  }
  function settle(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.style.removeProperty("--tilt-turn");
    event.currentTarget.style.removeProperty("--tilt-tip");
  }

  // Touch screens turn the deck with a sideways swipe.
  const [touch, setTouch] = useState<number | null>(null);
  function release(event: PointerEvent) {
    if (touch === null) return;
    const moved = event.clientX - touch;
    setTouch(null);
    if (Math.abs(moved) > 45) step(moved < 0 ? 1 : -1);
  }

  useEffect(() => {
    const route = () => {
      const [kind, id] = location.hash.slice(1).split("/");
      if (kind === "project") {
        const index = projects.findIndex((project) => project.id === id);
        if (index >= 0) {
          setSelected(index);
          history.replaceState(null, "", "#projects");
          document.getElementById("projects")?.scrollIntoView({
            behavior: document.documentElement.classList.contains("motion-off")
              ? "instant"
              : "smooth",
            block: "start",
          });
        }
      }
    };
    route();
    addEventListener("hashchange", route);
    return () => removeEventListener("hashchange", route);
  }, []);

  // The deck turns by itself while it is on screen and nobody is using it.
  const root = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(false);
  const [held, setHeld] = useState(false);
  // A tap or swipe means the visitor is driving; stop turning for good.
  const [taken, setTaken] = useState(false);
  const playing = onScreen && !held && !taken && !disabled;
  useEffect(() => {
    if (!root.current || typeof IntersectionObserver !== "function") return;
    const observer = new IntersectionObserver(
      ([entry]) => setOnScreen(entry.isIntersecting),
      { threshold: 0.4 },
    );
    observer.observe(root.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      if (!document.hidden) step(1);
    }, 4200);
    return () => clearTimeout(timer);
  }, [playing, selected]);

  return (
    <div
      ref={root}
      // React must not rewrite this class: the scroll observer adds to it.
      className="bench reveal"
      data-playing={playing || undefined}
      onPointerDown={(event) => event.pointerType !== "mouse" && setTaken(true)}
      onPointerEnter={(event) => event.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div
        className="bench-stage"
        onPointerMove={tilt}
        onPointerLeave={settle}
        onPointerDown={(event) => {
          if (event.pointerType !== "mouse") setTouch(event.clientX);
        }}
        onPointerUp={release}
        onPointerCancel={() => setTouch(null)}
      >
        <div className="bench-floor" aria-hidden="true" />
        {projects.map((item, index) => {
          // shortest way round the ring: -2 … 3
          let offset = (index - selected + count) % count;
          if (offset > count / 2) offset -= count;
          const front = offset === 0;
          return (
            <div
              key={item.id}
              className={"bench-card" + (front ? " front" : "")}
              style={
                {
                  "--offset": offset,
                  "--far": Math.abs(offset),
                } as CSSProperties
              }
              aria-hidden={front ? undefined : true}
              onClick={front ? undefined : () => setSelected(index)}
            >
              <div className="bench-chrome">
                <span>● ● ●</span>
                <span>~/{item.id}</span>
                <span>
                  {String(index + 1).padStart(2, "0")}/
                  {String(count).padStart(2, "0")}
                </span>
              </div>
              {front ? (
                <a
                  className="bench-shot"
                  href={safeUrl(item.links[0][1])}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${item.name} website (opens in a new tab)`}
                >
                  <img
                    src={item.image}
                    alt={`${item.name} interface preview`}
                  />
                  <span aria-hidden="true">Open website ↗</span>
                </a>
              ) : (
                <div className="bench-shot">
                  <img src={item.image} alt="" loading="lazy" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div
        className="bench-dock"
        role="group"
        aria-label="Select a coding project"
      >
        {projects.map((item, index) => (
          <button
            key={item.id}
            type="button"
            aria-label={`Show ${item.name} project`}
            aria-pressed={index === selected}
            onClick={() => setSelected(index)}
          >
            <small>0{index + 1}</small>
            {item.name}
          </button>
        ))}
      </div>

      <p className="bench-said" aria-live={playing ? "off" : "polite"}>
        {project.name}. {project.description}
      </p>
    </div>
  );
}
