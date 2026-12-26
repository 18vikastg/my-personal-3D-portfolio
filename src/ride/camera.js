import * as THREE from "three";
import { beside, clamp, mix, smooth } from "./kit";

/**
 * The shot list. One entry per beat of the page:
 *   s     where the bus is
 *   cam   where the camera is: [along the road, height, sideways]
 *   look  what it looks at, in the same terms
 *   side  where the subject sits, -1 left to 1 right, so the words get the other half
 *   mood  the light
 *   tall  the same shot for a phone held upright, where the words sit below
 * "along" counts from the start of the road, or from the bus where `ride` is true.
 */
const shots = [
  /* 0 Start   */ { s: 57, cam: [67, 9.4, 29], look: [63.5, 7.4, -20], fov: 42, side: 0.62, mood: "monsoon", tall: { s: 61, cam: [66, 9.4, 29], look: [62.5, 7.4, -20] } },
  /* 1 Home    */ { s: 98, cam: [121, 7.6, 15], look: [114.5, 2.9, -14], fov: 42, side: 0.8, mood: "clearing", tall: { cam: [118.5, 7, 21], look: [118.6, 3.2, -14] } },
  /* 2 Phones  */ { s: 106, cam: [123.2, 2.5, -7.2], look: [121.4, 1.9, -14.4], fov: 40, side: -0.85, mood: "clearing", tall: { cam: [122.6, 2.5, -6.4], look: [121.9, 1.9, -14.4] } },
  /* 3 School  */ { s: 181, cam: [203.5, 5, 9.5], look: [197.5, 3.7, -16], fov: 44, side: 0.8, mood: "clearing", tall: { cam: [198, 5.2, 13], look: [196.2, 3.4, -16] } },
  /* 4 Highway */ { s: 352, cam: [369, 3.2, 15], look: [349, 7.2, -16], fov: 48, side: 0.8, mood: "noon", tall: { cam: [364, 3.4, 19], look: [351, 5.6, -10] } },
  /* 5 Street  */ { s: 457, cam: [467, 6.6, 16], look: [488, 4.8, -13], fov: 46, side: 0.55, mood: "dusk", tall: { cam: [471, 5.6, 16.5], look: [474.9, 4.3, -12] } },
  /* 6 Stall   */ { s: 604, cam: [587.5, 3.6, 3.4], look: [581.5, 3.1, -12], fov: 40, side: -0.8, mood: "dusk", tall: { cam: [584.6, 3.6, 11.5], look: [582.6, 3.5, -12] } },
  /* 7 Plant   */ { s: 688, cam: [681, 8, 16], look: [698, 5.4, -22], fov: 48, side: 0.75, mood: "blue", tall: { cam: [700, 7, 23], look: [702.4, 8.6, -20] } },
  /* 8 Gate    */ { s: 729, cam: [714.4, 4.9, -3], look: [707.6, 2.7, -17], fov: 40, side: -0.75, mood: "blue", tall: { cam: [711.6, 4.4, 0], look: [708.7, 1.9, -17] } },
  /* 9 Award   */ { s: 794, cam: [797, 5, 24], look: [787, 12.6, -20], fov: 50, side: 0.8, mood: "night", tall: { s: 789, cam: [790, 5, 33], look: [786.4, 12.6, -20] } },
  /* 10 Talkies */ { s: 838, cam: [848, 4.6, 24], look: [854, 8, -12], fov: 48, side: 0.7, mood: "night", tall: { cam: [854, 4.6, 29], look: [856, 8.4, -12] } },
  /* 11 Film   */ { s: 850, cam: [856, 4.6, -27], look: [856, 6.2, -53], fov: 46, side: 0, mood: "hall", tall: { cam: [856, 4.8, -14], look: [856, 5.6, -53] } },
  /* 12 Next   */ { s: 1034, cam: [-19, 5.2, 0.6], look: [14, 6.6, -0.4], fov: 46, side: 0.72, mood: "dawn", ride: true, tall: { cam: [-21, 5.2, 1], look: [14, 6.2, 0] } },
];

// From here on, "along" always counts from the bus
const fromBus = (k) => ({ ...k, cam: k.ride ? k.cam : [k.cam[0] - k.s, k.cam[1], k.cam[2]], look: k.ride ? k.look : [k.look[0] - k.s, k.look[1], k.look[2]] });
const WIDE = shots.map(fromBus), TALL = shots.map((k) => fromBus({ ...k, ...k.tall }));

/** Smooth without overshoot, so the bus never rolls backwards. */
function mono(list, get, i, t) {
  const n = list.length, P = (k) => get(list[clamp(k, 0, n - 1)]);
  const d0 = P(i) - P(i - 1), d1 = P(i + 1) - P(i), d2 = P(i + 2) - P(i + 1);
  const m = (a, b) => (a * b <= 0 ? 0 : (2 * a * b) / (a + b));
  const m0 = m(d0, d1), m1 = m(d1, d2), t2 = t * t, t3 = t2 * t;
  return P(i) * (2 * t3 - 3 * t2 + 1) + m0 * (t3 - 2 * t2 + t) + P(i + 1) * (-2 * t3 + 3 * t2) + m1 * (t3 - t2);
}

/** The first stretch, from 0 to 1: into the phone, then the picture sharpens step by step. */
const DIVE = 0.4;
const SHARPEN = [[0.47, 1, 0], [0.54, 1.5, 0.55], [0.61, 2.2, 1], [0.69, 4.2, 1.7]];

/**
 * Fills `out` with the shot at a point on the ride.
 *   dive  0 to 1 while the camera goes into the phone, otherwise -1
 *   dots  how coarse the picture is just after that, otherwise null
 *   ease  how much of the room for the words to keep
 */
export function shotAt(beat, out, tall = false) {
  const list = tall ? TALL : WIDE;
  const b = clamp(beat, 0, list.length - 1);
  const i = Math.min(Math.floor(b), list.length - 2), t = b - i, A = list[i], B = list[i + 1];
  Object.assign(out, { a: A.mood, b: B.mood, t: smooth(0.12, 0.88, t), fade: 0, dive: -1, dots: null, ease: 1, inside: false });

  /** Goes straight from one place to another, each given as [along, height, sideways]. */
  const line = (to, p, q, k) => beside(mix(p[0], q[0], k), mix(p[2], q[2], k), mix(p[1], q[1], k), to);
  const world = (shot, p) => [shot.s + p[0], p[1], p[2]];

  if (i === 0) {
    // hold the wide view of the village until the camera is through the glass
    const k = smooth(DIVE + 0.1, 1, t);
    line(out.cam, world(A, A.cam), world(B, B.cam), k);
    line(out.look, world(A, A.look), world(B, B.look), k);
    out.s = mix(A.s, B.s, k);
    out.fov = mix(A.fov, B.fov, k);
    out.t = smooth(0.62, 1, t);
    if (t < DIVE) { out.dive = t / DIVE; out.side = A.side; out.ease = 1 - smooth(0.05, 0.5, out.dive); }
    else {
      const step = SHARPEN.find(([end]) => t < end);
      out.dots = step ? { zoom: step[1], tone: step[2] } : null;
      out.side = B.side; out.ease = smooth(0.7, 1, t);
    }
    return out;
  }
  const s = mono(list, (k) => k.s, i, t);
  out.s = s;
  out.fov = mono(list, (k) => k.fov, i, t);
  out.side = mono(list, (k) => k.side, i, t);

  if (i === 10) {
    // Through the doors: line up with the entrance first, walk in low enough for the canopy, then look up
    const a = smooth(0, 0.42, t), z = smooth(0.12, 1, t), up = smooth(0.84, 1, t), p = world(A, A.cam), q = world(B, B.cam), u = world(A, A.look), v = world(B, B.look);
    beside(mix(p[0], q[0], a), mix(p[2], q[2], z), mix(mix(p[1], 4, a), q[1], up), out.cam);
    beside(mix(u[0], v[0], a), mix(u[2], v[2], smooth(0, 0.6, t)), mix(mix(u[1], 5.6, a), v[1], up), out.look);
    out.t = smooth(0.3, 0.75, t);
    out.inside = t > 0.55;
    return out;
  }
  if (i === 11) {
    // Into the screen, and out on the other side it is morning
    const cut = 0.46, p = world(A, A.cam), q = world(A, A.look);
    out.fade = t < cut ? smooth(0.2, cut - 0.03, t) : 1 - smooth(cut + 0.02, 0.72, t);
    out.t = 0;
    if (t < cut) {
      const k = smooth(0, cut, t);
      line(out.cam, p, [q[0], 6.4, -50.5], k);
      line(out.look, q, [q[0], 6.5, -53.7], k);
      out.s = A.s; out.fov = A.fov; out.side = 0; out.b = "hall"; out.inside = true;
      return out;
    }
    const k = smooth(cut, 1, t);
    out.s = mix(B.s - 59, B.s, k);
    line(out.cam, [out.s - 34, 11, 0.2], [out.s + B.cam[0], B.cam[1], B.cam[2]], k);
    line(out.look, [out.s + 14, 5, -0.4], [out.s + B.look[0], B.look[1], B.look[2]], k);
    out.fov = B.fov; out.side = mix(0, B.side, smooth(0.6, 1, t)); out.a = "dawn";
    return out;
  }

  const at = (f) => [0, 1, 2].map((j) => mono(list, (k) => k[f][j], i, t));
  const c = at("cam"), l = at("look");
  beside(s + c[0], c[2], c[1], out.cam);
  beside(s + l[0], l[2], l[1], out.look);
  return out;
}

export const newShot = () => ({ cam: new THREE.Vector3(), look: new THREE.Vector3(), s: 0, fov: 45, side: 0 });
