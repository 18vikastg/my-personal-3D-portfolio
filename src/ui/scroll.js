import { LAST } from "./stops";

/* Where the page is, where the ride is, and how one follows from the other */

// linger at each stop, drive in between. The way into the phone is one long even move.
const linger = (f) => f * 0.3 + f * f * f * (f * (f * 6 - 15) + 10) * 0.7;
const share = (b0, f) => (b0 === 0 ? f * 0.8 + linger(f) * 0.2 : linger(f));

/** Every stop on the page, as [place on the ride, height on the page]. */
let marks = [];
export function measure() {
  const tall = (el) => document.querySelector(el)?.offsetHeight ?? 0;
  const top = tall(".bar") + 8, foot = innerHeight - tall(".route") - 8;
  marks = [...document.querySelectorAll("[data-beat]")].map((el) => {
    const b = Number(el.dataset.beat), r = el.getBoundingClientRect(), mid = r.top + r.height / 2;
    // the ride starts with the first pixel of scroll
    if (b === 0) return [b, innerHeight / 2];
    // The bus stops with the words in the middle. Where they don't fit between the two bars, as on
    // a phone held sideways, it stops where all of them can be seen, or as many as fit from the headline on.
    const board = el.querySelector(".board").getBoundingClientRect(), y = innerHeight / 2 - mid;
    return [b, mid + scrollY + Math.min(board.top + y - top, Math.max(0, board.bottom + y - foot))];
  });
}

/** The place on the ride for where the page is now. */
export function beatNow() {
  const y = scrollY + innerHeight / 2, n = marks.length;
  if (!n) return 0;
  if (y >= marks[n - 1][1]) return LAST;
  for (let i = 0; i < n - 1; i++) {
    const [b0, y0] = marks[i], [b1, y1] = marks[i + 1];
    if (y >= y0 && y < y1) return b0 + (b1 - b0) * share(b0, (y - y0) / (y1 - y0));
  }
  return 0;
}

/** How much room to leave for the words: all of it at a stop, less on the way. On a phone held sideways they need more. */
export const leanAt = (beat) => (innerHeight < 480 && innerWidth > innerHeight ? 1.4 : 1) * (1 - 0.75 * Math.min(1, Math.max(0, (Math.abs(beat - Math.round(beat)) - 0.12) / 0.3)));

/** How far to scroll for a place on the ride. */
export function scrollFor(beat) {
  let i = 0;
  while (i < marks.length - 2 && beat > marks[i + 1][0]) i++;
  const [b0, y0] = marks[i], [b1, y1] = marks[i + 1], want = Math.min(1, Math.max(0, (beat - b0) / (b1 - b0)));
  let lo = 0, hi = 1;
  for (let k = 0; k < 22; k++) { const mid = (lo + hi) / 2; if (share(b0, mid) < want) lo = mid; else hi = mid; }
  return y0 + (y1 - y0) * (want === 1 ? 1 : want === 0 ? 0 : lo) - innerHeight / 2;
}
