import * as THREE from "three";
import { GHAT, beside, clamp, ghat, mix, smooth } from "./kit";
import { CUT, ROUTE, STOP } from "./route";
import { CAMPUS, leadAt } from "./scenes/campus";
import { shopX } from "./scenes/street";

/** A place on the last straight of the ghat road, counted from the middle of its valley. */
const hebri = (x) => GHAT + ghat.starts[4] + ghat.across / 2 + x;

/** Looking into one floor of the college. `x` is the middle of the picture on a phone, `up` and `to` how much higher than the floor the camera is, and looks. */
const floor = (f, mood, x, up = 2, to = 1.75) => {
  const y = CAMPUS.floors[f], c = CAMPUS.x;
  return { s: 396, cam: [c + 4.2, y + up, -3.2], look: [c + 2.7, y + to, -16], fov: 46, side: 0.8, mood, span: 20, tall: { cam: [c + x + 0.2, y + up, -3], look: [c + x, y + to - 0.2, -16] } };
};

/**
 * The shot list. One entry per stop of the ride:
 *   s     where the bus is
 *   cam   where the camera is: [along the road, height, sideways]
 *   look  what it looks at, in the same terms
 *   side  where the subject sits, -1 left to 1 right, so the words get the other half
 *   mood  the light
 *   span  how far around the subject shadows are drawn; less is sharper
 *   tall  the same shot for a phone held upright, where the words sit below
 * "along" counts from the start of the road, or from the bus where `ride` is true.
 */
const shots = {
  top: { s: 57, cam: [67, 9.4, 29], look: [63.5, 7.4, -20], fov: 42, side: 0.62, mood: "monsoon", tall: { s: 61, cam: [66, 9.4, 29], look: [62.5, 7.4, -20] } },
  home: { s: 98, cam: [121, 7.6, 15], look: [114.5, 2.9, -14], fov: 42, side: 0.8, mood: "clearing", tall: { cam: [118.5, 7, 21], look: [118.6, 3.2, -14] } },
  phones: { s: 106, cam: [123.2, 2.5, -7.2], look: [121.4, 1.9, -14.4], fov: 40, side: -0.85, mood: "clearing", tall: { cam: [122.6, 2.5, -6.4], look: [121.9, 1.9, -14.4] } },
  school: { s: 181, cam: [203.5, 5, 9.5], look: [197.5, 3.7, -16], fov: 44, side: 0.8, mood: "clearing", tall: { cam: [198, 5.2, 13], look: [196.2, 3.4, -16] } },
  pu: { s: hebri(86), cam: [hebri(34), 3.7, 15.5], look: [hebri(39.5), 5, -16], fov: 46, side: 0.8, mood: "clearing", tall: { cam: [hebri(41), 3.7, 14.5], look: [hebri(42), 4.7, -14] } },
  college: { s: 352, cam: [369, 3.2, 15], look: [349, 7.2, -16], fov: 48, side: 0.8, mood: "noon", tall: { cam: [364, 3.4, 19], look: [351, 5.6, -10] } },
  year1: floor(0, "morning", 1.9),
  year2: floor(1, "day", 1.2),
  year3: floor(2, "gold", 1.3),
  year4: floor(3, "dusk", 1.3),
  degree: floor(4, "dusk", 1.7, 1.9, 2.9),
  work: { s: 457, cam: [467, 6.6, 16], look: [488, 4.8, -13], fov: 46, side: 0.55, mood: "dusk", tall: { cam: [471, 5.6, 16.5], look: [474.9, 4.3, -12] } },
  reels: { s: 604, cam: [584.5, 2.7, -4.5], look: [581.9, 2.05, -10.4], fov: 40, side: -0.8, mood: "dusk", span: 24, tall: { cam: [584.6, 2.9, -2.6], look: [582.4, 1.9, -10.4] } },
  plant: { s: 688, cam: [681, 8, 16], look: [698, 5.4, -22], fov: 48, side: 0.75, mood: "blue", tall: { cam: [700, 7, 23], look: [702.4, 8.6, -20] } },
  batch: { s: 729, cam: [714.4, 4.9, -3], look: [707.6, 2.7, -17], fov: 40, side: -0.75, mood: "blue", tall: { cam: [711.6, 4.4, 0], look: [708.7, 1.9, -17] } },
  award: { s: 794, cam: [797, 5, 24], look: [787, 12.6, -20], fov: 50, side: 0.8, mood: "night", tall: { s: 789, cam: [790, 5, 33], look: [786.4, 12.6, -20] } },
  films: { s: 838, cam: [848, 4.6, 24], look: [854, 8, -12], fov: 48, side: 0.7, mood: "night", tall: { cam: [854, 4.6, 29], look: [856, 8.4, -12] } },
  film: { s: 850, cam: [856, 4.6, -27], look: [856, 6.2, -53], fov: 46, side: 0, mood: "hall", tall: { cam: [856, 4.8, -14], look: [856, 5.6, -53] } },
  next: { s: 1034, cam: [-19, 5.2, 0.6], look: [14, 6.6, -0.4], fov: 46, side: 0.72, mood: "dawn", ride: true, tall: { cam: [-21, 5.2, 1], look: [14, 6.2, 0] } },
};

/** The whole stall, with its name: before the camera goes in to the phone, and all there is time for in the reel. */
const atStall = { ...shots.reels, cam: [587.5, 3.6, 3.4], look: [581.5, 3.1, -12], span: undefined, tall: { cam: [584.6, 3.6, 11.5], look: [582.6, 3.5, -12] } };
/** The street of shops on the page: the bus waits in front of the first one, and then of the next ones. */
const atShop = { ...shots.work, s: 465.4, cam: [470.8, 8.2, 15], look: [475.8, 4.7, -12], fov: 42, side: 0.85, tall: { s: 466.4, cam: [472, 5.5, 17], look: [475, 1.4, -12], fov: 46 } };

// From here on, "along" always counts from the bus
const fromBus = (k) => ({ ...k, cam: k.ride ? k.cam : [k.cam[0] - k.s, k.cam[1], k.cam[2]], look: k.ride ? k.look : [k.look[0] - k.s, k.look[1], k.look[2]] });
const list = (more, tall) => ROUTE.map((id) => { const shot = more[id] || shots[id]; return fromBus(tall ? { ...shot, ...shot.tall } : shot); });
/** Every shot, by [at the shops][without the way in to the phone][upright]. */
const VIEWS = [{}, { work: atShop }].map((a) => [{}, { reels: atStall }].map((b) => [false, true].map((tall) => list({ ...a, ...b }, tall))));

const eye = new THREE.Vector3(), from = new THREE.Vector3(), to = new THREE.Vector3();

/** Where everything comes to rest for a moment, and where only the camera does. */
const REST = new Set(["home", "films"]), STILL = new Set([...REST, "work", "reels"]);

/** Smooth without overshoot, so the bus never rolls backwards. A cut before or after counts as a full stop, and so does a stop in `rest`. */
function mono(list, get, i, t, rest = REST) {
  const lo = i > 0 && !CUT.has(ROUTE[i - 1]) && !rest.has(ROUTE[i]) ? i - 1 : i, hi = i + 2 < list.length && !CUT.has(ROUTE[i + 1]) && !rest.has(ROUTE[i + 1]) ? i + 2 : i + 1;
  const P = (k) => get(list[clamp(k, lo, hi)]);
  const d0 = P(i) - P(i - 1), d1 = P(i + 1) - P(i), d2 = P(i + 2) - P(i + 1);
  const m = (a, b) => (a * b <= 0 ? 0 : (2 * a * b) / (a + b));
  const m0 = m(d0, d1), m1 = m(d1, d2), t2 = t * t, t3 = t2 * t;
  return P(i) * (2 * t3 - 3 * t2 + 1) + m0 * (t3 - 2 * t2 + t) + P(i + 1) * (-2 * t3 + 3 * t2) + m1 * (t3 - t2);
}

const SPAN = 48;
/** Goes along at one speed, and brakes at the end. */
const brake = (k, from = 0.6) => { const v = 2 / (1 + from); return k < from ? v * k : 1 - (v * (1 - Math.min(1, k)) ** 2) / (2 * (1 - from)); };

/** The first stretch, to the first stop: into the phone, then the picture sharpens step by step. */
const DIVE = 0.4;
const SHARPEN = [[0.47, 1, 0], [0.54, 1.5, 0.55], [0.61, 2.2, 1], [0.69, 4.2, 1.7]];

/**
 * Fills `out` with the shot at a point on the ride.
 *   dive  0 to 1 while the camera goes into the phone, otherwise -1
 *   dots  how coarse the picture is just after that, otherwise null
 *   ease  how much of the room for the words to keep
 *   veil  what is passing in front of the lens, and `wipe` how far it has come (see veil.js)
 * With a `shop`, the bus waits in front of that one, counted from 0. Without, the view is down the whole street.
 * `far` stays outside the stall, where all of it is in the picture.
 */
export function shotAt(beat, out, tall = false, { shop = null, far = false } = {}) {
  const list = VIEWS[+(shop !== null)][+far][+tall];
  if (shop !== null) list[STOP.work].s = (tall ? atShop.tall.s : atShop.s) + shopX(shop) - shopX(0);
  const b = clamp(beat, 0, list.length - 1);
  const i = Math.min(Math.floor(b), list.length - 2), t = b - i, A = list[i], B = list[i + 1];
  Object.assign(out, { a: A.mood, b: B.mood, t: smooth(0.12, 0.88, t), veil: null, wipe: 0, dive: -1, dots: null, ease: 1, inside: false, span: SPAN });

  /** Goes straight from one place to another, each given as [along, height, sideways]. */
  const line = (to, p, q, k) => beside(mix(p[0], q[0], k), mix(p[2], q[2], k), mix(p[1], q[1], k), to);
  const world = (shot, p) => [shot.s + p[0], p[1], p[2]];

  if (ROUTE[i] === "top") {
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
  if (CUT.has(ROUTE[i])) return acrossCut[ROUTE[i]](t, A, B, out, { line, world, tall });
  if (!far && (ROUTE[i] === "work" || ROUTE[i] === "reels")) {
    // up to the stall first, until all of it is in the picture, and then in to the phone; and out again the same way
    const come = ROUTE[i] === "work", near = come ? B : A, k = come ? smooth(0.78, 1, t) : 1 - smooth(0, 0.34, t);
    shotAt(i + (come ? brake(t / 0.84) : 1 - brake((1 - t) / 0.9)), out, tall, { shop, far: true });
    out.cam.lerp(beside(near.s + near.cam[0], near.cam[2], near.cam[1]), k);
    out.look.lerp(beside(near.s + near.look[0], near.look[2], near.look[1]), k);
    out.span = mix(SPAN, near.span, k);
    return out;
  }

  const s = mono(list, (k) => k.s, i, t);
  out.s = s;
  out.fov = mono(list, (k) => k.fov, i, t);
  out.side = mono(list, (k) => k.side, i, t);
  out.span = mix(A.span || SPAN, B.span || SPAN, smooth(0, 1, t));

  if (ROUTE[i] === "films") {
    // Through the doors: line up with the entrance first, walk in low enough for the canopy, then look up
    const a = smooth(0, 0.42, t), z = smooth(0.12, 1, t), up = smooth(0.84, 1, t), p = world(A, A.cam), q = world(B, B.cam), u = world(A, A.look), v = world(B, B.look);
    beside(mix(p[0], q[0], a), mix(p[2], q[2], z), mix(mix(p[1], 4, a), q[1], up), out.cam);
    beside(mix(u[0], v[0], a), mix(u[2], v[2], smooth(0, 0.6, t)), mix(mix(u[1], 5.6, a), v[1], up), out.look);
    out.t = smooth(0.3, 0.75, t);
    out.inside = t > 0.55;
    return out;
  }
  const at = (f) => [0, 1, 2].map((j) => mono(list, (k) => k[f][j], i, t, STILL));
  const c = at("cam"), l = at("look");
  if (i >= STOP.year1 && i < STOP.degree) climb(b - STOP.year1, A, B, c, l, tall);
  if (ROUTE[i] === "college") {
    // back over the road and round to the front, until all four floors are in the picture, then straight in on the first
    const k = smooth(0.02, 1, 1 - (1 - t) ** 1.25), whole = [CAMPUS.x + (tall ? 4 : 3), 8.6, tall ? 34 : 21];
    const [x, y, z] = whole.map((m, j) => {
      const p = A.cam[j] + (j ? 0 : A.s), q = B.cam[j] + (j ? 0 : B.s);
      return p * (1 - k) ** 2 + (2 * m - (p + q) / 2) * 2 * (1 - k) * k + q * k * k;
    });
    beside(x, z, y, out.cam);
    const facing = (shot, to) => to.sub(beside(shot.s + shot.cam[0], shot.cam[2], shot.cam[1], eye));
    facing(A, beside(A.s + A.look[0], A.look[2], A.look[1], from)); facing(B, beside(B.s + B.look[0], B.look[2], B.look[1], to));
    const far = mix(-from.z, z + 16, smooth(0, 0.3, t));
    out.look.lerpVectors(from.divideScalar(-from.z), to.divideScalar(-to.z), smooth(0.02, 0.62, t)).multiplyScalar(far).add(out.cam);
    return out;
  }
  if (ROUTE[i] === "work") {
    // along the shops first, far enough back for the screens above them, and only then up close
    const near = smooth(0.66, 1, t), high = smooth(0, 0.26, t) * (1 - smooth(0.66, 0.95, t));
    for (const j of [1, 2]) { c[j] = mix(A.cam[j], B.cam[j], near); l[j] = mix(A.look[j], B.look[j], near); }
    l[1] += (tall ? 1.3 : 0.9) * high; c[2] += (tall ? 1.2 : 0) * high;
    out.fov = mix(A.fov, B.fov, near);
  }
  if (ROUTE[i] === "degree") {
    // off the roof: back over the road first, then down and along the street
    const back = smooth(0, 0.6, t), on = smooth(0.12, 1, t), down = smooth(0.08, 0.95, t);
    [on, down, back].forEach((k, j) => { c[j] = mix(A.cam[j], B.cam[j], k) + (j === 2 ? 5 * Math.sin(Math.PI * clamp(t * 1.15)) ** 2 : 0); l[j] = mix(A.look[j], B.look[j], j === 1 ? down : smooth(0.05, 0.92, t)); });
  }
  beside(s + c[0], c[2], c[1], out.cam);
  beside(s + l[0], l[2], l[1], out.look);
  return out;
}

const lead = new THREE.Vector3();
/** On the stairs of the college the camera keeps up with the one in yellow. */
function climb(e, A, B, cam, look, tall) {
  const i = Math.floor(e), t = e - i;
  leadAt(i, from); leadAt(i + 1, to);
  let x = 0, y = 0;
  // a little behind him and a little ahead, so that it glides where he turns, and back on its own way before it stops
  for (let k = -3; k <= 3; k++) { leadAt(clamp(e + k * 0.035, i, i + 1), lead); x += lead.x / 7; y += lead.y / 7; }
  const rise = smooth(0, 1, clamp((y - from.y) / (to.y - from.y))), side = (x - mix(from.x, to.x, smooth(0, 1, t))) * (tall ? 1 : 0.5) * (1 - smooth(0.88, 1, t));
  for (const [p, f] of [[cam, "cam"], [look, "look"]]) { p[0] = mix(A[f][0], B[f][0], smooth(0, 1, t)) + side; p[1] = mix(A[f][1], B[f][1], rise); }
}

/** Covers the lens until `cut`, and clears it again. */
const wipe = (out, kind, t, from, cut, to) => { out.veil = kind; out.wipe = t < cut ? clamp((t - from) / (cut - from)) : 1 + clamp((t - cut) / (to - cut)); };
const bus = new THREE.Vector3();

/** The way down the ghat, from where the bus comes out of the mist to the college gate, and when it is where: slow in the bends, braking at the end. */
const DOWN = { top: GHAT + 26, gate: hebri(33), when: [0] };
{
  const [, in1, out1, in2, out2] = ghat.starts, n = 120, step = (DOWN.gate - DOWN.top) / n;
  const bend = (s) => smooth(in1 - 10, in1 + 3, s) - smooth(out1 - 3, out1 + 10, s) + smooth(in2 - 10, in2 + 3, s) - smooth(out2 - 3, out2 + 10, s);
  for (let i = 0; i < n; i++) { const s = DOWN.top + (i + 0.5) * step; DOWN.when.push(DOWN.when[i] + 1 / (mix(1, 0.42, bend(s - GHAT)) * Math.sqrt(Math.min(1, (DOWN.gate - s) / 40)))); }
}
const downhill = (k) => {
  const { top, gate, when } = DOWN, n = when.length - 1, t = clamp(k) * when[n];
  let i = 0;
  while (i < n - 1 && when[i + 1] < t) i++;
  return top + ((gate - top) * (i + (t - when[i]) / (when[i + 1] - when[i]))) / n;
};

/** The stretches where the ride changes places behind something that passes the lens. */
const acrossCut = {
  /** From the school into the clouds, and out on the ghat: twice round, down to the college gate. */
  school(t, A, B, out, { line, world, tall }) {
    const cut = 0.24;
    wipe(out, "mist", t, 0.05, cut, 0.36);
    if (t < cut) {
      const k = smooth(0, cut * 1.6, t);
      out.s = A.s + 46 * k; out.fov = A.fov; out.side = A.side * (1 - smooth(0.02, cut, t)); out.b = "monsoon"; out.t = smooth(0.02, cut, t);
      const c = world(A, A.cam), l = world(A, A.look);
      line(out.cam, c, [c[0] + 16, c[1] + 1, c[2] + 1], k);
      line(out.look, l, [l[0] + 34, l[1] - 0.6, l[2] + 7], k);
      return out;
    }
    const k = (t - cut) / (1 - cut), roll = k / 0.72, go = clamp((k - 0.8) / 0.2);
    // rolls to a halt at the gate, waits while someone gets off, and drives on
    out.s = go > 0 ? mix(DOWN.gate, B.s, go ** 1.8) : downhill(roll);
    // the camera hangs over the valley and comes down with the bus: a little behind it and a little ahead, so that it glides where the bus turns
    let x = 0, y = 0;
    for (let j = -4; j <= 4; j++) { beside(downhill(roll + j * 0.035), 0, 0, bus); x += (bus.x - ghat.x) / 9; y += bus.y / 9; }
    const near = smooth(0.35, 0.72, k), end = smooth(tall ? 0.66 : 0.52, tall ? 0.98 : 0.94, k), f = tall ? 0.8 : 0.42;
    out.cam.set(ghat.x + mix(x * f, x, near) + 2, y + mix(8, 4.5, near), mix(tall ? 56 : 40, tall ? 40 : 34, near));
    out.look.set(ghat.x + mix(x * f, x, near) + 1, y + mix(1.5, 2.4, near), 0);
    const c = beside(B.s + B.cam[0], B.cam[2], B.cam[1]), l = beside(B.s + B.look[0], B.look[2], B.look[1]);
    out.cam.lerp(c, end); out.look.lerp(l, end);
    out.fov = mix(tall ? 44 : 46, B.fov, end); out.side = B.side * smooth(0.66, 0.95, k);
    out.a = "monsoon"; out.b = B.mood; out.t = smooth(0.42, 0.86, k);
    return out;
  },
  /** A lorry goes past the gate, and behind it are the plains. */
  pu(t, A, B, out, { line, world }) {
    const cut = 0.42;
    wipe(out, "lorry", t, 0.24, cut, 0.58);
    if (t < cut) {
      const k = smooth(0, 0.6, t), c = world(A, A.cam), l = world(A, A.look);
      out.s = A.s; out.fov = A.fov; out.side = A.side * (1 - smooth(0.05, 0.3, t)); out.b = "noon"; out.t = smooth(0.1, cut, t) * 0.35;
      line(out.cam, c, [c[0] + 5, c[1] - 0.8, c[2] + 5], k);
      line(out.look, l, [l[0] + 6, l[1] - 0.5, l[2]], k);
      return out;
    }
    const k = (t - cut) / (1 - cut), e = 1 - (1 - k) ** 2.2;
    out.s = mix(B.s - 74, B.s, e); out.a = "noon"; out.t = 0; out.fov = B.fov; out.side = B.side * smooth(0.45, 0.95, k);
    const m = smooth(0.1, 1, k);
    line(out.cam, [out.s + 17, 3.4, 13], [out.s + B.cam[0], B.cam[1], B.cam[2]], m);
    line(out.look, [out.s - 2, 2.6, -3], [out.s + B.look[0], B.look[1], B.look[2]], m);
    return out;
  },
  /** Into the cinema's screen. The film burns through, and on the other side it is morning. */
  film(t, A, B, out, { line, world }) {
    const cut = 0.44, p = world(A, A.cam), q = world(A, A.look);
    wipe(out, "burn", t, 0.2, cut, 0.7);
    if (t < cut) {
      const k = smooth(0, cut, t);
      line(out.cam, p, [q[0], 6.4, -50.5], k);
      line(out.look, q, [q[0], 6.5, -53.7], k);
      out.s = A.s; out.fov = A.fov; out.side = 0; out.b = "hall"; out.t = 0; out.inside = true;
      return out;
    }
    const k = smooth(cut, 1, t);
    out.s = mix(B.s - 59, B.s, k);
    line(out.cam, [out.s - 34, 11, 0.2], [out.s + B.cam[0], B.cam[1], B.cam[2]], k);
    line(out.look, [out.s + 14, 5, -0.4], [out.s + B.look[0], B.look[1], B.look[2]], k);
    out.fov = B.fov; out.side = mix(0, B.side, smooth(0.6, 1, t)); out.a = "dawn"; out.t = 0;
    return out;
  },
};

export const newShot = () => ({ cam: new THREE.Vector3(), look: new THREE.Vector3(), s: 0, fov: 45, side: 0 });
