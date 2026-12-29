import * as THREE from "three";
import { clamp, mix, smooth } from "./num";

/**
 * The roads, and one number for a place on them: how far the bus has come.
 * The long road runs from the village to the city, always towards +x.
 * The ghat starts at GHAT, in a valley of its own, and winds down the hill to Hebri.
 */
export const GHAT = 2000;
/** A third one, for the first picture: straight, and without an end. The bus stays where it is, and the country goes past (see scenes/lane.js). */
export const LANE = 4000;

/* The ghat, drawn like a plan: straight on, round to the right, back, round to the left, and out into the open */
const TURN = 6.5, ACROSS = 34;
const LEGS = [["on", 72, 0], ["round", Math.PI * TURN, -1], ["on", ACROSS, Math.PI], ["round", Math.PI * TURN, 1], ["on", 120, 0]];
/** Where the ghat is, and how far along it each piece starts. */
export const ghat = { x: 2600, z: 0, turn: TURN, across: ACROSS, starts: [], foot: 0 };
LEGS.reduce((s, [, len]) => { ghat.starts.push(s); return s + len; }, 0);
ghat.foot = ghat.starts[4] + 24;

const plan = (s, out) => {
  let i = LEGS.length - 1;
  while (i > 0 && s < ghat.starts[i]) i--;
  const k = s - ghat.starts[i], left = ghat.across / 2;
  if (i === 0) return out.set(k - LEGS[0][1] + left, -2 * TURN, 0);
  if (i === 1) { const a = k / TURN; return out.set(left + Math.sin(a) * TURN, -2 * TURN + TURN - Math.cos(a) * TURN, -a); }
  if (i === 2) return out.set(left - k, 0, -Math.PI);
  if (i === 3) { const a = k / TURN; return out.set(-left - Math.sin(a) * TURN, TURN - Math.cos(a) * TURN, -Math.PI + a); }
  return out.set(-left + k, 2 * TURN, 0);
};
const at = new THREE.Vector3();
const HIGH = 0.165, STRAIGHT = LANE - 500;

export const road = {
  /** The road's middle, seen from above. */
  x: (s) => (s < GHAT || s > STRAIGHT ? s : ghat.x + plan(s - GHAT, at).x),
  z: (s) => (s > STRAIGHT ? 0 : s < GHAT ? 9 * Math.sin(s / 95) + 4 * Math.sin(s / 41 + 1) : ghat.z + plan(s - GHAT, at).y),
  y(s) {
    if (s > STRAIGHT) return 0;
    if (s < GHAT) return 7 * (1 - smooth(120, 300, s)) + 2.2 * Math.sin(s / 60) * (1 - smooth(250, 330, s));
    // an even slope that flattens out over the last stretch
    const left = ghat.foot - (s - GHAT);
    return HIGH * (left > 16 ? left - 8 : left > 0 ? (left * left) / 32 : 0);
  },
  dy: (s) => road.y(s + 0.5) - road.y(s - 0.5),
  yaw: (s) => (s > STRAIGHT ? 0 : s < GHAT ? -Math.atan(road.z(s + 0.5) - road.z(s - 0.5)) : plan(s - GHAT, at).z),
  /** 0 on the narrow roads of the hills, 1 on the highway and in the city. */
  wide: (s) => (s < GHAT ? smooth(228, 292, s) : 0),
  /** How far left of the middle the bus drives. */
  lane: (s) => mix(-0.15, -2.1, road.wide(s)),
};

/** A point beside the road: d < 0 is on the bus's left, d > 0 on its right. */
export function beside(s, d, y = 0, out = new THREE.Vector3()) {
  const yaw = road.yaw(s);
  return out.set(road.x(s) + Math.sin(yaw) * d, road.y(s) + y, road.z(s) + Math.cos(yaw) * d);
}

/** The nearest point of the ghat road to a place in its valley: how far it is, and how high the road is there. */
export function nearGhat(x, z, out) {
  out.d = 1e9;
  for (let i = 0; i < LEGS.length; i++) {
    const [kind, len] = LEGS[i], s0 = ghat.starts[i], left = ghat.across / 2;
    let s, d;
    if (kind === "on") {
      const z0 = [-2 * TURN, 0, 0, 0, 2 * TURN][i], x0 = i === 0 ? left - len : i === 2 ? left : -left, way = i === 2 ? -1 : 1;
      const k = clamp((x - x0) * way, 0, len);
      s = s0 + k; d = Math.hypot(x - (x0 + k * way), z - z0);
    } else {
      const way = i === 1 ? 1 : -1, cx = way * left, cz = way * -TURN, dx = (x - cx) * way, dz = z - cz;
      if (dx < 0) continue;
      s = s0 + clamp(Math.atan2(dx, -dz), 0, Math.PI) * TURN;
      d = Math.abs(Math.hypot(dx, dz) - TURN);
    }
    if (d < out.d) { out.d = d; out.s = GHAT + s; }
  }
  out.y = road.y(out.s);
  return out;
}
