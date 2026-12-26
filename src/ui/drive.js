/**
 * The reel's route, as [second, beat]. ?reel=1 hides the page and drives the
 * whole ride in 31 seconds, for recording in 9:16 or 16:9.
 */
export const DRIVE = [[0, 0], [2.6, 0.02], [5.2, 0.41], [7, 0.7], [8.6, 1], [9.4, 1.04], [10.8, 1.97], [11.9, 2.03], [13.4, 3], [14.6, 4], [16.3, 5], [18, 5.97], [18.9, 6.03], [20.6, 7], [21.5, 7.1], [23.2, 9], [24, 9.05], [25.4, 10], [27.2, 11], [27.8, 11.04], [30, 12], [31, 12]];
export const REEL_END = 31;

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
