import * as THREE from "three";
import { ROW, WEAR, bodyMesh } from "./body";
import { CHEST, MOVES, NECK, SIZE, bear, crown, hands, relax, standUp } from "./moves";
import { clamp, mix, smooth } from "./kit";

/**
 * Everyone in the world. A person is one row in a small texture: sixteen bones
 * and the colours of what they wear. A street full of people is three draw
 * calls, and all of them can walk, talk and look at the bus going by.
 */

const SKINS = ["#8a5536", "#9c6442", "#7a4a30", "#a8714c"], HAIR = "#17100f", GREY = "#cfc8bc";
const SARI = 0.84;
/** What each kind of clothes means for the body: how long a skirt is, and what is bare. Under a `long` one the knees have its colour, for when they come through. */
const DRESS = {
  trousers: {},
  shorts: { bare: true, shoes: "#4a2c1e" },
  lungi: { skirt: 0.52, bare: true, shoes: "#4a2c1e" },
  saree: { skirt: SARI, pallu: true, bare: true, shoes: "#6b3a26" },
  skirt: { skirt: 0.43, bare: true, tucked: true },
  kurta: { skirt: 0.46, top: true, towel: true },
  gown: { skirt: 0.7, top: true, sleeves: true, long: true },
  coat: { skirt: 0.36, top: true, sleeves: true },
};

let waiting = [], count = 0;
const paint = new THREE.Color();

class Person {
  constructor(root, scale, shirt, o) {
    const dress = DRESS[o.wear || "trousers"], n = count++;
    /** A number of their own between 0 and 1, so that no two people move alike. */
    this.seed = o.seed ?? (n * 0.618034 + 0.13) % 1;
    this.scale = scale;
    this.root = root;
    this.build = { head: o.head ?? 1 + Math.max(0, 0.92 - scale) * 1.05, wide: o.wide ?? 0.94 + ((n * 0.37) % 1) * 0.16, skirt: o.pose === "sit" || o.pose === "drive" ? 0 : dress.skirt || 0 };
    const legs = o.legs || "#33405e", skin = o.skin || SKINS[n % 4], hair = o.hair === "grey" ? GREY : o.dye || HAIR;
    const seated = !this.build.skirt && dress.skirt;
    this.paint = new Float32Array((ROW.width - ROW.paint) * 4);
    [skin, shirt, dress.long ? shirt : legs, dress.bare && !(seated && dress.skirt > 0.6) ? skin : legs, hair, o.shoes || dress.shoes || "#2b1d1c", dress.top ? shirt : legs, o.extra || "#c8323c", o.sleeves || dress.sleeves ? shirt : skin, dress.pallu || dress.tucked ? legs : shirt].forEach((c, i) => {
      paint.set(c);
      this.paint.set([paint.r, paint.g, paint.b, 0], i * 4);
    });
    const worn = { skirt: this.build.skirt, pallu: dress.pallu, towel: o.towel || (dress.towel && o.extra), bun: o.hair === "bun" || (o.hair === "grey" && dress.skirt === SARI), plaits: o.hair === "plaits", bag: o.bag, phone: o.pose === "look" || o.load === "phone", idcard: o.idcard, cap: o.cap, cover: o.cover };
    for (const [k, on] of Object.entries(worn)) if (on) this.paint[WEAR[k] * 4 + 3] = 1;
    /** How much lamplight falls on them at night, and in a room with its lights on all day. */
    this.light = o.light || 0;
    this.lamp = o.lamp || 0;
    this.pose = new Float32Array(SIZE);
    this.was = null;
    this.fade = 1;
    this.move = o.pose || "stand";
    /** How much they care about the bus passing by. */
    this.eyes = o.eyes ?? 0.8;
    this.turn = this.dist = 0;
    /** 1 while they are on their way somewhere, for people with a path. */
    this.going = 0;
    this.shown = true;
    Object.assign(this, { close: o.close, seat: o.seat, top: o.top, then: o.then, hang: o.hang, load: o.load, speed: o.speed });
  }
  /** Puts them somewhere else, facing `yaw`. */
  at(x, y, z, yaw) {
    const c = Math.cos(yaw) * this.scale, s = Math.sin(yaw) * this.scale;
    this.root.set([c, 0, s, 0, this.scale, 0, -s, 0, c, x, y, z]);
    return this;
  }
  /** Starts another move, and eases into it from whatever they are doing. */
  do(move, more) {
    if (more) Object.assign(this, more);
    if (move === this.move) return this;
    this.was = this.pose.slice();
    this.fade = 0;
    this.move = move;
    return this;
  }
  wears(what, on) { this.paint[WEAR[what] * 4 + 3] = Number(on); }
}

/**
 * Asks somebody to stand at a place in a Builder, facing +z.
 *   pose  what they do, one of the MOVES
 *   wear  "trousers", "shorts", "lungi", "saree", "kurta", "skirt", "gown" or "coat"
 *   s     1 for a grown-up, about 0.72 for a child
 *   path  a way to walk, from `stroll` or your own (t, person) => void
 * Returns the person, so that a scene can move them or change what they do.
 */
export function person(b, x, z, shirt, { r = 0, s = 1, y = 0, path = null, on = null, tool = null, ...o } = {}) {
  const e = b.at(x, y, z, r, s).stack[b.stack.length - 1].elements;
  b.end();
  const scale = Math.hypot(e[0], e[1], e[2]);
  const p = new Person(new Float64Array([e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10], e[12], e[13], e[14]]), scale, shirt, o);
  p.path = path;
  if (on) { p.on = on; p.local = p.root.slice(); }
  p.tool = tool;
  waiting.push(p);
  return p;
}
/** Everyone who was asked since the last time. */
export function hire() {
  const list = waiting;
  waiting = [];
  return list;
}

/**
 * Back and forth between two places, with a rest and a turn at each end.
 * `place(k, out)` gives the point at k from 0 to 1.
 */
export function stroll(place, length, { speed = 1.15, rest = 2.5, start = 0 } = {}) {
  const a = new THREE.Vector3(), c = new THREE.Vector3(), way = length / speed, round = 2 * (way + rest);
  return (t, p) => {
    const v = (t + start * round) % round, back = v > way + rest, u = back ? v - way - rest : v, k = clamp(u / way);
    // ease off and on at the ends
    const e = k + (Math.sin(k * Math.PI * 2) * -0.5) / Math.PI * Math.min(0.5, 1.2 / way), f = back ? 1 - e : e;
    place(f, a); place(clamp(f + (back ? -0.01 : 0.01)), c);
    if (f > 0.99 || f < 0.01) { place(back ? 0.99 : 0.01, c); place(back ? 1 : 0, a); if (!back === f > 0.99) { place(1, c); place(0.99, a); } c.sub(a); place(f, a); c.add(a); }
    const head = Math.atan2(c.x - a.x, c.z - a.z), left = u - way;
    p.dist = e * length;
    p.going = smooth(0, 0.5, u) * (1 - smooth(-0.5, 0, left));
    p.at(a.x, a.y, a.z, left > 0 ? head + Math.PI * smooth(rest * 0.45, rest * 0.85, left) : head);
  };
}

const HANG = new THREE.Vector3(0, -1, 0), along = new THREE.Vector3(), HIP = 0.9;

export class Cast {
  constructor(mats, shadow, most = 160) {
    this.most = most;
    this.data = new Float32Array(ROW.width * most * 4);
    this.rows = new THREE.DataTexture(this.data, ROW.width, most, THREE.RGBAFormat, THREE.FloatType);
    this.bodies = [0, 1, 2].map((detail) => bodyMesh(detail, mats, this.rows, shadow));
    this.group = new THREE.Group();
    this.group.add(...this.bodies.map((b) => b.mesh));
    this.seen = [[], [], []];
    this.other = new Float32Array(SIZE);
  }

  /**
   * Moves everybody the camera can see.
   *   list  people of the scenes that are on
   *   env   t, dt, and `bus` and `eye`, the two things people look at
   *   fov   of the camera, in degrees, and `wide`, its width over its height
   */
  update(list, { t, dt, bus, eye }, camera, fov, wide) {
    const f = camera.matrixWorld.elements, cx = f[12], cy = f[13], cz = f[14], seen = this.seen;
    for (const s of seen) s.length = 0;
    const half = Math.tan((fov * Math.PI) / 360), edge = half * Math.max(1, wide) * 1.35;
    for (const p of list) {
      if (!p.shown) continue;
      p.path?.(t, p);
      if (p.on) this.ride(p);
      const r = p.root, dx = r[9] - cx, dy = r[10] + HIP - cy, dz = r[11] - cz, deep = -(dx * f[8] + dy * f[9] + dz * f[10]);
      if (deep < -4 || deep > 190) continue;
      if (Math.abs(dx * f[0] + dy * f[1] + dz * f[2]) > Math.max(0, deep) * edge + 7) continue;
      if (Math.abs(dx * f[4] + dy * f[5] + dz * f[6]) > Math.max(0, deep) * half * 1.6 + 5) continue;
      const tall = (p.scale * 1.8) / Math.max(1, deep) / half;
      seen[(p.close && tall > 0.12) || tall > 0.4 ? 2 : tall > 0.1 ? 1 : 0].push(p);
    }
    let row = 0;
    seen.forEach((people, detail) => {
      const { mesh, first } = this.bodies[detail];
      first.value = row;
      for (const p of people) {
        if (row >= this.most) break;
        this.act(p, t, dt, p.eyes === 2 ? eye : bus);
        const at = row++ * ROW.width * 4;
        standUp(p.pose, p, p.root, this.data, at);
        this.data.set(p.paint, at + ROW.paint * 4);
        this.data[at + ROW.light * 4] = p.light;
        this.data[at + ROW.light * 4 + 1] = p.lamp;
        if (p.tool) this.grip(p);
      }
      mesh.geometry.instanceCount = row - first.value;
      mesh.visible = row > first.value;
    });
    if (row) this.rows.needsUpdate = true;
  }

  /** The pose for this moment: the move, what is left of the last one, and a look at what goes by. */
  act(p, t, dt, target) {
    const o = p.pose, still = p.path || p.going ? p.going : 1;
    relax(o);
    if (p.path) {
      MOVES[p.speed === "run" ? "run" : "walk"](o, t, p);
      if (still < 1) {
        const rest = relax2(this.other);
        MOVES[p.move === "walk" ? "stand" : p.move](rest, t, p);
        for (let i = 0; i < SIZE; i++) o[i] = mix(rest[i], o[i], still);
      }
    } else MOVES[p.move](o, t, p);
    if (p.load) bear(o, p.load);
    if (p.fade < 1) {
      p.fade = dt ? Math.min(1, p.fade + dt * 2.6) : 1;
      const k = smooth(0, 1, p.fade);
      for (let i = 0; i < SIZE; i++) o[i] = mix(p.was[i], o[i], k);
    }
    if (!p.eyes || !target) return;
    const r = p.root, dx = target.x - r[9], dz = target.z - r[11], far = Math.hypot(dx, dz);
    let want = 0, care = 0;
    if (far < 34) {
      want = Math.atan2(dx, dz) - Math.atan2(r[2], r[8]) - o[3 + 2];
      want = Math.atan2(Math.sin(want), Math.cos(want));
      care = Math.min(1, p.eyes) * smooth(34, 20, far) * (1 - smooth(1.7, 2.4, Math.abs(want))) * (1 - 0.75 * smooth(0.2, 0.5, o[NECK]));
    }
    const k = dt ? 1 - Math.exp(-dt * 4) : 1;
    p.turn += (clamp(want, -1.25, 1.25) * care - p.turn) * k;
    p.care = (p.care ?? care) + (care - (p.care ?? care)) * k;
    o[NECK + 2] = o[NECK + 2] * (1 - p.care) + p.turn * 0.78;
    o[CHEST + 2] += p.turn * 0.22;
    if (p.eyes === 2) o[NECK] = mix(o[NECK], -Math.atan2(target.y - r[10] - 1.6 * p.scale, Math.max(2, far)) * 0.8, p.care * 0.8);
  }

  /** Someone on the bus, or on anything else that moves. */
  ride(p) {
    const m = p.on.matrixWorld.elements, l = p.local, r = p.root;
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) r[i * 3 + j] = m[i] * l[j] + m[4 + i] * l[3 + j] + m[8 + i] * l[6 + j];
      r[9 + i] = m[i] * l[9] + m[4 + i] * l[10] + m[8 + i] * l[11] + m[12 + i];
    }
  }

  /** An umbrella stays upright, a pot sits on the head, and a tool runs from the right hand through the left. */
  grip({ tool, load, turn }) {
    const [a, b] = hands;
    if (load === "head") { tool.position.set(crown[0], crown[1] + 0.21, crown[2]); return; }
    tool.position.set(a[0], a[1], a[2]);
    if (load === "umbrella") { tool.rotation.set(0.06, turn, -0.05); return; }
    along.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    tool.quaternion.setFromUnitVectors(HANG, along);
  }
  dispose() { this.rows.dispose(); }
}
const relax2 = (o) => { relax(o); return o; };
