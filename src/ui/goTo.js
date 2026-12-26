import { STOP, WAY } from "../ride/route";
import { beatNow, scrollFor } from "./scroll";

/** Keys that scroll the page or move along it. The rest, like H for the horn, don't stop the bus. */
const MOVES = /^(Arrow|Page|Home|End|Tab| )/;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
let trip;

/** Leaves the bus where it is. */
export const halt = () => trip?.abort();

/** Calls back once, as soon as somebody takes over with the wheel, a finger or a key. */
export function onTakeOver(fn, signal) {
  addEventListener("wheel", fn, { signal, passive: true });
  addEventListener("touchmove", fn, { signal, passive: true });
  addEventListener("keydown", (e) => { if (MOVES.test(e.key)) fn(); }, { signal });
}

/**
 * Takes the page to a stop. A near one is a drive, slow enough to see the way
 * there. For a far one a lorry passes the lens, and behind it the bus has
 * arrived. Resolves to true on arrival, and to false if somebody took over.
 */
export function goTo(id, state) {
  halt();
  history.replaceState(null, "", id === "top" ? location.pathname + location.search : `#${id}`);
  const beat = STOP[id], from = beatNow(), far = Math.abs(beat - from) > 2.2;
  if (calm() || !state?.running) {
    scrollTo({ top: scrollFor(beat), behavior: calm() ? "auto" : "smooth" });
    return Promise.resolve(true);
  }
  trip = new AbortController();
  const { signal } = trip, stop = trip.abort.bind(trip), root = document.documentElement;
  return new Promise((done) => {
    signal.addEventListener("abort", () => done(false));
    if (far) {
      root.classList.add("passing");
      state.pass = {
        beat, k: 0,
        behind: () => scrollTo({ top: scrollFor(beat), behavior: "instant" }),
        over: () => { root.classList.remove("passing"); done(!signal.aborted); stop(); },
      };
      return;
    }
    onTakeOver(stop, signal);
    // the way through the phone and down the ghat get their time
    const own = beat > from && from > beat - 1.2 && WAY[id]?.[0], seconds = (own || 3.1) * Math.min(1, 0.35 + Math.abs(beat - from) * 0.65) * (own ? 1 : Math.max(1, Math.abs(beat - from) * 0.75));
    const start = performance.now();
    let at = scrollY;
    requestAnimationFrame(function drive(now) {
      if (signal.aborted) return;
      // something else moved the page, a scroll bar for example
      if (Math.abs(scrollY - at) > 2) { stop(); return; }
      const k = Math.min(1, Math.max(0, now - start) / seconds / 1000);
      scrollTo(0, scrollFor(from + (beat - from) * pace(k)));
      at = scrollY;
      if (k < 1) requestAnimationFrame(drive); else { done(true); stop(); }
    });
  });
}

/** Pulls away, keeps an even speed, and brakes: how much of the way is done at k. */
function pace(k) {
  const a = 0.25, b = 0.4, top = 1 / (1 - (a + b) / 2);
  if (k < a) return (top * k * k) / (2 * a);
  if (k < 1 - b) return top * (k - a / 2);
  return 1 - (top * (1 - k) ** 2) / (2 * b);
}
