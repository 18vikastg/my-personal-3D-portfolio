/** Keys that scroll the page or move along it. The rest, like H for the horn, don't stop the bus. */
const MOVES = /^(Arrow|Page|Home|End|Tab| )/;
let trip;

/**
 * Drives the page to a stop, slowly enough to see the way there.
 * The wheel, a finger or a key takes over at any time.
 */
export function goTo(id, live) {
  const el = document.getElementById(id), box = el.getBoundingClientRect(), back = id === "top";
  const from = scrollY, to = back ? 0 : from + box.top + (box.height - innerHeight) / 2;
  history.replaceState(null, "", back ? location.pathname + location.search : `#${id}`);
  trip?.abort();
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (calm || !live) { scrollTo({ top: to, behavior: calm ? "auto" : "smooth" }); return; }

  // the way through the phone is the best part, so it gets its time
  const seconds = from < innerHeight / 2 && el.dataset.beat === "1" ? 5.5 : Math.min(4.5, 1 + Math.abs(to - from) / innerHeight / 4);
  trip = new AbortController();
  const { signal } = trip, stop = trip.abort.bind(trip);
  addEventListener("wheel", stop, { signal, passive: true });
  addEventListener("touchmove", stop, { signal, passive: true });
  addEventListener("keydown", (e) => { if (MOVES.test(e.key)) stop(); }, { signal });
  const start = performance.now();
  let at = from;
  requestAnimationFrame(function drive(now) {
    if (signal.aborted) return;
    // something else moved the page, a scroll bar for example
    if (Math.abs(scrollY - at) > 2) { stop(); return; }
    const k = Math.min(1, Math.max(0, now - start) / seconds / 1000);
    scrollTo(0, from + (to - from) * k * k * (3 - 2 * k));
    at = scrollY;
    if (k < 1) requestAnimationFrame(drive); else stop();
  });
}
