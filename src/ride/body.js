import * as THREE from "three";
import { rng, smooth } from "./kit";

/**
 * The body everyone shares: one mesh standing with its arms down, facing +z,
 * 1.8 tall. Sixteen bones move it, and what a person wears is switched on or off.
 */

/** The bones, and the point each one turns around. Right is -x, because people face +z. */
export const BONES = {
  hips: [0, 0.93, 0], chest: [0, 1.06, 0], head: [0, 1.47, -0.005],
  armR: [-0.205, 1.385, 0], foreR: [-0.205, 1.095, 0], handR: [-0.205, 0.84, 0],
  armL: [0.205, 1.385, 0], foreL: [0.205, 1.095, 0], handL: [0.205, 0.84, 0],
  thighR: [-0.095, 0.87, 0], shinR: [-0.095, 0.47, 0], footR: [-0.095, 0.085, 0],
  thighL: [0.095, 0.87, 0], shinL: [0.095, 0.47, 0], footL: [0.095, 0.085, 0],
  skirt: [0, 0.93, 0],
};
const B = Object.fromEntries(Object.keys(BONES).map((k, i) => [k, i]));
export const BONE = B;

/** What can have its own colour on each person. */
export const PAINT = ["skin", "shirt", "legs", "shins", "hair", "shoes", "drape", "extra", "arms", "hem"];
const K = Object.fromEntries(PAINT.map((k, i) => [k, i]));
const FIXED = 15, GLOW = 14;

/** What not everybody wears. A person's list of these is kept in the spare corner of their colours. */
export const WEAR = { skirt: 1, pallu: 2, bun: 3, plaits: 4, bag: 5, phone: 6, idcard: 7, towel: 8, cap: 0, cover: 9 };
const ALWAYS = 15;

/** One row of the shared texture: three corners per bone, then the colours, then the light around them. */
export const ROW = { paint: 48, light: 58, width: 59 };

const { PI } = Math;
const HEAD = { y: 1.645, rx: 0.142, ry: 0.178, rz: 0.158 };

/** detail: 0 for people far away, 1 for a crowd, 2 for someone you look at. */
export function bodyGeometry(detail) {
  const pos = [], bone = [], col = [], rand = rng(5), tint = new THREE.Color();
  const near = detail > 0, close = detail > 1;
  const limb = [4, 5, 9][detail];

  // a corner is [x, y, z, bone, second bone, how much of the second]
  const tri = (a, b, c, slot, wear = ALWAYS, color = null) => {
    if (color) tint.set(color); else tint.setScalar(1);
    const j = 1 + (rand() - 0.5) * 0.03;
    for (const v of [a, b, c]) {
      pos.push(v[0], v[1], v[2]);
      bone.push(v[3], v[4] ?? 0, v[5] ?? 0, slot + wear * 16);
      col.push(tint.r * j, tint.g * j, tint.b * j);
    }
  };
  const quad = (a, b, c, d, ...o) => { tri(a, b, c, ...o); tri(a, c, d, ...o); };

  /**
   * A tube through rings of [y, half width, half depth, bone, second bone, share, x, z], top to bottom.
   * `slot` is one paint for all of it, or a list with one for each stretch.
   */
  const tube = (rings, sides, slot, { wear, color, top = false, end = false, boxy = 1, turn = 0 } = {}) => {
    const of = (i) => (Array.isArray(slot) ? slot[Math.min(i, slot.length - 1)] : slot);
    const at = (r, j) => {
      const a = ((j + turn) / sides) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const e = (v) => Math.sign(v) * Math.abs(v) ** boxy;
      return [(r[6] || 0) + e(c) * r[1], r[0], (r[7] || 0) + e(s) * r[2], r[3], r[4], r[5]];
    };
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < sides; j++) {
      const p = at(rings[i], j), q = at(rings[i], j + 1), u = at(rings[i + 1], j), v = at(rings[i + 1], j + 1);
      tri(p, q, u, of(i), wear, color); tri(q, v, u, of(i), wear, color);
    }
    for (const [on, r, flip] of [[top, rings[0], 1], [end, rings[rings.length - 1], 0]]) {
      if (!on) continue;
      const paint = of(flip ? 0 : rings.length);
      const m = [r[6] || 0, r[0], r[7] || 0, r[3], r[4], r[5]];
      for (let j = 0; j < sides; j++) tri(m, at(r, j + flip), at(r, j + 1 - flip), paint, wear, color);
    }
  };
  /** A box around a middle point, on one bone. `lean` shifts the top forwards. */
  const box = (x, y, z, w, h, d, b, slot, wear, color, lean = 0) => {
    const c = (i, j, k) => [x + i * w / 2, y + j * h / 2, z + k * d / 2 + j * lean, b];
    quad(c(-1, -1, 1), c(1, -1, 1), c(1, 1, 1), c(-1, 1, 1), slot, wear, color);
    quad(c(1, -1, -1), c(-1, -1, -1), c(-1, 1, -1), c(1, 1, -1), slot, wear, color);
    quad(c(1, -1, 1), c(1, -1, -1), c(1, 1, -1), c(1, 1, 1), slot, wear, color);
    quad(c(-1, -1, -1), c(-1, -1, 1), c(-1, 1, 1), c(-1, 1, -1), slot, wear, color);
    quad(c(-1, 1, 1), c(1, 1, 1), c(1, 1, -1), c(-1, 1, -1), slot, wear, color);
    quad(c(-1, -1, -1), c(1, -1, -1), c(1, -1, 1), c(-1, -1, 1), slot, wear, color);
  };
  /** A flat strip through points of [x, y, z, half width, bone, second bone, share], seen from both sides. */
  const strip = (pts, slot, wear, color) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const e = (p, s) => [p[0] + p[3] * s, p[1], p[2], p[4], p[5], p[6]];
      const [a, b] = [pts[i], pts[i + 1]];
      quad(e(a, -1), e(b, -1), e(b, 1), e(a, 1), slot, wear, color);
      quad(e(a, 1), e(b, 1), e(b, -1), e(a, -1), slot, wear, color);
    }
  };

  /* The shirt, with a loose hem, and the neck */
  const round = [6, 8, 14][detail];
  tube([
    [1.47, 0.066, 0.064, B.chest], [1.452, 0.142, 0.082, B.chest], [1.408, 0.204, 0.098, B.chest], [1.28, 0.194, 0.122, B.chest],
    [1.15, 0.176, 0.117, B.chest, B.hips, 0.35], [1.04, 0.17, 0.118, B.chest, B.hips, 0.8], [0.93, 0.186, 0.134, B.hips], [0.835, 0.2, 0.154, B.hips],
  ].filter((_, i) => near || i % 2 === 0 || i === 7), round, near ? [K.shirt, K.shirt, K.shirt, K.shirt, K.shirt, K.hem] : [K.shirt, K.shirt, K.hem], { end: true, boxy: 0.86 });
  tube([[1.56, 0.05, 0.052, B.head], [1.5, 0.051, 0.053, B.chest, B.head, 0.5], [1.45, 0.056, 0.056, B.chest]].filter((_, i) => near || i !== 1), near ? limb : 4, K.skin);
  if (close) {
    // collar, buttons and a pocket
    for (const s of [-1, 1]) {
      quad([0, 1.425, 0.105, B.chest], [s * 0.075, 1.425, 0.09, B.chest], [s * 0.082, 1.5, 0.02, B.chest], [s * 0.03, 1.462, 0.074, B.chest], K.shirt);
      quad([s * 0.03, 1.462, 0.074, B.chest], [s * 0.082, 1.5, 0.02, B.chest], [s * 0.075, 1.425, 0.09, B.chest], [0, 1.425, 0.105, B.chest], K.shirt);
    }
    for (const y of [1.36, 1.28, 1.2]) box(0, y, 0.121, 0.013, 0.013, 0.006, B.chest, FIXED, ALWAYS, "#fff3d6");
    box(0.095, 1.29, 0.112, 0.075, 0.075, 0.008, B.chest, K.shirt);
  }

  /* Arms: a short sleeve, then skin (or more sleeve), then a hand with a thumb */
  for (const [s, arm, fore, hand] of [[-1, B.armR, B.foreR, B.handR], [1, B.armL, B.foreL, B.handL]]) {
    const x = s * 0.2, w = s * 0.205;
    if (!near) {
      tube([[1.42, 0.028, 0.036, arm, 0, 0, x], [1.34, 0.056, 0.062, arm, 0, 0, x], [1.225, 0.058, 0.064, arm, 0, 0, w], [1.095, 0.04, 0.043, arm, fore, 0.5, w], [0.84, 0.03, 0.036, fore, hand, 0.4, w], [0.72, 0.016, 0.036, hand, 0, 0, w]], limb, [K.shirt, K.shirt, K.arms, K.arms, K.skin], { end: true });
      continue;
    }
    tube([[1.402, 0.018, 0.024, arm, 0, 0, x], [1.376, 0.046, 0.052, arm, 0, 0, x], [1.31, 0.055, 0.062, arm, 0, 0, w], [1.225, 0.062, 0.069, arm, 0, 0, w]].filter((_, i) => close || i !== 1), limb, K.shirt, { top: true, end: true });
    tube([
      [1.25, 0.045, 0.047, arm, 0, 0, w], [1.14, 0.042, 0.044, arm, fore, 0.15, w], [1.095, 0.041, 0.043, arm, fore, 0.5, w], [1.05, 0.041, 0.044, arm, fore, 0.85, w],
      [0.98, 0.04, 0.043, fore, 0, 0, w], [0.84, 0.028, 0.032, fore, hand, 0.3, w],
    ].filter((_, i) => close || i !== 1 && i !== 4), limb, K.arms);
    tube([[0.85, 0.024, 0.03, hand, 0, 0, w], [0.805, 0.025, 0.045, hand, 0, 0, w, 0.004], [0.755, 0.02, 0.041, hand, 0, 0, w, 0.004], [0.705, 0.012, 0.027, hand, 0, 0, w, 0.002]].filter((_, i) => close || i !== 1), close ? 8 : 5, K.skin, { end: true, boxy: 0.8 });
    tube([[0.835, 0.013, 0.013, hand, 0, 0, w - s * 0.006, 0.036], [0.79, 0.013, 0.013, hand, 0, 0, w - s * 0.012, 0.062], [0.76, 0.008, 0.008, hand, 0, 0, w - s * 0.014, 0.066]].filter((_, i) => close || i !== 1), close ? 6 : 3, K.skin, { end: true });
  }

  /* Legs and shoes */
  for (const [s, thigh, shin, foot] of [[-1, B.thighR, B.shinR, B.footR], [1, B.thighL, B.shinL, B.footL]]) {
    const x = s * 0.095;
    tube([
      [0.92, 0.074, 0.084, B.hips, thigh, 0.45, x], [0.8, 0.083, 0.089, thigh, 0, 0, x], [0.64, 0.077, 0.081, thigh, 0, 0, x],
      [0.52, 0.069, 0.073, thigh, shin, 0.18, x], [0.47, 0.066, 0.07, thigh, shin, 0.5, x], [0.42, 0.063, 0.067, thigh, shin, 0.82, x], [0.3, 0.057, 0.062, shin, 0, 0, x, -0.004], [0.07, 0.05, 0.061, shin, 0, 0, x, 0.004],
    ].filter((_, i) => close || (near ? i !== 2 : i % 2 === 0 && i !== 2 || i === 7)), limb, close ? [K.legs, K.legs, K.legs, K.legs, K.legs, K.shins] : near ? [K.legs, K.legs, K.legs, K.legs, K.shins] : [K.legs, K.shins], { end: true });
    // a shoe, from the heel to the toe: how far along, half width, height
    const slices = [[-0.075, 0.035, 0.1], [0.045, 0.038, 0.098], [0.115, 0.049, 0.062], [0.185, 0.034, 0.036]].filter((_, i) => near || i !== 2).map(([z, w, h]) => [[w, 0], [w * 0.92, h], [-w * 0.92, h], [-w, 0]].map(([dx, y]) => [x + dx, y, z, foot]));
    for (let i = 0; i < slices.length - 1; i++) for (let j = 0; j < 4; j++) {
      const n = (j + 1) % 4;
      if (j < 3 || close) quad(slices[i + 1][j], slices[i][j], slices[i][n], slices[i + 1][n], K.shoes);
    }
    quad(...slices[slices.length - 1], K.shoes); quad(...slices[0].slice().reverse(), K.shoes);
  }

  /* The head: rounder at the back, narrower at the chin */
  const skull = (a, f, grow = 1) => {
    const y = Math.cos(f), r = Math.sin(f), front = Math.sin(a), low = Math.max(0, -y);
    const jaw = 1 - 0.3 * low * low - 0.06 * low;
    return [Math.cos(a) * r * HEAD.rx * grow * jaw, HEAD.y + y * HEAD.ry * grow, 0.012 + front * r * HEAD.rz * grow * (front > 0 ? 1 - 0.1 * low : 1 - 0.32 * low) + low * 0.014, B.head];
  };
  const around = [6, 8, 16][detail], down = [4, 5, 11][detail];
  for (let i = 0; i < down; i++) for (let j = 0; j < around; j++) {
    const [f0, f1] = [i, i + 1].map((k) => (k / down) * Math.PI), [a0, a1] = [j, j + 1].map((k) => ((k + 0.5) / around) * Math.PI * 2);
    const p = skull(a0, f0), q = skull(a1, f0), u = skull(a0, f1), v = skull(a1, f1);
    if (i) tri(p, q, u, K.skin);
    if (i < down - 1) tri(q, v, u, K.skin);
  }
  const face = (x, y) => {
    const v = (y - HEAD.y) / HEAD.ry, low = Math.max(0, -v), w = HEAD.rx * (1 - 0.3 * low * low - 0.06 * low);
    return 0.012 + low * 0.014 + HEAD.rz * (1 - 0.1 * low) * Math.sqrt(Math.max(0, 1 - v * v - (x / w) ** 2));
  };
  const onFace = (x, y, lift) => [x, y, face(x, y) + lift, B.head];
  /** A flat dot on the face. */
  const dot = (x, y, w, h, color, lift, n = close ? 8 : 4) => {
    const m = onFace(x, y, lift), at = (i) => { const a = ((i + (n === 4 ? 0.5 : 0)) / n) * Math.PI * 2, k = n === 4 ? 0.71 : 0.5; return onFace(x + Math.cos(a) * w * k, y + Math.sin(a) * h * k, lift); };
    for (let i = 0; i < n; i++) tri(m, at(i), at(i + 1), FIXED, ALWAYS, color);
  };
  /** A line on the face through points of [x, y], `thick` in the middle. */
  const line = (pts, thick, slot, color, lift = 0.006) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]], t = (k) => thick * (0.35 + 0.65 * Math.sin((k / (pts.length - 1)) * Math.PI));
      quad(onFace(a[0], a[1] - t(i) / 2, lift), onFace(b[0], b[1] - t(i + 1) / 2, lift), onFace(b[0], b[1] + t(i + 1) / 2, lift), onFace(a[0], a[1] + t(i) / 2, lift), slot, ALWAYS, color);
    }
  };
  if (near) {
    const z = face(0, 1.62);
    const tip = [0, 1.606, z + 0.031, B.head], root = [0, 1.665, face(0, 1.665), B.head], l = [-0.023, 1.597, face(0.023, 1.597) - 0.004, B.head], r = [0.023, 1.597, face(0.023, 1.597) - 0.004, B.head];
    tri(l, tip, root, K.skin); tri(tip, r, root, K.skin); tri(l, r, tip, K.skin);
    for (const s of [-1, 1]) {
      box(s * 0.146, 1.638, 0.0, 0.022, 0.06, 0.04, B.head, K.skin);
      dot(s * 0.054, 1.653, close ? 0.031 : 0.03, close ? 0.044 : 0.038, "#1b1110", 0.005);
      if (!close) continue;
      dot(s * 0.054 + 0.006, 1.663, 0.009, 0.011, "#fffaf0", 0.008);
      line([[s * 0.026, 1.7], [s * 0.05, 1.712], [s * 0.074, 1.709], [s * 0.09, 1.696]].sort((p, q) => p[0] - q[0]), 0.013, K.hair, null);
    }
    if (close) line([[-0.046, 1.568], [-0.028, 1.556], [0, 1.551], [0.028, 1.556], [0.046, 1.568]], 0.011, FIXED, "#5c1f1a");
  }

  /* Hair: fuller on top, short at the sides, combed over to one side */
  const rim = (a) => { const s = Math.sin(a), lock = Math.sin((a * around) / 2); return s > 0.2 ? 0.96 + (1 - s) * 0.66 + Math.cos(a) * s * 0.24 + lock * s * 0.07 : 1.49 + (0.2 - s) * 0.5 + lock * 0.02; };
  const hd = [2, 3, 6][detail];
  const lock = (a, f) => {
    const side = smooth(0.75, 1.35, f), v = skull(a, f, 1.115 - side * 0.055), up = Math.max(0, Math.sin(a)) * Math.sin(Math.min(1, f / 1.05) * Math.PI);
    v[1] += 0.01 + up * (0.026 - Math.cos(a) * 0.018); v[2] += -0.006 + up * 0.02; v[0] -= up * 0.008;
    return v;
  };
  for (let j = 0; j < around; j++) {
    const [a0, a1] = [j, j + 1].map((k) => ((k + 0.5) / around) * Math.PI * 2);
    for (let i = 0; i < hd; i++) {
      const p = lock(a0, (rim(a0) * i) / hd), q = lock(a1, (rim(a1) * i) / hd), u = lock(a0, (rim(a0) * (i + 1)) / hd), v = lock(a1, (rim(a1) * (i + 1)) / hd);
      if (i) tri(p, q, u, K.hair);
      tri(q, v, u, K.hair);
    }
    const u = lock(a0, rim(a0)), v = lock(a1, rim(a1));
    quad(u, v, skull(a1, rim(a1) + 0.05, 0.97), skull(a0, rim(a0) + 0.05, 0.97), K.hair);
  }
  tube([[1.75, 0.03, 0.03, B.head, 0, 0, 0, -0.175], [1.715, 0.062, 0.058, B.head, 0, 0, 0, -0.195], [1.66, 0.066, 0.06, B.head, 0, 0, 0, -0.195], [1.625, 0.03, 0.03, B.head, 0, 0, 0, -0.175]].filter((_, i) => near || i !== 2), close ? 9 : near ? 6 : 4, K.hair, { wear: WEAR.bun, top: true, end: true });
  for (const s of [-1, 1]) {
    tube([[1.66, 0.026, 0.026, B.head, 0, 0, s * 0.14, -0.05], [1.5, 0.03, 0.028, B.head, B.chest, 0.5, s * 0.165, -0.03], [1.33, 0.022, 0.02, B.chest, 0, 0, s * 0.155, 0.055]], near ? 5 : 3, K.hair, { wear: WEAR.plaits });
    if (near) box(s * 0.155, 1.325, 0.06, 0.055, 0.04, 0.045, B.chest, FIXED, WEAR.plaits, "#e8413a");
  }

  /* A skirt. How long it is, and how it follows the legs, is up to its bone. */
  tube([
    [0.97, 0.168, 0.118, B.hips], [0.91, 0.178, 0.128, B.hips, B.skirt, 0.25], [0.8, 0.193, 0.146, B.hips, B.skirt, 0.85], [0.58, 0.218, 0.184, B.skirt], [0.33, 0.236, 0.206, B.skirt], [0.08, 0.252, 0.224, B.skirt],
  ].filter((_, i) => close || (near ? i !== 3 : i % 2 === 1)), [6, 9, 16][detail], K.drape, { wear: WEAR.skirt, end: true });
  // the end of a saree: across the front, over the left shoulder, down the back
  const T = B.chest, H = B.hips;
  strip([[-0.13, 0.95, 0.118, 0.06, H], [-0.08, 1.06, 0.136, 0.085, T, H, 0.6], [-0.01, 1.2, 0.142, 0.09, T], [0.07, 1.34, 0.134, 0.082, T], [0.125, 1.445, 0.085, 0.07, T], [0.135, 1.478, 0.0, 0.07, T], [0.13, 1.44, -0.1, 0.08, T], [0.12, 1.2, -0.146, 0.1, T], [0.11, 0.86, -0.17, 0.12, H]].filter((_, i) => near || i % 2 === 0), K.drape, WEAR.pallu);

  /* Things to carry */
  box(0, 1.2, -0.205, 0.3, 0.4, 0.15, B.chest, K.extra, WEAR.bag);
  if (near) {
    box(0, 1.12, -0.295, 0.22, 0.17, 0.05, B.chest, K.extra, WEAR.bag);
    for (const s of [-1, 1]) strip([[s * 0.115, 1.05, 0.118, 0.018, T], [s * 0.12, 1.27, 0.136, 0.018, T], [s * 0.115, 1.42, 0.108, 0.018, T], [s * 0.11, 1.468, 0.01, 0.018, T], [s * 0.11, 1.4, -0.13, 0.018, T]], K.extra, WEAR.bag);
    // an identity card on a ribbon, which every student in the city wears
    for (const s of [-1, 1]) strip([[s * 0.056, 1.47, 0.05, 0.008, T], [s * 0.048, 1.37, 0.128, 0.008, T], [s * 0.005, 1.2, 0.132, 0.008, T]], K.extra, WEAR.idcard);
    box(0, 1.155, 0.136, 0.062, 0.088, 0.006, T, FIXED, WEAR.idcard, "#fff7ea");
    box(0, 1.168, 0.14, 0.03, 0.034, 0.004, T, FIXED, WEAR.idcard, "#5b7fa8");
  }
  strip([[0.13, 1.17, 0.132, 0.055, T], [0.13, 1.36, 0.128, 0.055, T], [0.13, 1.47, 0.03, 0.055, T], [0.13, 1.44, -0.1, 0.055, T], [0.13, 1.1, -0.142, 0.055, T]], K.extra, WEAR.towel);
  // the woven shell people in the hills wear in the rain, from over the head to the hips
  const shell = (i, y, r, z, b) => { const a = PI * (0.06 + (i / 5) * 0.88) + PI; return [Math.cos(a) * r, y, z + Math.sin(a) * r * 0.85, b]; };
  const rows = [[1.96, 0.05, -0.03, B.head], [1.8, 0.25, -0.02, B.head], [1.45, 0.33, -0.03, B.chest], [0.86, 0.36, -0.02, B.chest]];
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < 5; j++) {
    const [y0, r0, z0, b0] = rows[i], [y1, r1, z1, b1] = rows[i + 1], c = [shell(j, y0, r0, z0, b0), shell(j + 1, y0, r0, z0, b0), shell(j + 1, y1, r1, z1, b1), shell(j, y1, r1, z1, b1)];
    quad(...c, K.extra, WEAR.cover); quad(...c.reverse(), K.extra, WEAR.cover);
  }
  const hx = -0.205 + 0.03;
  box(hx, 0.775, 0.012, 0.012, 0.15, 0.074, B.handR, FIXED, WEAR.phone, "#17131c");
  if (near) quad([hx + 0.007, 0.707, 0.044, B.handR], [hx + 0.007, 0.707, -0.02, B.handR], [hx + 0.007, 0.843, -0.02, B.handR], [hx + 0.007, 0.843, 0.044, B.handR], GLOW, WEAR.phone, "#bfeaff");
  // the cap you throw in the air at the end of college
  tube([[1.845, 0.13, 0.145, B.head, 0, 0, 0, -0.01], [1.75, 0.152, 0.17, B.head, 0, 0, 0, -0.01]], near ? 9 : 5, FIXED, { wear: WEAR.cap, color: "#1c1a2b" });
  box(0, 1.855, -0.01, 0.33, 0.016, 0.33, B.head, FIXED, WEAR.cap, "#1c1a2b");
  if (near) strip([[0, 1.868, -0.01, 0.006, B.head], [0.15, 1.868, 0.06, 0.006, B.head], [0.168, 1.85, 0.07, 0.006, B.head], [0.168, 1.76, 0.07, 0.012, B.head]], FIXED, WEAR.cap, "#ffc21f");

  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aBone", new THREE.Float32BufferAttribute(bone, 4));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Teaches a material to stand people up from their row in the texture. */
function pose(m, rows, first, painted) {
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    before?.call(m, s, r);
    Object.assign(s.uniforms, { uCast: { value: rows }, uFirst: first });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>
        uniform highp sampler2D uCast; uniform int uFirst; attribute vec4 aBone;${painted ? " varying float vShine; varying vec2 vLight;" : ""}
        vec4 cell(int x){ return texelFetch(uCast, ivec2(x, uFirst + gl_InstanceID), 0); }
        vec3 onBone(float b, vec4 p){ int i = int(b + .5) * 3; return vec3(dot(cell(i), p), dot(cell(i + 1), p), dot(cell(i + 2), p)); }`)
      .replace("#include <begin_vertex>", `
        vec3 transformed = onBone(aBone.x, vec4(position, 1.));
        if (aBone.z > 0.) transformed = mix(transformed, onBone(aBone.y, vec4(position, 1.)), aBone.z);
        // what this person doesn't wear shrinks to nothing
        int worn = int(aBone.w + .5) / 16;
        if (worn < 15 && cell(${ROW.paint} + worn).a < .5) transformed = vec3(0., -900., 0.);`);
    if (!painted) return;
    s.vertexShader = s.vertexShader
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal = onBone(aBone.x, vec4(normal, 0.));")
      .replace("#include <color_vertex>", `#include <color_vertex>
        int part = int(aBone.w + .5) % 16;
        if (part < 14) vColor *= cell(${ROW.paint} + part).rgb;
        vShine = part == 14 ? 1. : 0.;
        vLight = cell(${ROW.light}).rg;`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vShine; varying vec2 vLight;")
      .replace("#include <opaque_fragment>", "outgoingLight = mix(outgoingLight + diffuseColor.rgb * (uNight * vLight.x + vLight.y), diffuseColor.rgb, vShine);\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => `cast-${painted}`;
  return m;
}

/** One mesh for everybody at one level of detail. `first` is where its rows start. The plainest body casts the shadows. */
export function bodyMesh(detail, mats, rows, shadow) {
  const first = { value: 0 }, g = bodyGeometry(detail), n = g.attributes.position.count;
  if (shadow && detail) {
    const plain = bodyGeometry(0), more = plain.attributes.position.count;
    for (const [name, a] of Object.entries(g.attributes)) {
      const all = new Float32Array((n + more) * a.itemSize);
      all.set(a.array); all.set(plain.attributes[name].array, n * a.itemSize);
      g.setAttribute(name, new THREE.BufferAttribute(all, a.itemSize));
    }
    g.setDrawRange(0, n);
  }
  const m = new THREE.Mesh(g, pose(mats.patch(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })), rows, first, true));
  m.customDepthMaterial = pose(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), rows, first, false);
  m.frustumCulled = false;
  m.castShadow = shadow;
  m.receiveShadow = true;
  if (g.drawRange.start === 0 && Number.isFinite(g.drawRange.count)) {
    m.onBeforeShadow = () => g.setDrawRange(n, Infinity);
    m.onAfterShadow = () => g.setDrawRange(0, n);
  }
  return { mesh: m, first };
}
