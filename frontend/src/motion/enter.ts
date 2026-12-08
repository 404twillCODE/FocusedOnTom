/** Entrances: when something comes properly into view it plays once, at its own
 * pace. Marked with data-in (not a class, which React could overwrite). */
const SELECTOR = [
  ".section-index",
  ".section-heading h2",
  ".section-heading > div",
  ".about-copy h2",
  "#contact-heading",
  ".filter-tabs",
  ".collection-card",
  ".bench",
  ".about-copy > p",
  ".now-list > div",
  ".contact-intro > p",
  ".contact-topics > *",
  ".contact-layout > :last-child",
].join(", ");
// the page ends before these can climb that high, so they start once visible
const LAST = ".contact-bottom, .footer-name";

export function startEntrances() {
  const main = document.getElementById("main");
  if (!main || typeof IntersectionObserver !== "function") return () => {};
  const root = document.documentElement;
  const seen = new WeakSet<Element>();
  function reveal(entries: IntersectionObserverEntry[]) {
    let order = 0;
    for (const entry of entries) {
      // anything already scrolled past is shown too, never left blank
      if (!entry.isIntersecting && entry.boundingClientRect.top > 0) continue;
      const element = entry.target as HTMLElement;
      element.style.setProperty("--wait", `${order++ * 0.11}s`);
      element.dataset.in = "";
      observer.unobserve(element);
      last.unobserve(element);
    }
  }
  // wait until it is well up the screen, not just peeking in at the bottom
  const observer = new IntersectionObserver(reveal, {
    rootMargin: "0px 0px -28% 0px",
  });
  const last = new IntersectionObserver(reveal, { threshold: 0.6 });
  function scan() {
    document.querySelectorAll(`${SELECTOR}, ${LAST}`).forEach((element) => {
      if (seen.has(element)) return;
      seen.add(element);
      (element.matches(LAST) ? last : observer).observe(element);
    });
  }
  scan();
  // albums arrive after the photo feed loads, and again on "show more"
  const changes = new MutationObserver(scan);
  changes.observe(main, { childList: true, subtree: true });
  root.classList.add("enter-ready");
  return () => {
    observer.disconnect();
    last.disconnect();
    changes.disconnect();
    root.classList.remove("enter-ready");
  };
}
