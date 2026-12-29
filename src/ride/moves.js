import { BONE as B, BONES, ROW } from "./body";
import { clamp, mix, smooth } from "./kit";

/**
 * How people move. A move fills in a pose: where the hips, feet and hands are,
 * and how the back and the head are turned. `stand up` then bends the elbows
 * and knees to match, so feet stay where they are put while the body shifts.
 */

/* A pose is a list of numbers; these are the places in it. Angles are in radians. */
export const HIP = 0; //   hips: x, y, z from where they are when standing, then lean, roll, turn
export const CHEST = 6; // chest: lean, roll, turn, on top of the hips
export const NECK = 9; //  head: lean, roll, turn, on top of the chest
export const FOOT_R = 12, FOOT_L = 16; // x, y, z from where it stands, and heel up
export const HAND_R = 20, HAND_L = 28; // x, y, z of the wrist, 1 if it stays put while the chest moves, elbow out, elbow back, bend, turn
export const SIZE = 36;

const REST = new Float32Array(SIZE);
REST.set([-0.262, 0.862, 0.045, 0, 0.5, -0.7, 0, 0], HAND_R);
REST.set([0.262, 0.862, 0.045, 0, 0.5, -0.7, 0, 0], HAND_L);

const TAU = Math.PI * 2, { sin, cos, abs, max, min, sqrt, sign, PI } = Math;
const frac = (v) => v - Math.floor(v);
/** Drifts between -1 and 1 and rests near both ends, the way people shift their weight. */
const drift = (v) => Math.tanh((sin(v) + 0.45 * sin(v * 2.17 + 1.3)) * 1.7);
/** 1 for a while, then 0: `on` is the share of time it is up, `soft` how gently it turns. */
const pulse = (v, on = 0.6, soft = 0.12) => { const f = frac(v); return smooth(0, soft, f) * (1 - smooth(on - soft, on, f)); };

const hand = (o, h, x, y, z, fixed = 0, out = 0.5, back = -0.7, bend = 0, turn = 0) => {
  o[h] = x; o[h + 1] = y; o[h + 2] = z; o[h + 3] = fixed; o[h + 4] = out; o[h + 5] = back; o[h + 6] = bend; o[h + 7] = turn;
};
/** Moves a hand part of the way from where it is. */
const towards = (o, h, k, x, y, z, fixed = 0, out = 0.5, back = -0.7, bend = 0, turn = 0) => {
  const to = [x, y, z, fixed, out, back, bend, turn];
  for (let i = 0; i < 8; i++) o[h + i] += (to[i] - o[h + i]) * k;
};

/** Breathing, and weight on one leg and then the other. Most moves start from this. */
function alive(o, t, p, much = 1) {
  const n = p.seed * 9, side = drift(t * 0.21 + n) * much, air = sin(t * 1.7 + n);
  o[HIP] = side * 0.042; o[HIP + 1] = -0.012 - abs(side) * 0.004;
  o[HIP + 4] = side * 0.045; o[CHEST + 1] = -side * 0.075; o[NECK + 1] = side * 0.03;
  o[CHEST] = 0.02 + air * 0.012; o[NECK] = 0.02 - air * 0.008;
  o[HAND_R + 1] += air * 0.004; o[HAND_L + 1] += air * 0.004;
  // everybody stands a little differently
  const wide = 0.015 + p.seed * 0.03, ahead = (p.seed - 0.5) * 0.13;
  o[FOOT_R] = -wide; o[FOOT_L] = wide; o[FOOT_R + 2] = ahead; o[FOOT_L + 2] = -ahead;
  o[HIP + 5] = ahead * 1.2; o[NECK + 2] = drift(t * 0.27 + n * 1.7) * 0.42 * much;
}

export const MOVES = {
  stand(o, t, p) {
    alive(o, t, p);
    const habit = Math.floor(p.seed * 97) % 5;
    if (habit === 1) { hand(o, HAND_R, -0.05, 0.94, -0.165, 0, 0.9, -0.5); hand(o, HAND_L, 0.03, 0.92, -0.175, 0, 0.9, -0.5); }
    else if (habit === 2) hand(o, HAND_R, -0.2, 1.01, 0.05, 0, 1, -0.25, -0.7);
    else if (habit === 3) { hand(o, HAND_R, 0.11, 1.2, 0.17, 0, 0.5, 0.05, 0, 0.6); hand(o, HAND_L, -0.1, 1.15, 0.2, 0, 0.5, 0.05, 0, -0.6); }
  },
  /** Two people who stand face to face take turns. */
  talk(o, t, p) {
    alive(o, t, p, 0.7);
    const mine = pulse(t * 0.13 + p.seed * 3, 0.58, 0.1), beat = sin(t * 5.2 + p.seed * 7), slow = sin(t * 2.1 + p.seed * 5);
    towards(o, HAND_R, mine, -0.2 - slow * 0.05, 1.16 + beat * 0.035, 0.3 + slow * 0.03, 0, 0.6, -0.4, -0.3, -0.7);
    towards(o, HAND_L, mine * (0.5 + 0.5 * slow), 0.2, 1.12 - beat * 0.03, 0.3, 0, 0.6, -0.4, -0.3, 0.7);
    o[NECK] += mine * beat * 0.035 + (1 - mine) * max(0, sin(t * 3 + p.seed * 9)) * 0.07;
    o[NECK + 2] *= 0.35;
    o[CHEST + 2] = slow * 0.05 * mine;
  },
  /** Looks at something small in one hand, and up again now and then. */
  look(o, t, p) {
    alive(o, t, p, 0.6);
    const up = pulse(t * 0.11 + p.seed * 5, 0.24, 0.05);
    hand(o, HAND_R, -0.1, 1.19 - up * 0.05, 0.27, 0, 0.4, -0.3, -0.2, -1.35);
    hand(o, HAND_L, 0.02 + p.seed * 0.03, 1.13 - up * 0.05, 0.25, 0, 0.4, -0.3, -0.2, 0.7);
    o[NECK] = mix(0.5, 0.02, up); o[CHEST] += 0.05; o[NECK + 2] *= up;
  },
  /** `p.eager` never lets the arm down. */
  wave(o, t, p) {
    alive(o, t, p, 0.5);
    const up = p.eager ? 1 : 1 - 0.75 * pulse(t * 0.19 + p.seed, 0.26, 0.09), swing = sin(t * 8.4);
    towards(o, HAND_R, up, -0.41 + swing * 0.11, 1.85 - swing * 0.035, 0.09, 0, 1, 0.1, 0, 0);
    o[HAND_R + 7] = -1.2 * up;
    o[HIP + 4] += 0.03 * up; o[CHEST + 1] += 0.06 * up; o[NECK + 1] -= 0.09 * up; o[NECK] -= 0.06 * up; o[NECK + 2] *= 0.2;
  },
  /** An arm out of the driver's window that waves you past. `p.out` is how far out it is. */
  beckon(o, t, p) {
    alive(o, t, p, 0.2);
    const a = t * 6.4;
    hand(o, HAND_R, -0.24 - 0.5 * p.out, 1.42 + cos(a) * 0.09, 0.08 + sin(a) * 0.2, 0, 0.1, -0.9, -0.3 + sin(a) * 0.4, -1.5);
  },
  /** At a window, with both hands on the sill. */
  lean(o, t, p) {
    alive(o, t, p, 0.5);
    for (const [h, s] of [[HAND_R, -1], [HAND_L, 1]]) hand(o, h, s * 0.2, 1.2, 0.3, 1, 0.9, -0.3, 0.3, s * 0.9);
    o[CHEST] = 0.12; o[NECK] = -0.04 + sin(t * 0.9 + p.seed * 7) * 0.05; o[NECK + 1] = drift(t * 0.4 + p.seed * 5) * 0.16;
  },
  /** A load on the head, one hand up to steady it. */
  carry(o, t, p) {
    alive(o, t, p, 0.4);
    hand(o, HAND_R, -0.15, 1.86, 0.02, 0, 1, 0.1);
    if (p.seed > 0.5) hand(o, HAND_L, 0.15, 1.86, 0.02, 0, 1, 0.1);
    o[NECK] = 0; o[NECK + 2] *= 0.3;
  },
  /** On the toes, one arm up, looking for the spot with network. */
  reach(o, t, p) {
    alive(o, t, p, 0.5);
    const a = t * 0.9 + p.seed * 6, toe = 0.045 * smooth(-0.2, 0.6, sin(a * 0.7));
    o[HIP + 1] += toe; o[HIP] += sin(a) * 0.05;
    for (const f of [FOOT_R, FOOT_L]) { o[f + 1] = toe; o[f + 3] = toe * 7; }
    hand(o, HAND_R, -0.3 + sin(a) * 0.19, 1.93 + toe + sin(a * 1.9) * 0.05, 0.16 + cos(a * 1.3) * 0.12, 0, 0.9, 0.3, 0.1, -1.4);
    hand(o, HAND_L, 0.34, 1.02 + sin(a) * 0.05, 0.02, 0, 0.8, -0.4);
    o[CHEST + 1] = 0.1 + sin(a) * 0.06; o[CHEST] = -0.09; o[NECK] = -0.36; o[NECK + 2] = -0.25 + sin(a) * 0.2;
  },
  /** Both hands on a table, taking something apart. `p.top` is how high the table is. */
  work(o, t, p) {
    alive(o, t, p, 0.35);
    const top = p.top ?? 0.95, turn = pulse(t * 0.31 + p.seed, 0.62, 0.08), twist = sin(t * 9) * turn;
    hand(o, HAND_R, -0.115 + twist * 0.012, top + 0.075 + (1 - turn) * 0.06 * sin(t * 1.3), 0.37, 1, 0.7, -0.3, 0.35, -0.6 + twist * 0.5);
    hand(o, HAND_L, 0.12, top + 0.055 + sin(t * 0.9) * 0.008, 0.385, 1, 0.7, -0.3, 0.2, 0.9);
    o[HIP + 2] = -0.05; o[HIP + 3] = 0.1; o[CHEST] = 0.24; o[NECK] = 0.42 - (1 - turn) * 0.16; o[NECK + 2] *= 0.25;
  },
  type(o, t, p) {
    alive(o, t, p, 0.3);
    const top = p.top ?? 0.98, busy = 0.25 + 0.75 * pulse(t * 0.23 + p.seed, 0.72, 0.06), tap = (k) => max(0, sin(t * 15 + k)) * 0.016 * busy;
    hand(o, HAND_R, -0.12 + sin(t * 2.3) * 0.02, top + 0.07 + tap(0), 0.36, 1, 0.7, -0.35, 0.25, -1.3);
    hand(o, HAND_L, 0.12 + sin(t * 1.9) * 0.02, top + 0.07 + tap(2.4), 0.36, 1, 0.7, -0.35, 0.25, 1.3);
    o[HIP + 2] = -0.03; o[CHEST] = 0.12; o[NECK] = 0.24 - (1 - busy) * 0.2; o[NECK + 2] = sin(t * 0.6 + p.seed) * 0.12;
  },
  /** On a seat `p.seat` high. `p.then` says what the hands do: "write", "type", "raise" or nothing. */
  sit(o, t, p) {
    const n = p.seed * 9, seat = p.seat ?? 0.46, side = drift(t * 0.17 + n), air = sin(t * 1.6 + n), top = p.top ?? 0.74;
    o[HIP + 1] = seat + 0.09 - BONES.hips[1]; o[HIP + 3] = -0.05; o[HIP] = side * 0.015;
    o[CHEST] = 0.09 + air * 0.012; o[CHEST + 1] = side * 0.04; o[NECK + 2] = drift(t * 0.29 + n) * 0.4;
    o[FOOT_R] = -0.03; o[FOOT_L] = 0.03; o[FOOT_R + 2] = 0.38 + p.seed * 0.06; o[FOOT_L + 2] = 0.43 - p.seed * 0.08;
    if (p.hang) for (const [f, k] of [[FOOT_R, 0], [FOOT_L, 2.2]]) { o[f + 1] = seat - 0.44; o[f + 2] = 0.4 + sin(t * 2.1 + k + n) * 0.09; o[f + 3] = 0.25; }
    if (p.then === "write") {
      const s = pulse(t * 0.16 + p.seed * 3, 0.76, 0.06);
      hand(o, HAND_R, -0.1 + sin(t * 1.1) * 0.05 + sin(t * 11) * 0.008 * s, top + 0.06 + cos(t * 11) * 0.005 * s, 0.33 + cos(t * 0.9) * 0.02, 1, 0.8, -0.3, 0.3, -0.7);
      hand(o, HAND_L, 0.17, top + 0.05, 0.29, 1, 0.8, -0.3, 0.2, 1);
      o[HIP + 3] = 0.06; o[CHEST] = 0.26; o[NECK] = mix(-0.12, 0.38, s); o[NECK + 2] *= 1 - s;
    } else if (p.then === "type") {
      const busy = 0.3 + 0.7 * pulse(t * 0.21 + p.seed, 0.74, 0.06), tap = (k) => max(0, sin(t * 15 + k)) * 0.016 * busy;
      hand(o, HAND_R, -0.11, top + 0.075 + tap(0), 0.36, 1, 0.7, -0.35, 0.25, -1.3);
      hand(o, HAND_L, 0.11, top + 0.075 + tap(2.4), 0.36, 1, 0.7, -0.35, 0.25, 1.3);
      o[CHEST] = 0.12; o[NECK] = 0.12; o[NECK + 2] *= 0.3;
    } else if (p.then === "raise") {
      hand(o, HAND_R, -0.27, 1.88 + sin(t * 3.1 + n) * 0.025, 0.05, 0, 0.6, 0.3, 0, -1.2);
      hand(o, HAND_L, 0.17, top + 0.05, 0.29, 1, 0.8, -0.3, 0.2, 1);
      o[CHEST + 1] = 0.1; o[NECK] = -0.1; o[NECK + 2] *= 0.3;
    } else {
      hand(o, HAND_R, -0.12, seat + 0.16, 0.31, 1, 0.6, -0.5, 0.2, -1.2);
      hand(o, HAND_L, 0.12, seat + 0.16, 0.31, 1, 0.6, -0.5, 0.2, 1.2);
    }
  },
  /** Holds a handlebar or a wheel. */
  drive(o, t, p) {
    MOVES.sit(o, t, p);
    const y = p.top ?? 0.95;
    hand(o, HAND_R, -0.27, y, 0.5, 1, 0.8, -0.2, 0.3, -1.4); hand(o, HAND_L, 0.27, y, 0.5, 1, 0.8, -0.2, 0.3, 1.4);
    o[CHEST] = 0.1; o[NECK] = -0.04; o[NECK + 2] *= 0.6;
  },
  /** Bent over a wet field: a seedling from the bunch into the mud, then the next. */
  plant(o, t, p) {
    const c = frac(t * 0.62 + p.seed), down = smooth(0.1, 0.42, c) * (1 - smooth(0.52, 0.86, c)), rock = sin(t * 0.62 * TAU + p.seed * TAU);
    const step = sin(t * 0.4 + p.seed * 9) * 0.12;
    o[HIP + 1] = -0.09 - down * 0.03; o[HIP + 2] = -0.17; o[HIP + 3] = 0.92 + down * 0.07; o[HIP] = rock * 0.02;
    o[CHEST] = 0.36 + down * 0.05; o[CHEST + 2] = 0.1 - down * 0.24; o[NECK] = -0.24; o[NECK + 2] = 0.1;
    o[FOOT_R] = -0.07; o[FOOT_L] = 0.07; o[FOOT_R + 2] = 0.05; o[FOOT_L + 2] = -0.05;
    hand(o, HAND_L, 0.16, 0.56, 0.46, 1, 0.7, -0.2, 0, 0.6);
    hand(o, HAND_R, mix(0.07, -0.12 + step, down), mix(0.52, 0.06, down), mix(0.48, 0.56, down), 1, 0.7, -0.2);
  },
  /** Lifts a hoe over the shoulder and lets it fall. The tool goes from hand to hand. */
  dig(o, t, p) {
    const c = frac(t * 0.42 + p.seed), up = smooth(0.05, 0.42, c) * (1 - smooth(0.5, 0.62, c)), hit = smooth(0.5, 0.62, c) * (1 - smooth(0.74, 1, c));
    o[HIP + 1] = -0.06 - hit * 0.07; o[HIP + 2] = -0.02 - hit * 0.08; o[HIP + 3] = 0.12 + hit * 0.26 - up * 0.12; o[CHEST] = 0.12 + hit * 0.42 - up * 0.22; o[NECK] = 0.12;
    o[CHEST + 2] = 0.12 - up * 0.2;
    o[FOOT_R] = -0.06; o[FOOT_L] = 0.06; o[FOOT_R + 2] = -0.17; o[FOOT_L + 2] = 0.19; o[FOOT_R + 1] = up * 0.02; o[FOOT_R + 3] = 0.16 + hit * 0.2;
    hand(o, HAND_R, mix(-0.12, -0.17, up), mix(0.95, 1.74, up) - hit * 0.2, mix(0.33, 0.1, up) + hit * 0.06, 1, 0.8, -0.1);
    hand(o, HAND_L, 0.08, mix(0.86, 1.36, up) - hit * 0.3, mix(0.52, 0.46, up) + hit * 0.12, 1, 0.8, -0.1);
  },
  /** Brush strokes on something in front, the other hand holding on. */
  paint(o, t, p) {
    alive(o, t, p, 0.4);
    const load = pulse(t * 0.13 + p.seed, 0.2, 0.06), a = t * 2.4;
    hand(o, HAND_R, -0.14 + sin(a) * 0.2, 1.72 + sin(a * 0.31) * 0.12 + cos(a) * 0.03, 0.4, 1, 0.8, -0.1, -0.3, -0.8);
    towards(o, HAND_R, load, -0.34, 1.1, 0.3, 1, 0.8, -0.3);
    hand(o, HAND_L, 0.27, 1.36, 0.36, 1, 0.8, -0.2);
    o[CHEST + 2] = -0.1 + sin(a) * 0.06; o[NECK] = mix(-0.22, 0.4, load); o[NECK + 2] = -0.12 - load * 0.3;
  },
  /** Writes on a board, then turns round to explain. */
  teach(o, t, p) {
    alive(o, t, p, 0.6);
    const say = pulse(t * 0.095 + p.seed, 0.62, 0.07), beat = sin(t * 4.3);
    hand(o, HAND_R, -0.12 + frac(t * 0.17) * 0.42, 1.6 + sin(t * 9) * 0.03, 0.42, 1, 0.8, -0.1, -0.2, -0.6);
    towards(o, HAND_R, say, -0.32, 1.22 + beat * 0.05, 0.16, 0, 0.8, -0.3, -0.3, -0.8);
    towards(o, HAND_L, say, 0.26, 1.14 - beat * 0.04, 0.24, 0, 0.7, -0.4, -0.3, 0.8);
    o[HIP + 5] = say * 1.15; o[CHEST + 2] = say * 0.55; o[NECK + 2] = say * 0.4; o[NECK] = mix(-0.12, 0.02, say);
    o[FOOT_L + 2] += say * -0.14;
  },
  clap(o, t, p) {
    alive(o, t, p, 0.7);
    const c = abs(sin(t * 7 + p.seed * 6));
    hand(o, HAND_R, -0.035 - c * 0.13, 1.24, 0.31, 0, 0.8, -0.2, 0, 0); hand(o, HAND_L, 0.035 + c * 0.13, 1.24, 0.31, 0, 0.8, -0.2, 0, 0);
    o[NECK + 2] *= 0.4;
  },
  /** Jumps for joy, or a part of it: `p.high`. */
  cheer(o, t, p) {
    alive(o, t, p, 0.4);
    const c = frac(t * 0.9 + p.seed), dip = smooth(0, 0.16, c) * (1 - smooth(0.2, 0.34, c)) + smooth(0.72, 0.8, c) * (1 - smooth(0.82, 1, c)), u = clamp((c - 0.28) / 0.46), air = u * (1 - u) * 4 * 0.27 * (p.high ?? 1);
    o[HIP + 1] += air - dip * 0.13;
    for (const f of [FOOT_R, FOOT_L]) { o[f + 1] = air; o[f + 3] = air * 1.7; o[f + 2] -= air * 0.2; }
    o[CHEST] = dip * 0.2 - 0.06; o[NECK] = -0.2; o[NECK + 2] *= 0.4;
    hand(o, HAND_R, -0.33, 1.72 + air * 0.4 - dip * 0.3, 0.1, 0, 1, 0.2); hand(o, HAND_L, 0.33, 1.7 + air * 0.4 - dip * 0.34, 0.1, 0, 1, 0.2);
  },
  /** A run-up, a turn of the arm, a ball. Goes with `bat`, on the same clock. */
  bowl(o, t) {
    const c = frac(t * 0.24), go = smooth(0.28, 0.42, c), over = smooth(0.4, 0.5, c), a = -0.6 + over * PI * 1.55, end = 1 - smooth(0.62, 0.9, c);
    hand(o, HAND_R, -0.27, 1.385 - cos(a) * 0.5, sin(-a) * 0.5 * end + 0.05, 0, 0.6, -0.5);
    towards(o, HAND_L, go * end * (1 - over), 0.24, 1.8, 0.22, 0, 1, 0.1);
    o[HIP + 1] = -0.03 - over * end * 0.05; o[HIP + 2] = go * 0.18 * end; o[HIP + 3] = over * end * 0.3; o[CHEST] = over * end * 0.35 - go * (1 - over) * 0.15; o[CHEST + 2] = (0.4 * go - over) * end * 0.6;
    o[FOOT_L + 2] = go * end * 0.42; o[FOOT_R + 2] = -0.1 * go * end; o[FOOT_R + 3] = go * end * 0.6; o[FOOT_R + 1] = go * end * 0.05; o[NECK] = -o[CHEST] * 0.7;
  },
  bat(o, t) {
    const c = frac(t * 0.24), back = smooth(0.42, 0.52, c), hit = smooth(0.545, 0.6, c), end = 1 - smooth(0.75, 0.95, c), tap = (1 - back) * abs(sin(t * 3.4)) * 0.05;
    const s = (hit * 1.5 - back * 0.8) * end;
    hand(o, HAND_R, -0.1 - s * 0.24, 0.93 + abs(s) * 0.28 + tap, 0.33 + s * 0.08, 0, 0.9, -0.1); hand(o, HAND_L, -0.02 - s * 0.24, 1.03 + abs(s) * 0.28 + tap, 0.32 + s * 0.08, 0, 0.9, -0.1);
    o[HIP + 1] = -0.09; o[HIP + 3] = 0.22; o[CHEST] = 0.22; o[CHEST + 2] = -s * 0.4; o[NECK] = -0.3; o[NECK + 2] = -0.9 + s * 0.3;
    o[FOOT_R] = -0.14; o[FOOT_L] = 0.14; o[FOOT_R + 2] = -hit * end * 0.16; o[HIP] = -hit * end * 0.07;
  },
  walk: (o, t, p) => gait(o, p, 1.36, 0.6, 0),
  run: (o, t, p) => gait(o, p, 2.5, 0.38, 1),
};

/**
 * One step after another, by distance covered, so that a foot on the ground
 * stays there. `p.dist` is how far they have come, `p.floor(ahead)` the height
 * of the ground that far in front of them, for stairs.
 */
function gait(o, p, stride, stance, fast) {
  const long = p.stride || stride, c = frac(p.dist / (long * p.scale) + (p.seed && !p.floor ? p.seed : 0)), w = c * TAU;
  const lift = mix(0.075, 0.24, fast) * (p.floor ? 1.7 : 1);
  for (const [f, off, s] of [[FOOT_R, 0, -1], [FOOT_L, 0.5, 1]]) {
    const u = frac(c + off), reach = long * stance * 0.5;
    if (u < stance) {
      const k = u / stance, heel = smooth(0.62, 1, k);
      o[f + 2] = mix(reach, -reach, k); o[f + 1] = heel * 0.075; o[f + 3] = heel * 0.62 - (1 - smooth(0, 0.16, k)) * 0.22 * (1 - fast);
      if (p.floor) o[f + 1] += p.floor(o[f + 2] * p.scale) / p.scale;
    } else {
      const k = (u - stance) / (1 - stance), e = k * k * (3 - 2 * k), up = sin(PI * Math.pow(k, 0.8));
      o[f + 2] = mix(-reach, reach, e); o[f + 1] = up * lift + (1 - k) * (1 - k) * 0.075; o[f + 3] = mix(0.62, -0.22 * (1 - fast), smooth(0, 0.75, k)) + up * fast * 0.5;
      if (p.floor) o[f + 1] += mix(p.floor(-reach * p.scale), p.floor(reach * p.scale), smooth(0, 0.55, k)) / p.scale;
    }
    o[f] = -s * 0.03;
  }
  o[HIP] = sin(w + 0.9) * -0.022 * (1 - fast * 0.5);
  o[HIP + 1] = (fast ? -0.085 + 0.055 * sin(w * 2 + 0.4) : -0.034 - 0.017 * cos(w * 2 - 0.3)) - (p.floor ? 0.04 : 0);
  o[HIP + 3] = mix(0.03, 0.16, fast) + (p.floor ? 0.1 : 0); o[HIP + 4] = sin(w + 0.9) * 0.035; o[HIP + 5] = -cos(w) * mix(0.1, 0.16, fast);
  o[CHEST] = mix(0.03, 0.08, fast); o[CHEST + 1] = -sin(w + 0.9) * 0.04; o[CHEST + 2] = cos(w) * mix(0.2, 0.34, fast);
  o[NECK] = -mix(0.03, 0.15, fast); o[NECK + 2] = -cos(w) * 0.09;
  for (const [h, s] of [[HAND_R, 1], [HAND_L, -1]]) {
    const a = -cos(w) * s, x = (h === HAND_R ? -1 : 1);
    if (fast) hand(o, h, x * (0.22 - a * 0.07), 1.12 + a * 0.13, 0.12 + a * 0.19, 0, 0.6, -0.9, -0.2);
    else hand(o, h, x * 0.265, 0.87 + abs(a) * 0.022 + max(0, a) * 0.03, 0.05 + a * 0.2, 0, 0.45, -0.75);
  }
  if (p.load === "phone") { hand(o, HAND_R, -0.1, 1.19, 0.27, 0, 0.4, -0.3, -0.2, -1.35); o[NECK] = 0.36; }
}
/** What someone carries keeps one hand busy, whatever else they do. */
export function bear(o, load) {
  if (load === "head") hand(o, HAND_R, -0.15, 1.9, 0.02, 0, 1, 0.1);
  else if (load === "umbrella") hand(o, HAND_R, -0.13, 1.22, 0.2, 0, 0.6, -0.4);
}

/* ---- From a pose to sixteen bones ---- */

const P = Object.values(BONES);
const Rh = new Float64Array(9), Rc = new Float64Array(9), Rn = new Float64Array(9), Ra = new Float64Array(9), Rb = new Float64Array(9), Rt = new Float64Array(9), Ru = new Float64Array(9);
/** Turn, then lean, then roll. */
function turned(m, turn, lean, roll) {
  const cy = cos(turn), sy = sin(turn), cx = cos(lean), sx = sin(lean), cz = cos(roll), sz = sin(roll);
  m[0] = cy * cz + sy * sx * sz; m[1] = -cy * sz + sy * sx * cz; m[2] = sy * cx;
  m[3] = cx * sz; m[4] = cx * cz; m[5] = -sx;
  m[6] = -sy * cz + cy * sx * sz; m[7] = sy * sz + cy * sx * cz; m[8] = cy * cx;
}
function times(m, a, b) {
  for (let r = 0; r < 9; r += 3) for (let c = 0; c < 3; c++) m[r + c] = a[r] * b[c] + a[r + 1] * b[3 + c] + a[r + 2] * b[6 + c];
}
/** Where a point on one bone is, once that bone sits at (x, y, z). */
const X = (m, p, q, x) => x + m[0] * (p[0] - q[0]) + m[1] * (p[1] - q[1]) + m[2] * (p[2] - q[2]);
const Y = (m, p, q, y) => y + m[3] * (p[0] - q[0]) + m[4] * (p[1] - q[1]) + m[5] * (p[2] - q[2]);
const Z = (m, p, q, z) => z + m[6] * (p[0] - q[0]) + m[7] * (p[1] - q[1]) + m[8] * (p[2] - q[2]);

const mid = [0, 0, 0], end = [0, 0, 0];
/**
 * Two bones from a to c, with the joint between them pushed towards the pole.
 * Fills Ra and Rb with how they are turned, and mid and end with where they go.
 */
function joint(ax, ay, az, cx, cy, cz, l1, l2, px, py, pz, knee) {
  let nx = cx - ax, ny = cy - ay, nz = cz - az;
  const d = sqrt(nx * nx + ny * ny + nz * nz) || 1e-5, l = clamp(d, abs(l1 - l2) + 0.002, l1 + l2 - 0.0008);
  nx /= d; ny /= d; nz /= d;
  const along = px * nx + py * ny + pz * nz;
  px -= nx * along; py -= ny * along; pz -= nz * along;
  const q = sqrt(px * px + py * py + pz * pz) || 1e-5;
  px /= q; py /= q; pz /= q;
  const ca = clamp((l1 * l1 + l * l - l2 * l2) / (2 * l1 * l), -1, 1), sa = sqrt(1 - ca * ca);
  mid[0] = ax + (nx * ca + px * sa) * l1; mid[1] = ay + (ny * ca + py * sa) * l1; mid[2] = az + (nz * ca + pz * sa) * l1;
  end[0] = ax + nx * l; end[1] = ay + ny * l; end[2] = az + nz * l;
  // the hinge is square to both; knees and elbows fold opposite ways
  const k = knee ? -1 : 1, hx = (ny * pz - nz * py) * k, hy = (nz * px - nx * pz) * k, hz = (nx * py - ny * px) * k;
  for (const [m, ux, uy, uz, len] of [[Ra, ax - mid[0], ay - mid[1], az - mid[2], l1], [Rb, mid[0] - end[0], mid[1] - end[1], mid[2] - end[2], l2]]) {
    const x = ux / len, y = uy / len, z = uz / len;
    m[0] = hx; m[3] = hy; m[6] = hz; m[1] = x; m[4] = y; m[7] = z;
    m[2] = hy * z - hz * y; m[5] = hz * x - hx * z; m[8] = hx * y - hy * x;
  }
}

const UPPER = BONES.armR[1] - BONES.foreR[1], FORE = BONES.foreR[1] - BONES.handR[1], THIGH = BONES.thighR[1] - BONES.shinR[1], SHIN = BONES.shinR[1] - BONES.footR[1];
/** Where the hands and the top of the head ended up, in the world, for whatever they hold. */
export const hands = [[0, 0, 0], [0, 0, 0]], crown = [0, 0, 0];

/**
 * Writes one person's bones into `out` from `at` on.
 * root is where they stand: nine numbers of turn and size, then x, y and z.
 */
export function standUp(o, p, root, out, at) {
  const { head = 1, wide = 1, skirt = 0 } = p.build;
  const put = (b, m, x, y, z, sx = 1, sy = sx, sz = sx) => {
    const q = P[b];
    const a0 = m[0] * sx, a1 = m[1] * sy, a2 = m[2] * sz, a3 = m[3] * sx, a4 = m[4] * sy, a5 = m[5] * sz, a6 = m[6] * sx, a7 = m[7] * sy, a8 = m[8] * sz;
    const tx = x - (a0 * q[0] + a1 * q[1] + a2 * q[2]), ty = y - (a3 * q[0] + a4 * q[1] + a5 * q[2]), tz = z - (a6 * q[0] + a7 * q[1] + a8 * q[2]);
    for (let r = 0; r < 3; r++) {
      const i = at + b * 12 + r * 4, u = root[r * 3], v = root[r * 3 + 1], w = root[r * 3 + 2];
      out[i] = u * a0 + v * a3 + w * a6; out[i + 1] = u * a1 + v * a4 + w * a7; out[i + 2] = u * a2 + v * a5 + w * a8; out[i + 3] = u * tx + v * ty + w * tz + root[9 + r];
    }
  };

  // hips, chest, head
  const hx = o[HIP], hy = BONES.hips[1] + o[HIP + 1], hz = o[HIP + 2];
  turned(Rh, o[HIP + 5], o[HIP + 3], o[HIP + 4]);
  put(B.hips, Rh, hx, hy, hz, wide, 1, wide);
  turned(Rt, o[CHEST + 2], o[CHEST], o[CHEST + 1]);
  times(Rc, Rh, Rt);
  const cx = X(Rh, BONES.chest, BONES.hips, hx), cy = Y(Rh, BONES.chest, BONES.hips, hy), cz = Z(Rh, BONES.chest, BONES.hips, hz);
  put(B.chest, Rc, cx, cy, cz, wide, 1, wide);
  turned(Rt, o[NECK + 2], o[NECK], o[NECK + 1]);
  times(Rn, Rc, Rt);
  const nx = X(Rc, BONES.head, BONES.chest, cx), ny = Y(Rc, BONES.head, BONES.chest, cy), nz = Z(Rc, BONES.head, BONES.chest, cz), top = 0.38 * head;
  put(B.head, Rn, nx, ny, nz, head);
  for (let r = 0; r < 3; r++) crown[r] = root[r * 3] * (nx + Rn[1] * top) + root[r * 3 + 1] * (ny + Rn[4] * top) + root[r * 3 + 2] * (nz + Rn[7] * top) + root[9 + r];

  // arms
  for (let k = 0; k < 2; k++) {
    const s = k ? 1 : -1, h = k ? HAND_L : HAND_R, arm = k ? B.armL : B.armR, shoulder = P[arm], fixed = o[h + 3];
    const sx = X(Rc, shoulder, BONES.chest, cx), sy = Y(Rc, shoulder, BONES.chest, cy), sz = Z(Rc, shoulder, BONES.chest, cz);
    const w = [o[h], o[h + 1], o[h + 2]];
    const tx = mix(X(Rc, w, BONES.chest, cx), w[0], fixed), ty = mix(Y(Rc, w, BONES.chest, cy), w[1], fixed), tz = mix(Z(Rc, w, BONES.chest, cz), w[2], fixed);
    const e = [o[h + 4] * s, -0.25, o[h + 5]];
    joint(sx, sy, sz, tx, ty, tz, UPPER, FORE, Rc[0] * e[0] + Rc[1] * e[1] + Rc[2] * e[2], Rc[3] * e[0] + Rc[4] * e[1] + Rc[5] * e[2], Rc[6] * e[0] + Rc[7] * e[1] + Rc[8] * e[2], false);
    put(arm, Ra, sx, sy, sz);
    put(arm + 1, Rb, mid[0], mid[1], mid[2]);
    turned(Rt, o[h + 7], o[h + 6], 0);
    times(Ru, Rb, Rt);
    put(arm + 2, Ru, end[0], end[1], end[2]);
    const gx = end[0] - Ru[1] * 0.07, gy = end[1] - Ru[4] * 0.07, gz = end[2] - Ru[7] * 0.07;
    for (let r = 0; r < 3; r++) hands[k][r] = root[r * 3] * gx + root[r * 3 + 1] * gy + root[r * 3 + 2] * gz + root[9 + r];
  }

  // legs, and where a skirt hangs
  let kx = 0, kz = 0, ax = 0, az = 0, near = 0, far = 0;
  const st = sin(o[HIP + 5]), ct = cos(o[HIP + 5]);
  for (let k = 0; k < 2; k++) {
    const s = k ? 1 : -1, f = k ? FOOT_L : FOOT_R, thigh = k ? B.thighL : B.thighR, hip = P[thigh];
    joint(
      X(Rh, hip, BONES.hips, hx), Y(Rh, hip, BONES.hips, hy), Z(Rh, hip, BONES.hips, hz),
      s * 0.105 + o[f], BONES.footR[1] + o[f + 1], o[f + 2], THIGH, SHIN, s * 0.12 * ct + st, 0, ct - s * 0.12 * st, true
    );
    put(thigh, Ra, X(Rh, hip, BONES.hips, hx), Y(Rh, hip, BONES.hips, hy), Z(Rh, hip, BONES.hips, hz));
    put(thigh + 1, Rb, mid[0], mid[1], mid[2]);
    turned(Rt, s * 0.14 + o[HIP + 5] * 0.4, o[f + 3], 0);
    put(thigh + 2, Rt, end[0], end[1], end[2]);
    kx += mid[0] / 2; kz += mid[2] / 2; ax += end[0] / 2; az += end[2] / 2;
    near = k ? near - mid[2] : mid[2]; far = k ? far - end[2] : end[2];
  }
  if (skirt) {
    const k = clamp((skirt - 0.4) / 0.42), ex = mix(kx, ax, k), ez = mix(kz, az, k), gap = mix(abs(near), abs(far), k);
    const y = hy - skirt * mix(1, cos(min(1.2, abs(o[HIP + 3]))), 0.2), deep = max(1, (gap / 2 + 0.12) / 0.2), long = BONES.hips[1] - 0.08;
    Rt[0] = Rh[0]; Rt[3] = Rh[3]; Rt[6] = Rh[6];
    Rt[1] = (hx - ex) / long; Rt[4] = (hy - y) / long; Rt[7] = (hz - ez) / long;
    Rt[2] = Rh[2] * deep; Rt[5] = 0; Rt[8] = sign(Rh[8]) * max(0.6, abs(Rh[8])) * deep;
    put(B.skirt, Rt, hx, hy, hz, wide, 1, wide);
  }
}

/** A pose with nothing happening in it, to start from. */
export const relax = (o) => o.set(REST);
export { ROW };
