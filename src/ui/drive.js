import { STOP } from "../ride/route";
import { captions, stops } from "../story";

/**
 * Two rides for recording, with nothing on the screen but the words. ?reel=1
 * sees the whole journey in 30 seconds, and &long=1 stays longer at every stop.
 *
 * Each line is a stop, the second the bus gets there, the second it goes on, and
 * how early its words appear, if that is not just before. A number instead of a
 * stop is a place on the way: 2.5 is halfway from the third stop to the next.
 */
const RIDES = {
  short: [
    ["top", 0, 1.5], ["home", 4.1, 4.3], ["phones", 5.1, 6.6], ["school", 7.2, 7.5], ["pu", 10.2, 10.6, 1.5],
    ["college", 11.7, 11.9], ["year1", 13], ["year2", 13.7], ["year3", 14.4], ["year4", 15.1], ["degree", 16.3, 17],
    ["work", 18, 18.2], ["reels", 21.4, 21.7], ["plant", 22.8], ["batch", 23.3], ["award", 24.3, 24.6],
    ["films", 25.5], ["film", 26.5, 26.7], ["next", 28.2, 30],
  ],
  long: [
    ["top", 0, 2.9], ["home", 7.4, 8.3], ["phones", 9.5, 12], ["school", 13.1, 13.9], ["pu", 18.4, 19.3, 1.8],
    ["college", 21.1, 21.7], ["year1", 23.5, 24.1], ["year2", 25.8, 26.4], ["year3", 28.1, 28.7], ["year4", 30.4, 31], ["degree", 32.9, 34.4],
    ["work", 36, 36.6], ["reels", 41.4, 42.4], ["plant", 43.9], ["batch", 44.9], ["award", 46.2, 47],
    ["films", 48.2], ["film", 49.8, 50.3], ["next", 52.4, 55],
  ],
};

export function reelRide(kind) {
  const plan = RIDES[kind].filter(([at]) => typeof at === "number" || at in STOP).map(([at, from, to = from, early = 0.4]) => ({ at, from, to, early }));
  const there = (id) => plan.find((p) => p.at === id);
  const end = plan[plan.length - 1].to, last = plan[plan.length - 1].at;

  // while the bus waits it still rolls a little, so the picture never stands still
  const road = plan.flatMap(({ at, from, to }) => {
    const b = STOP[at] ?? at;
    return to === from ? [[from, b]] : [[from, Math.max(0, b - 0.02)], [to, at === last ? b : b + 0.04]];
  });
  const n = road.length;
  const pace = (i) => (road[i + 1][1] - road[i][1]) / (road[i + 1][0] - road[i][0]);
  const slope = (k) => (k < 1 || k > n - 2 ? 0 : Math.min((pace(k - 1) + pace(k)) / 2, 3 * pace(k - 1), 3 * pace(k)));

  // a stop without words keeps the ones from the stop before it, and one that is not in the story has none
  const words = { ...captions.stops, ...(kind === "short" && captions.short) };
  const lines = [];
  for (const { at, from, to, early } of plan) {
    if (!stops.some((s) => s.id === at)) continue;
    // at the start there is a name to read on the bus, so the words wait until it gives way
    if (at === "top") lines.push({ words: words[at], from: to + 0.3, to: Infinity });
    else if (words[at]) lines.push({ words: words[at], from: Math.max(0.25, from - early), to });
    else if (lines.length) lines[lines.length - 1].to = to;
  }
  const stay = kind === "short" ? 0.4 : 0.7;
  lines.forEach((l, i) => { l.to = i === lines.length - 1 ? Infinity : Math.min(l.to + stay, lines[i + 1].from - 0.08); });

  const phone = there("phones");
  const fixes = phone ? [phone.from + 0.1, phone.from + (phone.to - phone.from) * 0.5] : [];
  const horns = [there("top") && there("top").to - 0.9, there("pu") && there("pu").from - 0.7, end - 2.9].filter(Boolean);
  const count = (list, t) => list.filter((at) => t >= at).length;

  return {
    end,
    /** Where the bus is after t seconds. */
    beat(t) {
      if (t >= end) return road[n - 1][1];
      let i = 0;
      while (t >= road[i + 1][0]) i++;
      const [t0, b0] = road[i], [t1, b1] = road[i + 1], h = t1 - t0, u = (t - t0) / h, u2 = u * u, u3 = u2 * u;
      return b0 * (2 * u3 - 3 * u2 + 1) + h * slope(i) * (u3 - 2 * u2 + u) + b1 * (3 * u2 - 2 * u3) + h * slope(i + 1) * (u3 - u2);
    },
    /** 1 while the phone is in pieces, 2 once it goes back together. */
    fix: (t) => count(fixes, t),
    /** How often somebody has honked. */
    horns: (t) => count(horns, t),
    /** The words on the screen, and how far they have faded in. */
    line(t) {
      const l = lines.find((l) => t >= l.from && t <= l.to);
      return l && { words: l.words, k: Math.min(1, (t - l.from) / 0.25, (l.to - t) / 0.2) };
    },
  };
}
