import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Builder, beside, clamp, fbm, noise, rng, road, smooth } from "./kit";
import { U } from "./look";

export const END = 1500;
const START = -260;

/** How much of each country a point on the road is in. */
export const hills = (x) => 1 - smooth(215, 300, x);
export const city = (x) => smooth(405, 440, x) * (1 - smooth(905, 960, x));
const dawn = (x) => smooth(905, 960, x);

/** The paddy terraces of the village: where each step starts, and its height from the road. */
export const TERRACES = [[-8.4, -0.85], [-15, -0.7], [-22.5, -0.45], [-31, -0.1], [-40, 0.35], [-50, 0.9], [-60, 1.6]];
const terrace = (d) => { let y = TERRACES[0][1]; for (const [edge, h] of TERRACES) if (d <= edge) y = h; return y; };
/** 1 where the land beside the road is flat for the village, 0 where it runs wild. */
export const village = (x, d) => (d < 0 ? smooth(-95, -70, x) * (1 - smooth(222, 240, x)) * (1 - smooth(58, 82, -d)) : 0);
/** 1 in the paddies, 0 in the yards. */
export const paddy = (x) => 1 - smooth(101, 104, x);

/** Ground height next to the road, measured from the road. */
export function ground(x, d) {
  const v = village(x, d);
  const wild = v < 1 ? wildGround(x, d) : 0;
  if (!v) return wild;
  const flat = paddy(x) * (terrace(d) - 0.8) * smooth(6, 8.4, -d) - 0.05;
  return wild + (flat - wild) * v;
}

function wildGround(x, d) {
  const a = Math.abs(d);
  const h = hills(x), c = city(x), w = dawn(x);
  const p = clamp(1 - h - c - w);
  const edge = smooth(6, 22, a);
  let y = -0.05;
  if (h > 0) {
    y += h * edge * (d < 0
      ? fbm(x * 0.02, d * 0.026) * 13 * smooth(22, 60, a) + fbm(x * 0.011 + 9, d * 0.013) * 62 * smooth(48, 150, a)
      : -8 * smooth(9, 48, a) + fbm(x * 0.03, d * 0.03) * 7 * smooth(14, 60, a));
  }
  const open = p + w;
  if (open > 0) y += open * edge * (fbm(x * 0.03, d * 0.04) * 3 - 1.2 + (d < 0 ? fbm(x * 0.012 + 3, d * 0.014) * 34 * smooth(85, 190, a) : 0) + (w > 0 && d > 0 ? w * fbm(x * 0.012, d * 0.012) * 26 * smooth(70, 170, a) : 0));
  return y;
}

export function buildLand(mats) {
  const group = new THREE.Group();
  const ds = [-300, -240, -200, -170, -145, -122, -102, -85, -70, -58, -48, -39, -31, -24, -18, -13, -9, -6.2, 6.2, 9, 13, 18, 25, 34, 45, 60, 80, 110, 150, 200];
  const col = (hex) => new THREE.Color(hex);
  const G = { fern: col("#3f8452"), moss: col("#2b6a4c"), deep: col("#1d5247"), soil: col("#a8432a"), straw: col("#d99c3a"), ochre: col("#bf6f2c"), rock: col("#8d5a45"), pave: col("#a2817c"), field: col("#7aa055"), plum: col("#7c5877") };
  const c = new THREE.Color();
  const step = 5;
  for (let x0 = START; x0 < END; x0 += 120) {
    const pos = [], cols = [];
    const P = (x, d) => { const v = beside(x, d, ground(x, d)); return [v.x, v.y, v.z]; };
    for (let x = x0; x < x0 + 120; x += step) {
      for (let j = 0; j < ds.length - 1; j++) {
        const d0 = ds[j], d1 = ds[j + 1];
        const a = P(x, d0), b = P(x + step, d0), e = P(x, d1), f = P(x + step, d1);
        for (const tri of [[a, e, b], [b, e, f]]) {
          tri.forEach((v) => pos.push(...v));
          const mx = x + step / 2, md = (d0 + d1) / 2, near = Math.abs(md);
          const h = hills(mx), ct = city(mx), w = dawn(mx), n = noise(mx * 0.05, md * 0.06);
          const high = clamp((tri[0][1] - road.y(mx)) / 40);
          c.copy(G.fern).lerp(G.moss, n).lerp(G.deep, high);
          if (near < 12) c.lerp(G.soil, 0.85);
          const dry = G.straw.clone().lerp(G.ochre, n).lerp(G.rock, high);
          if (near < 11) dry.lerp(G.ochre, 0.6);
          c.lerp(dry, 1 - h);
          c.lerp(G.field.clone().lerp(G.plum, high), w);
          if (near < 11) c.lerp(G.soil, w * 0.4);
          c.lerp(G.pave, ct);
          const k = 0.94 + Math.random() * 0.12;
          for (let q = 0; q < 3; q++) cols.push(c.r * k, c.g * k, c.b * k);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mats.lit);
    m.receiveShadow = true;
    group.add(m);
  }

  // The road itself: one lane through the village, two from the highway on
  const half = (x) => 3.05 + 1.65 * road.wide(x);
  const strip = (d0, d1, y, color, dash, from = START) => {
    const pos = [], cols = [];
    const cc = col(color);
    const at = (d, x) => (typeof d === "function" ? d(x) : d);
    for (let x = from; x < END; x += dash || 4) {
      const x1 = x + (dash ? dash * 0.42 : 4);
      const a = beside(x, at(d0, x), y), b = beside(x1, at(d0, x1), y), e = beside(x, at(d1, x), y), f = beside(x1, at(d1, x1), y);
      for (const v of [a, e, b, b, e, f]) pos.push(v.x, v.y, v.z);
      const k = 0.96 + Math.random() * 0.08;
      for (let q = 0; q < 6; q++) cols.push(cc.r * k, cc.g * k, cc.b * k);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mats.lit);
    m.receiveShadow = true;
    group.add(m);
  };
  strip((x) => -half(x), half, 0.03, "#4b4650");
  strip(-0.1, 0.1, 0.07, "#fff0cf", 7, 292);
  strip(-4.35, -4.2, 0.07, "#ffd98a", 0, 292);
  strip(4.2, 4.35, 0.07, "#ffd98a", 0, 292);
  return group;
}

/**
 * Spreads one tree over many places, cut into lengths so off-screen ones cost nothing.
 * A place is { x, d } beside the road, or { x, y, z } anywhere in the world.
 */
export function scatter(geo, mat, places, tint = 0.16, shadow = true) {
  const group = new THREE.Group();
  const cut = new Map();
  for (const p of places) {
    const k = Math.floor(p.x / 90);
    if (!cut.has(k)) cut.set(k, []);
    cut.get(k).push(p);
  }
  const o = new THREE.Object3D(), c = new THREE.Color(), { shade } = geo.userData;
  for (const list of cut.values()) {
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    if (shade) { m.onBeforeShadow = () => geo.setDrawRange(shade[0], shade[1]); m.onAfterShadow = () => geo.setDrawRange(0, shade[0]); }
    list.forEach((p, i) => {
      if (p.z === undefined) beside(p.x, p.d, p.y ?? ground(p.x, p.d) - 0.15, o.position);
      else o.position.set(p.x, p.y, p.z);
      o.rotation.set(p.lean || 0, p.r || 0, p.lean2 || 0);
      const s = p.s ?? 1;
      o.scale.set(s * (p.w ?? 1), s, s * (p.w ?? 1));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      const k = 1 - tint + ((i * 0.618) % 1) * tint * 2;
      if (p.c) m.setColorAt(i, c.set(p.c).multiplyScalar(k));
      else m.setColorAt(i, c.setRGB(k, k * (1 + (((i * 0.37) % 1) - 0.5) * tint * 0.6), k));
    });
    m.castShadow = shadow;
    m.receiveShadow = true;
    m.computeBoundingSphere();
    group.add(m);
  }
  return group;
}

/** Sorts places into bands by how far from the road they are. */
const bands = (places, ...ends) => [0, ...ends].map((from, i) => places.filter((p) => { const d = Math.abs(p.d); return d >= from && d < (ends[i] ?? Infinity); }));

/** A wood: whole trees by the road, and simpler ones the further back they are. `mats.fine` keeps whole ones for longer. */
export function wood(mats, places, seed, dark, light) {
  const group = new THREE.Group();
  bands(places, 46 * mats.fine, 96 * mats.fine).forEach((list, far) => group.add(scatter(plants.forest(seed, dark, light, far), mats.lit, list, 0.16, far < 2)));
  return group;
}
/** A palm garden, drawn the same way. */
export function garden(mats, places) {
  const group = new THREE.Group();
  bands(places, 34 * mats.fine).forEach((list, far) => group.add(scatter(plants.areca(far), mats.leaf, list, 0.1)));
  return group;
}

/** Gives a shape a much plainer one to cast its shadow with. Nobody counts the leaves in a shadow. */
function shaded(geo, plain) {
  const n = geo.attributes.position.count, g = mergeGeometries([geo, plain]);
  g.userData.shade = [n, plain.attributes.position.count];
  g.setDrawRange(0, n);
  return g;
}

const frond = (len, wide, droop, folds = 5) => {
  const pos = [];
  const pt = (t, s) => [t * len, Math.sin(t * 1.9) * len * 0.34 - t * t * droop, s * wide * Math.sin(Math.min(1, t * 1.25 + 0.12) * Math.PI) ];
  for (let i = 0; i < folds; i++) {
    const a = i / folds, b = (i + 1) / folds;
    const m0 = pt(a, 0), m1 = pt(b, 0);
    m0[1] += wide * 0.35; m1[1] += wide * 0.35 * (b < 1 ? 1 : 0);
    for (const s of [-1, 1]) {
      const p0 = pt(a, s), p1 = pt(b, s);
      pos.push(...m0, ...m1, ...p0, ...m1, ...p1, ...p0);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  return g;
};

export const plants = {
  /** Areca: a ringed pole with a small tight crown, the garden tree of the Malnad hills. */
  areca(far = 0) {
    const b = new Builder(11), rings = far ? 2 : 6;
    for (let i = 0; i < rings; i++) b.tube(i % 2 ? "#8fa08a" : "#a9b59a", 0.13 - (i * 0.048) / rings, 10.5 / rings, 0, (i * 10.5) / rings, 0);
    if (!far) b.tube("#6fae4e", 0.17, 1.1, 0, 10.4, 0);
    const f = frond(2.7, 0.42, 1.7, far ? 3 : 5), n = far ? 7 : 9;
    for (let i = 0; i < n; i++) b.add(f, i % 2 ? "#2f8b4d" : "#4aa652", [0, 11.3, 0], [0, (i * 6.3) / n + (i % 2) * 0.2, i % 3 === 0 ? 0.55 : 0.12], 1);
    if (!far) for (let i = 0; i < 5; i++) b.ball("#f08a24", 0.15, Math.cos(i * 1.25) * 0.32, 10.2 - (i % 3) * 0.2, Math.sin(i * 1.25) * 0.32, { rough: true });
    const s = new Builder(1).tube("#000", 0.12, 11.3), w = frond(2.7, 0.42, 1.7, 2);
    for (let i = 0; i < 7; i++) s.add(w, "#000", [0, 11.3, 0], [0, i * 0.9, i % 3 === 0 ? 0.55 : 0.12], 1);
    return shaded(b.geometry(), s.geometry());
  },
  coconut() {
    const b = new Builder(12);
    for (let i = 0; i < 7; i++) b.tube("#8c6a55", 0.24 - i * 0.015, 1.5, Math.sin(i * 0.25) * 0.7, i * 1.4, 0);
    const f = frond(4.1, 0.6, 2.9, 6);
    for (let i = 0; i < 11; i++) b.add(f, i % 2 ? "#2d7a48" : "#5a9a44", [0.68, 10.2, 0], [0, i * 0.571, i % 3 === 0 ? 0.5 : 0.05], 1);
    for (let i = 0; i < 5; i++) b.ball("#7e9a3a", 0.29, 0.68 + Math.cos(i * 1.26) * 0.38, 9.8, Math.sin(i * 1.26) * 0.38, { rough: true });
    const s = new Builder(1).tube("#000", 0.2, 10, 0.4), w = frond(4.1, 0.6, 2.9, 2);
    for (let i = 0; i < 9; i++) s.add(w, "#000", [0.68, 10.2, 0], [0, i * 0.7, i % 3 === 0 ? 0.5 : 0.05], 1);
    return shaded(b.geometry(), s.geometry());
  },
  /** `far` is 0 for a tree by the road, 1 for one further back and 2 for one in the distance. */
  forest(seed, a = "#2b7350", c = "#3f8f58", far = 0) {
    const b = new Builder(seed), s = new Builder(1), r = rng(seed);
    if (far < 2) b.tube("#5a3d33", 0.32, 3.4);
    s.tube("#000", 0.32, 3.4);
    for (let i = 0; i < 6; i++) {
      const size = [1.7 + r() * 0.9, 1.25 + r() * 0.6, 1.7 + r() * 0.9], at = [(r() - 0.5) * 2.8, 3.8 + i * 0.55, (r() - 0.5) * 2.8], o = { r: [r() * 3, r() * 3, 0], rough: far > 0 };
      if (far < 2 || i % 2) b.ball(i % 2 ? a : c, far < 2 ? size : size.map((v) => v * 1.25), ...at, o);
      if (i !== 2 && i !== 4) s.ball("#000", size, ...at, { ...o, rough: true });
    }
    return far < 2 ? shaded(b.geometry(), s.geometry()) : b.geometry();
  },
  /** Tabebuia: for a few weeks a year Bengaluru turns this pink. */
  trumpet() {
    const b = new Builder(14);
    b.cyl("#6b4a48", 0.26, 3.6, 0, 0, 0);
    b.bar("#6b4a48", [0, 3, 0], [1.4, 5, 0.6], 0.12);
    b.bar("#6b4a48", [0, 3, 0], [-1.3, 5.2, -0.5], 0.12);
    const r = rng(5), s = new Builder(1).tube("#000", 0.26, 4.6);
    for (let i = 0; i < 11; i++) {
      const size = [1.2 + r() * 0.7, 0.85 + r() * 0.5, 1.2 + r() * 0.7], at = [(r() - 0.5) * 4.6, 4.9 + r() * 2.1, (r() - 0.5) * 4], o = { r: [r() * 3, r() * 3, 0], jitter: 0.09 };
      b.ball(["#ff6fa5", "#ff93ba", "#f0508e"][i % 3], size, ...at, o);
      s.ball("#000", size, ...at, { ...o, rough: true });
    }
    return shaded(b.geometry(), s.geometry());
  },
  /** Banana: a few huge leaves on a short stem. */
  banana() {
    const b = new Builder(17);
    b.cyl("#8fae5a", 0.16, 1.7, 0, 0, 0);
    const f = frond(2.1, 0.5, 1.15, 4);
    for (let i = 0; i < 7; i++) b.add(f, i % 2 ? "#5fb548" : "#86cf55", [0, 1.65, 0], [0, i * 0.92, 0.5 + (i % 3) * 0.28], 1);
    return b.geometry();
  },
  /** One stretch of a planted row, four long, cut like a paper comb. */
  row(len = 4, tall = 0.7) {
    const pos = [], n = 13, r = rng(18);
    for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) {
      const x = (i / n - 0.5) * len + k * 0.14, h = tall * (0.7 + r() * 0.5), z = (k - 0.5) * 0.16 + (r() - 0.5) * 0.1, tip = (r() - 0.5) * 0.3;
      pos.push(x, 0, z, x + (len / n) * 1.15, 0, z, x + len / n / 2 + tip, h, z + (r() - 0.5) * 0.2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(new Array(pos.length).fill(1), 3));
    g.computeVertexNormals();
    return g;
  },
  tuft(c1 = "#4e9a4f", c2 = "#7fb552") {
    const b = new Builder(15);
    const f = frond(1.25, 0.12, 0.75, 3);
    for (let i = 0; i < 7; i++) b.add(f, i % 2 ? c1 : c2, [0, 0, 0], [0, i * 0.9, 0.7 + (i % 3) * 0.2], 1);
    return b.geometry();
  },
  boulder() {
    const b = new Builder(16);
    b.ball("#b98062", [1.6, 1.15, 1.3], 0, 0.7, 0, { r: [0.3, 0.5, 0.2] }).ball("#9c6650", [0.9, 0.75, 1], 1.2, 0.4, 0.7);
    const s = new Builder(1).ball("#000", [1.6, 1.15, 1.3], 0, 0.7, 0, { r: [0.3, 0.5, 0.2], rough: true }).ball("#000", [0.9, 0.75, 1], 1.2, 0.4, 0.7, { rough: true });
    return shaded(b.geometry(), s.geometry());
  },
};

/** Rain, as falling strokes around the camera. */
export function makeRain(count) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 6), k = new Float32Array(count * 2);
  const r = rng(3);
  for (let i = 0; i < count; i++) {
    const x = (r() - 0.5) * 70, y = r() * 40, z = (r() - 0.5) * 60;
    pos.set([x, y, z, x, y, z], i * 6);
    k.set([0, 1], i * 2);
  }
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("k", new THREE.BufferAttribute(k, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: U.uTime, uA: { value: 0 } },
    vertexShader: `attribute float k; uniform float uTime; varying float vA;
      void main(){ vec3 p = position; p.y = mod(p.y - uTime*26., 40.) - 14. + k*1.1; p.x += k*.12; vA = k;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.); }`,
    fragmentShader: `uniform float uA; varying float vA; void main(){ gl_FragColor = vec4(.93,.98,.95, uA*vA*.5); }`,
  });
  const m = new THREE.LineSegments(g, mat);
  m.frustumCulled = false;
  return { mesh: m, set: (a) => { mat.uniforms.uA.value = a; m.visible = a > 0.02; } };
}
