/**
 * Camera focus pull: each chapter heading snaps from soft to sharp inside a
 * viewfinder frame, once. Content is never hidden beforehand, and the blur is
 * short so nothing stays unreadable.
 */
export function startFocusPulls() {
  if (typeof IntersectionObserver !== "function") return () => {};
  const targets = document.querySelectorAll(
    "#photography .section-heading, #projects .section-heading, .about-copy h2, .contact-intro h2",
  );
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          observer.unobserve(entry.target);
          entry.target.classList.add("focus-pull");
        }
    },
    { threshold: 0.35 },
  );
  targets.forEach((target) => observer.observe(target));
  return () => {
    observer.disconnect();
    targets.forEach((target) => target.classList.remove("focus-pull"));
  };
}
