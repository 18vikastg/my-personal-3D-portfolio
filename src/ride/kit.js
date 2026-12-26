import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Small seeded random, so the world is the same on every visit. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const u = (x - xi) ** 2 * (3 - 2 * (x - xi));
  const v = (y - yi) ** 2 * (3 - 2 * (y - yi));
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export const fbm = (x, y) => noise(x, y) * 0.6 + noise(x * 2.1, y * 2.1) * 0.28 + noise(x * 4.3, y * 4.3) * 0.12;

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/* The road. x is the distance along it; the bus always travels towards +x. */
export const road = {
  z: (x) => 9 * Math.sin(x / 95) + 4 * Math.sin(x / 41 + 1),
  y: (x) => 7 * (1 - smooth(120, 300, x)) + 2.2 * Math.sin(x / 60) * (1 - smooth(250, 330, x)),
  dz: (x) => (road.z(x + 0.5) - road.z(x - 0.5)),
  dy: (x) => (road.y(x + 0.5) - road.y(x - 0.5)),
  yaw: (x) => -Math.atan(road.dz(x)),
  /** 0 on the narrow village road, 1 on the highway and in the city. */
  wide: (x) => smooth(228, 292, x),
  /** How far left of the middle the bus drives. */
  lane: (x) => mix(-0.15, -2.1, road.wide(x)),
};
/** A point beside the road: d < 0 is the far side, d > 0 is the camera's side. */
export function beside(x, d, y = 0, out = new THREE.Vector3()) {
  const yaw = road.yaw(x);
  return out.set(x + Math.sin(yaw) * d, road.y(x) + y, road.z(x) + Math.cos(yaw) * d);
}

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler();
const P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();

/**
 * Collects many coloured shapes into two draw calls: one lit, one glowing.
 * Every scene is built with this, so a whole street costs about as much as a cube.
 */
export class Builder {
  constructor(seed = 1) {
    this.lit = [];
    this.glow = [];
    this.stack = [new THREE.Matrix4()];
    this.rand = rng(seed);
  }
  at(x, y, z, ry = 0, scale = 1) {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(scale, scale, scale)
    );
    this.stack.push(this.stack[this.stack.length - 1].clone().multiply(m));
    return this;
  }
  /** Moves to a place beside the road, facing it. */
  roadside(x, d, y = 0, ry = 0) {
    const p = beside(x, d, y);
    return this.at(p.x, p.y, p.z, road.yaw(x) + ry);
  }
  /** Tips everything that follows forwards around a point. */
  pitch(x, y, z, angle) {
    const m = new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationX(angle)).multiply(new THREE.Matrix4().makeTranslation(-x, -y, -z));
    this.stack.push(this.stack[this.stack.length - 1].clone().multiply(m));
    return this;
  }
  end() {
    this.stack.pop();
    return this;
  }
  add(geo, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    M.compose(P.set(...p), Q.setFromEuler(EU.set(...r)), S.set(...(typeof s === "number" ? [s, s, s] : s)));
    g.applyMatrix4(M).applyMatrix4(this.stack[this.stack.length - 1]);
    for (const k of Object.keys(g.attributes)) if (k !== "position") g.deleteAttribute(k);
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 3);
    const jitter = o.jitter ?? 0.05;
    C.set(color);
    for (let i = 0; i < n; i += 3) {
      const j = 1 + (this.rand() - 0.5) * 2 * jitter;
      for (let k = 0; k < 3; k++) {
        col[(i + k) * 3] = C.r * j;
        col[(i + k) * 3 + 1] = C.g * j;
        col[(i + k) * 3 + 2] = C.b * j;
      }
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    if (!o.glow) g.computeVertexNormals();
    (o.glow ? this.glow : this.lit).push(g);
    return this;
  }
  /** A box standing on y. */
  box(color, w, h, d, x = 0, y = 0, z = 0, o = {}) {
    return this.add(BOX, color, [x, y + h / 2, z], o.r || [0, 0, 0], [w, h, d], { jitter: 0.025, ...o });
  }
  cyl(color, r, h, x = 0, y = 0, z = 0, o = {}) {
    return this.add(o.fine ? CYL16 : o.rough ? CYL5 : CYL8, color, [x, y + h / 2, z], o.r || [0, 0, 0], [r, h, o.rz ?? r], o);
  }
  cone(color, r, h, x = 0, y = 0, z = 0, o = {}) {
    return this.add(CONE, color, [x, y + h / 2, z], o.r || [0, 0, 0], [r, h, r], o);
  }
  ball(color, r, x = 0, y = 0, z = 0, o = {}) {
    return this.add(o.fine ? ICO2 : o.rough ? ICO0 : ICO1, color, [x, y, z], o.r || [0, 0, 0], Array.isArray(r) ? r : [r, r, r], o);
  }
  /** A thin bar between two points. */
  bar(color, a, b, r = 0.05, o = {}) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const dir = vb.clone().sub(va);
    const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize());
    const e = new THREE.Euler().setFromQuaternion(q);
    const m = va.add(vb).multiplyScalar(0.5);
    return this.add(CYL5, color, [m.x, m.y, m.z], [e.x, e.y, e.z], [r, dir.length(), r], o);
  }
  /** A gabled roof: w along x, d along z. */
  gable(color, w, h, d, x = 0, y = 0, z = 0, o = {}) {
    return this.add(PRISM, color, [x, y, z], o.r || [0, 0, 0], [w, h, d], o);
  }
  build(mats, paint = mats.lit) {
    const g = new THREE.Group();
    for (const [list, mat, shadow] of [[this.lit, paint, true], [this.glow, mats.glow, false]]) {
      if (!list.length) continue;
      const mesh = new THREE.Mesh(mergeGeometries(list), mat);
      mesh.castShadow = mesh.receiveShadow = shadow;
      g.add(mesh);
      list.forEach((x) => x.dispose());
    }
    return g;
  }
  geometry() {
    return mergeGeometries(this.lit);
  }
}

const UP = new THREE.Vector3(0, 1, 0);
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL5 = new THREE.CylinderGeometry(1, 1, 1, 5);
const CYL8 = new THREE.CylinderGeometry(1, 1, 1, 9);
const CYL16 = new THREE.CylinderGeometry(1, 1, 1, 20);
const CONE = new THREE.ConeGeometry(1, 1, 8);
const ICO0 = new THREE.IcosahedronGeometry(1, 0);
const ICO1 = new THREE.IcosahedronGeometry(1, 1);
const ICO2 = new THREE.IcosahedronGeometry(1, 2);
const PRISM = (() => {
  const g = new THREE.BufferGeometry();
  const a = [-0.5, 0, 0.5], b = [0.5, 0, 0.5], c = [0.5, 0, -0.5], d = [-0.5, 0, -0.5], e = [-0.5, 1, 0], f = [0.5, 1, 0];
  const t = [a, b, f, a, f, e, c, d, e, c, e, f, b, c, f, d, a, e, a, d, c, a, c, b];
  g.setAttribute("position", new THREE.Float32BufferAttribute(t.flat(), 3));
  return g;
})();

/** A canvas picture used as a sign. draw(ctx, w, h) paints it. */
export function sign(w, h, draw, px = 512) {
  const c = document.createElement("canvas");
  c.width = px;
  c.height = Math.round((px * h) / w);
  const ctx = c.getContext("2d");
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const paint = (fn = draw) => {
    ctx.clearRect(0, 0, c.width, c.height);
    fn(ctx, c.width, c.height);
    tex.needsUpdate = true;
  };
  paint();
  return { tex, paint, geo: new THREE.PlaneGeometry(w, h) };
}

/** Largest size of `text` that fits a width, in the sign painter's face. */
export function fitText(ctx, text, maxW, size, { weight = 800, stretch = "expanded", family = "Anek" } = {}) {
  let s = size;
  do {
    ctx.font = `${weight} ${s}px "${family}", sans-serif`;
    if ("fontStretch" in ctx) ctx.fontStretch = stretch;
    if (ctx.measureText(text).width <= maxW) break;
    s -= 2;
  } while (s > 10);
  return s;
}

/** The yellow shirt. Whoever wears it is the person this site is about. */
export const MY_SHIRT = "#ffc21f";
