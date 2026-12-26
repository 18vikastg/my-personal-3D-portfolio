import { STOP } from "../ride/route";

/**
 * The reel's route: which stop the bus is at after so many seconds, and how far
 * past it (or, below zero, short of it). ?reel=1 hides the page and drives the
 * whole journey, for recording in 9:16 or 16:9.
 */
const PLAN = [
  [0, "top"], [2.3, "top", 0.02], [4.8, "top", 0.41], [6.4, "top", 0.7],
  [7.8, "home"], [8.6, "home", 0.04],
  [9.8, "phones", -0.03], [12.5, "phones", 0.03],
  [13.6, "school"], [14.4, "school", 0.05], [19, "pu", -0.02], [19.8, "pu", 0.05],
  [21.8, "college", -0.03], [22.4, "college", 0.05],
  [23.9, "year1"], [25.3, "year2"], [26.7, "year3"], [28.1, "year4"], [29.7, "degree", -0.02], [31.3, "degree", 0.05],
  [32.9, "work"], [34, "reels"], [34.7, "reels", 0.05],
  [36.1, "plant"], [37, "batch"], [38.3, "award"], [38.9, "award", 0.06],
  [40, "films"], [41.5, "film"], [42, "film", 0.04],
  [44, "next"], [45.5, "next"],
];
const DRIVE = PLAN.filter(([, id]) => id in STOP).map(([s, id, past = 0]) => [s, STOP[id] + past]);
export const REEL_END = DRIVE[DRIVE.length - 1][0];
/** When the phone comes apart, and when it goes back together. */
export const REPAIR = [[10.2, 1], [11.1, 2]];
/** When the bus honks, if the sound is on. */
export const HORNS = [18.2, 43.1];

const n = DRIVE.length;
const pace = (i) => (DRIVE[i + 1][1] - DRIVE[i][1]) / (DRIVE[i + 1][0] - DRIVE[i][0]);
const slope = (k) => (k < 1 || k > n - 2 ? 0 : Math.min((pace(k - 1) + pace(k)) / 2, 3 * pace(k - 1), 3 * pace(k)));

export function reelBeat(t) {
  if (t >= REEL_END) return DRIVE[n - 1][1];
  let i = 0;
  while (t >= DRIVE[i + 1][0]) i++;
  const [t0, b0] = DRIVE[i], [t1, b1] = DRIVE[i + 1], h = t1 - t0, u = (t - t0) / h, u2 = u * u, u3 = u2 * u;
  return b0 * (2 * u3 - 3 * u2 + 1) + h * slope(i) * (u3 - 2 * u2 + u) + b1 * (3 * u2 - 2 * u3) + h * slope(i + 1) * (u3 - u2);
}
