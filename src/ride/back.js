import * as THREE from "three";
import { Builder, MY_SHIRT, WORDS, clamp, fitText, sign, smooth } from "./kit";
import { person } from "./people";
import { halo } from "./scenes/night";
import { me, start } from "../story";

const RED = "#d3261f", DARK = "#221a1f", CREAM = "#fff1d2", YEL = "#ffb81c", STEEL = "#8c98a0", INK = "#3b0d10";

/**
 * The back of the bus: what you see for as long as it doesn't let you pass.
 * Everything here is measured in metres from the middle of the bus, and `x` is
 * where its back is. The page writes the name and the `words` itself, on this
 * part of it, so that they are sharp and can be read out (see ui/Back.jsx).
 * On the first screen the camera is `near` metres behind it, at eye height.
 * `lift` is how far the wheels are off the road, so that they don't sink in.
 */
export const BACK = {
  x: -5.56, near: 5, eye: 2.15, lift: 0.02, words: WORDS,
  /** Where it is in a picture without a page around it: pixels for a metre, its middle, and the road under it. */
  fit: (w, h) => (w < h ? { m: w / 2.95, x: w / 2, y: h * 0.8 } : { m: h / 3.75, x: w * 0.6, y: h * 0.96 }),
};
const HOLE = { w: 1.96, y0: 2.16, y1: 2.87 };
/** The windows down the side: the middle of the first one, how far apart they are, and their size. */
const SIDE = { x: -4.35, step: 1.27, n: 7, w: 1.08, y0: 2.06, y1: 2.86 };

/**
 * The body from the back up to `from`. It is hollow at the height of the
 * windows, so that you see who is in there, and the road on the other side.
 */
export function hollowBody(body, L, from) {
  const solid = (pts) => {
    const s = new THREE.Shape();
    pts.forEach((p, i) => (i ? (p.length > 2 ? s.quadraticCurveTo(...p) : s.lineTo(...p)) : s.moveTo(...p)));
    s.closePath();
    body.add(new THREE.ExtrudeGeometry(s, { depth: 2.36, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 3, curveSegments: 6 }), RED, [0, 0, -1.18], [0, 0, 0], 1, { jitter: 0 });
  };
  solid([[-L, 0.55], [from, 0.55], [from, HOLE.y0 - 0.12], [-L, HOLE.y0 - 0.12]]);
  solid([[-L, HOLE.y1 + 0.12], [from, HOLE.y1 + 0.12], [from, 3.3], [-L + 0.5, 3.3], [-L, 3.28, -L, HOLE.y1 + 0.12]]);
  const { x: first, step, n, w: wide, y0: sill, y1: top } = SIDE, edge = (i) => first - step / 2 + i * step, gap = step - wide, high = top - sill;
  for (const s of [-1, 1]) {
    // the corner, seen from above, as round as the rest
    const c = new THREE.Shape();
    [[-L - 0.12, 0.98], [-L - 0.12, 1.18], [-L - 0.104, 1.24], [-L - 0.06, 1.284], [-L, 1.3], [first - wide / 2, 1.3], [first - wide / 2, 1.19], [-L + 0.12, 1.19], [-L + 0.12, 0.98]].forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z)));
    c.closePath();
    body.add(new THREE.ExtrudeGeometry(c, { depth: 0.99, bevelEnabled: false }), RED, [0, s > 0 ? 3.01 : 2.02, 0], [s > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 0], 1, { jitter: 0 });
    // a cream band with the windows in it, and two bars in front of them
    body.box(CREAM, 9.9, sill - 1.72, 0.05, -0.25, 1.72, s * 1.31, { jitter: 0 }).box(CREAM, 9.9, 2.96 - top, 0.05, -0.25, top, s * 1.31, { jitter: 0 });
    for (let i = 1; i < n; i++) body.box(CREAM, gap, high, 0.14, edge(i), sill, s * 1.265, { jitter: 0 });
    body.box(CREAM, 4.7 - edge(n) + gap / 2, high, 0.14, (4.7 + edge(n) - gap / 2) / 2, sill, s * 1.265, { jitter: 0 });
    body.box(CREAM, 0.31, high, 0.05, -5.045, sill, s * 1.31, { jitter: 0 });
    for (const y of [0.2, 0.42]) body.box(STEEL, step * n, 0.022, 0.022, first + (step * (n - 1)) / 2, sill + y, s * 1.24, { jitter: 0 });
    // seats
    for (let i = 1; i < n; i++) body.box(i % 2 ? "#1f5a52" : "#256a5e", 0.1, 0.42, 0.86, first - 0.36 + i * step, HOLE.y0 - 0.04, s * 0.66);
  }
  body.box("#d9c9a0", from + L - 0.2, 0.02, 2.36, (from - L) / 2, HOLE.y1 - 0.02, 0, { jitter: 0 }).box("#3a1d1a", from + L - 0.1, 0.02, 2.34, (from - L) / 2, HOLE.y0 - 0.005, 0, { jitter: 0 });
  // rubber around the glass at the back, and a painted line around that
  const x = -L - 0.13, { w, y0, y1 } = HOLE, h = y1 - y0;
  for (const [out, thick, color] of [[0.1, 0.05, CREAM], [0.035, 0.07, DARK]]) {
    for (const y of [y0 - out, y1 + out]) body.box(color, 0.05 + thick / 4, thick, w + out * 2 + thick, x, y - thick / 2, 0, { jitter: 0 });
    for (const s of [-1, 1]) body.box(color, 0.05 + thick / 4, h + out * 2, thick, x, y0 - out, s * (w / 2 + out), { jitter: 0 });
  }
  // the wall behind the driver, the bumper, lamps in their housings, and what hangs below
  body.box("#7a4a30", 0.02, 0.96, 2.34, from - 0.02, HOLE.y0 - 0.12, 0, { jitter: 0 });
  body.box(DARK, 0.2, 0.43, 2.52, -L - 0.09, 0.415, 0, { jitter: 0 });
  for (const s of [-1, 1]) {
    body.box(DARK, 0.06, 0.62, 0.2, x, 0.9, s * 1.17, { jitter: 0 });
    body.box("#17131a", 0.03, 0.36, 0.44, -L - 0.06, 0.08, s * 0.88);
    for (const [y, color] of LAMPS) body.cyl(color, 0.072, 0.05, x - 0.045, y, s * 1.17, { r: [0, 0, Math.PI / 2], fine: true, jitter: 0 });
  }
}
/** Down each corner: the indicator, the brake light and the reversing light. */
const LAMPS = [[1.4, "#ffb03a"], [1.21, "#ff3a2c"], [1.02, "#fff4e0"]];

/** The glass in the windows down both sides. */
export function sideGlass(b) {
  const { x, step, n, w, y0, y1 } = SIDE;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) b.box("#fff", w, y1 - y0, 0.01, x + i * step, y0, s * 1.215, { jitter: 0 });
}

/** Who else is on the bus: the window they sit at, which side of the bus, their clothes, and which way they look. */
const RIDERS = [
  [1, 1, "#b34a35", { hair: "grey", towel: true, extra: "#f2ead6" }], [2, 1, "#2c6e63", { wear: "saree", legs: "#d98a2b", hair: "bun", r: 0.9, eyes: 2, pose: "lean" }], [3, 1, "#5b7fa8", {}],
  [5, 1, "#f7f1df", { pose: "look" }], [6, 1, "#7d2b5a", { wear: "saree", legs: "#e0a030", hair: "bun" }],
  [1, -1, "#f7f1df", {}], [3, -1, "#c8553a", { wear: "saree", legs: "#3a6ea5", hair: "bun" }], [4, -1, "#3a6ea5", {}], [6, -1, "#e9e0cc", { hair: "grey" }],
];
export function seatRiders(b, g) {
  RIDERS.forEach(([i, side, shirt, o], k) => person(b, SIDE.x + 0.12 + i * SIDE.step, side * 0.84, shirt, { on: g, y: 0.93, r: Math.PI / 2, eyes: 0, lamp: 0.1, seed: (k * 0.37 + 0.11) % 1, ...o }));
}

/** On the roof: sacks from the garden, a tin trunk for the hostel, a tarpaulin over the rest, and a bicycle. */
export function roofLoad(b, L) {
  const sack = (x, z, s, color, r = 0) => b.ball(color, [0.5 * s, 0.24 * s, 0.34 * s], x, 3.66, z, { r: [0, r, 0], fine: true, jitter: 0.03 }).cone(color, 0.09 * s, 0.17 * s, x + Math.cos(r) * 0.5 * s, 3.68, z - Math.sin(r) * 0.5 * s, { r: [0, 0, Math.PI / 2], jitter: 0.03 });
  sack(-L + 1.05, -0.62, 1, "#cda86c", 1.45); sack(-L + 1.0, 0.02, 1.02, "#d8b77e", 1.62); sack(-L + 1.12, 0.66, 0.96, "#c69f62", 1.5);
  sack(-L + 1.3, -0.3, 0.9, "#dcbd86", 1.4);
  // the trunk, with corners of tin
  const T = { x: -L + 2.35, w: 1.05, h: 0.56, d: 1.5 };
  b.box("#1f5fa0", T.w, T.h, T.d, T.x, 3.48, 0.1).box("#174a80", T.w + 0.03, 0.05, T.d + 0.03, T.x, 3.88, 0.1);
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.box("#d9dfe2", 0.13, 0.13, 0.13, T.x + (x * (T.w - 0.1)) / 2, 3.93, 0.1 + (z * (T.d - 0.1)) / 2);
  b.box("#ffc21f", 0.02, 0.2, 0.62, T.x - T.w / 2 - 0.01, 3.62, 0.1, { jitter: 0 });
  // the tarpaulin, tied down
  const tarp = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), p = tarp.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], k = 1 / Math.max(Math.abs(x) ** 4 + Math.abs(z) ** 4 || 1, 0.001) ** 0.12;
    p.setXYZ(i, x * k, y * (0.92 + 0.1 * Math.sin(x * 7 + z * 4)), z * k);
  }
  b.add(tarp, "#2f86b8", [-0.75, 3.46, 0], [0, 0, 0], [1.75, 0.72, 0.94], { jitter: 0.05 });
  for (const x of [-1.7, -0.75, 0.2]) { const h = 0.76 * Math.sqrt(1 - (Math.abs(x + 0.75) / 1.9) ** 2); for (const s of [-1, 1]) b.bar("#e9e0cc", [x, 3.46 + h, 0], [x + 0.1, 3.42 + h * 0.82, s * 0.62], 0.018).bar("#e9e0cc", [x + 0.1, 3.42 + h * 0.82, s * 0.62], [x + 0.05, 3.5, s * 1.0], 0.018); }
  // baskets, and a bunch of bananas from the garden
  b.cyl("#b9813f", 0.42, 0.34, 1.75, 3.46, -0.42).ball("#7a9a3a", [0.38, 0.16, 0.38], 1.75, 3.82, -0.42).cyl("#a9713a", 0.36, 0.4, 1.7, 3.46, 0.5).ball("#e0a030", [0.32, 0.15, 0.32], 1.7, 3.88, 0.5);
  for (let i = 0; i < 9; i++) b.ball("#c9cf3a", [0.07, 0.17, 0.07], 2.72 + Math.cos(i * 0.7) * 0.2, 3.6 + (i % 3) * 0.13, 0.1 + Math.sin(i * 0.7) * 0.2, { r: [0.4 * Math.sin(i * 0.7), 0, -0.4 * Math.cos(i * 0.7)] });
  // his bicycle comes too, tied on across the back
  const ring = new THREE.TorusGeometry(0.33, 0.026, 5, 22).rotateY(Math.PI / 2), X = -L + 0.62, Y = 4.12;
  const at = (z, y) => [X - (y - 0.3) * 0.12, Y + y, z - 0.52], pipe = (p, q, c = "#17876a", r = 0.026) => b.bar(c, at(...p), at(...q), r);
  for (const z of [0, 1.08]) {
    b.add(ring, "#17131a", at(z, 0), [0, 0, 0.12]);
    for (let i = 0; i < 5; i++) { const c = Math.cos(i * 0.628) * 0.32, s = Math.sin(i * 0.628) * 0.32; b.bar("#c9ced4", at(z + c, s), at(z - c, -s), 0.006); }
  }
  pipe([0, 0], [0.44, -0.03]); pipe([0.44, -0.03], [0.3, 0.46]); pipe([0, 0], [0.32, 0.38]); pipe([0.44, -0.03], [0.87, 0.4]); pipe([0.32, 0.42], [0.87, 0.46]); pipe([1.08, 0], [0.85, 0.58], "#d9dfe2");
  pipe([0.85, 0.58], [0.74, 0.62], "#d9dfe2", 0.018); pipe([0.74, 0.62], [0.68, 0.55], "#17131a", 0.026); pipe([-0.02, 0.36], [0.28, 0.36], "#8c98a0", 0.016);
  b.box("#221a1f", 0.14, 0.07, 0.28, at(0.28, 0.5)[0], at(0, 0.49)[1], at(0.28, 0)[2]).ball("#fff4d8", 0.06, ...at(0.95, 0.45), { fine: true });
}

export function makeBack(mats, g, L) {
  const flat = (w, h, x, y, z, map, lit = false) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mats.signMat(map, lit));
    m.position.set(x, y, z);
    m.rotation.y = -Math.PI / 2;
    g.add(m);
    return m;
  };
  const tin = sign(2.44, 1.3, panel, 1536);
  flat(2.44, 1.3, -L - 0.13, 1.45, 0, tin.tex).receiveShadow = true;
  const stripes = sign(2.5, 0.4, bumper, 1024);
  flat(2.5, 0.4, -L - 0.193, 0.63, 0, stripes.tex);
  const inside = sign(2.5, 1.1, cabin, 1024);
  flat(2.5, 1.1, -L + 1.1, 2.56, 0, inside.tex, true);
  const flap = sign(0.42, 0.34, (c, w, h) => { c.fillStyle = "#17131a"; c.fillRect(0, 0, w, h); lotus(c, w / 2, h * 0.72, h * 0.5); }, 192);
  for (const s of [-1, 1]) flat(0.42, 0.34, -L - 0.077, 0.26, s * 0.88, flap.tex);
  // where the page can't write on the bus, the name is painted on
  const words = sign(2.3, 1.66, lettering, 1024);
  const paint = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.66), mats.patch(new THREE.MeshLambertMaterial({ map: words.tex, transparent: true, depthWrite: false })));
  paint.position.set(-L - 0.2, 1.25, 0);
  paint.rotation.y = -Math.PI / 2;
  g.add(paint);

  // The glass, with the rain on it
  const drops = sign(HOLE.w, HOLE.y1 - HOLE.y0, glass, 768);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(HOLE.w, HOLE.y1 - HOLE.y0), mats.patch(new THREE.MeshBasicMaterial({ map: drops.tex, transparent: true, depthWrite: false })));
  pane.position.set(-L - 0.12, (HOLE.y0 + HOLE.y1) / 2, 0);
  pane.rotation.y = -Math.PI / 2;
  g.add(pane);

  // On the back seat: the twins, on their knees to see who is behind them, and two people who have seen it all
  const b = new Builder(), at = { on: g, eyes: 0, lamp: 0.16 }, twins = { on: g, lamp: 0.34, skin: "#9c6442", wear: "shorts", close: true, eyes: 2 }, west = -Math.PI / 2;
  const boy = person(b, -4.92, -0.24, MY_SHIRT, { ...twins, y: 1.33, s: 0.76, r: west, pose: "wave", seed: 0.62 });
  const twin = person(b, -4.86, 0.36, "#35a7c9", { ...twins, high: 0.1, y: 1.27, s: 0.76, r: west, pose: "lean", seed: 0.2 });
  const others = [
    person(b, -4.55, 0.8, "#7d2b5a", { ...at, y: 1.0, r: Math.PI / 2, wear: "saree", legs: "#e0a030", hair: "bun" }),
    person(b, -4.5, -0.82, "#f7f1df", { ...at, y: 0.92, r: Math.PI / 2, hair: "grey", towel: true, extra: "#c8323c" }),
  ];

  // The driver. All you ever see of him is the arm that waves you past, so it is a big one
  const driver = person(b, 4.4, 0.94, "#c9a660", { on: g, y: 0.2, s: 1.42, r: Math.PI / 2, pose: "beckon", out: 0, eyes: 0 });

  // The lamps glow in the rain
  const lights = [-1, 1].flatMap((s) => LAMPS.slice(0, 2).map(([y], i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), halo(i ? "#ff2417" : "#ffa21a", 0));
    m.position.set(BACK.x - 0.12, y, s * 1.17);
    m.rotation.y = -Math.PI / 2;
    m.scale.setScalar(i ? 0.95 : 0.8);
    g.add(m);
    return { m, side: s, brake: i === 1 };
  }));

  // A lemon and some chillies against bad luck, and a black tassel at each end of the bumper
  const swing = [charm(mats), tassel(mats), tassel(mats)];
  [[0.62, 0.34], [-1.12, 0.44], [1.12, 0.44]].forEach(([z, y], i) => { swing[i].position.set(-L - 0.21, y, z); g.add(swing[i]); });

  let brake = 0;
  const people = [boy, twin, ...others];
  return {
    /**
     *   seen   somebody is behind the bus
     *   words  the name is painted on, because the page doesn't write it there
     *   give   how far the bus has moved over to let you pass
     */
    update({ t, dt, horn, seen, words, give = 0, run }) {
      for (const p of people) p.shown = seen;
      driver.shown = seen && give > 0.02;
      driver.out = clamp(give * 1.6);
      paint.visible = words;
      if (!seen) return;
      const heard = horn > 0.02;
      boy.do("wave", { eager: heard ? 1 : 0 });
      twin.do(heard ? "cheer" : "lean");
      // it brakes a little now and then, the way they do
      const now = Math.max(smooth(0.72, 0.8, Math.sin(t * 0.37)) * (1 - smooth(0.92, 0.98, Math.sin(t * 0.37))), smooth(0.3, 0.9, horn));
      brake += (now - brake) * (dt ? 1 - Math.exp(-dt * 14) : 1);
      const blink = give > 0.02 && Math.sin(t * 11) > -0.1 ? 1 : 0;
      for (const { m, side, brake: red } of lights) m.material.uniforms.a.value = red ? 0.34 + brake * 0.75 : side < 0 ? blink : 0;
      const wind = clamp(run / 9);
      swing.forEach((s, i) => { s.rotation.set(Math.sin(t * 3.1 + i * 2) * 0.1, 0, -0.1 * wind + Math.sin(t * 5.3 + i) * 0.07 * (0.4 + wind)); });
    },
  };
}

function charm(mats) {
  const b = new Builder(31);
  b.bar("#1b1012", [0, 0.02, 0], [0, -0.1, 0], 0.006).ball("#f7d72e", [0.05, 0.06, 0.05], 0, -0.13, 0, { fine: true });
  [[-0.6, 0.15], [-0.36, 0.18], [-0.12, 0.2], [0.13, 0.19], [0.37, 0.17], [0.62, 0.15]].forEach(([turn, long], i) => b.add(new THREE.ConeGeometry(0.02, long, 6), i % 2 ? "#2f9a3a" : "#57b843", [i % 2 ? 0.02 : -0.02, -0.19 - Math.cos(turn) * long * 0.45, Math.sin(turn) * long * 0.5], [Math.PI + turn * -1, 0, 0]));
  return b.build(mats);
}
function tassel(mats) {
  const b = new Builder(32);
  b.ball("#e8413a", 0.035, 0, 0, 0).cone("#17131a", 0.07, 0.3, 0, -0.32, 0, { r: [0, 0, 0] });
  return b.build(mats);
}

/* Paint on tin */

const poly = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
/** A lotus, the flower on the back of nearly everything that drives here. */
function lotus(c, x, y, r, a = "#ff8fae", b = "#fff1d2") {
  const leaf = (turn, len, wide, color) => {
    c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = color;
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-wide, -len * 0.35, -wide * 0.7, -len * 0.8, 0, -len); c.bezierCurveTo(wide * 0.7, -len * 0.8, wide, -len * 0.35, 0, 0); c.fill();
    c.restore();
  };
  for (const s of [-1, 1]) leaf(s * 1.5, r * 0.95, r * 0.3, "#2f9a52");
  for (const s of [-1, 1]) leaf(s * 1.12, r, r * 0.3, a);
  for (const s of [-1, 1]) leaf(s * 0.62, r * 1.05, r * 0.32, b);
  for (const s of [-1, 1]) leaf(s * 0.3, r * 1.04, r * 0.3, a);
  leaf(0, r * 1.08, r * 0.3, b);
}
/** A row of petals between two lines. */
function petals(c, x0, x1, y, h, up, colors) {
  const n = Math.round((x1 - x0) / (h * 1.25)), w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const m = x0 + (i + 0.5) * w;
    c.fillStyle = colors[i % colors.length];
    c.beginPath(); c.moveTo(m - w * 0.46, y); c.quadraticCurveTo(m - w * 0.42, y - up * h * 0.75, m, y - up * h); c.quadraticCurveTo(m + w * 0.42, y - up * h * 0.75, m + w * 0.46, y); c.fill();
    c.fillStyle = INK;
    c.beginPath(); c.arc(m, y - up * h * 0.36, h * 0.13, 0, 7); c.fill();
  }
}

/** The tin below the window: rays behind the name, and a cream board for the words. */
function panel(c, w, h) {
  const u = w / 2.44, at = (y) => (2.1 - y) * u;
  c.fillStyle = RED; c.fillRect(0, 0, w, h);
  c.save(); c.beginPath(); c.rect(0, 0, w, at(1.5)); c.clip();
  c.translate(w / 2, at(1.52)); c.fillStyle = "#bd1d1a";
  for (let i = 0; i < 40; i += 2) { const a = Math.PI + (i / 40) * Math.PI, d = Math.PI / 40; poly(c, [[0, 0], [Math.cos(a) * w, Math.sin(a) * w], [Math.cos(a + d) * w, Math.sin(a + d) * w]]); }
  c.restore();
  petals(c, 0.12 * u, w - 0.12 * u, at(2.02), 0.052 * u, -1, [YEL, CREAM, "#35a06a", CREAM]);
  c.fillStyle = YEL; c.fillRect(0.12 * u, at(2.045), w - 0.24 * u, 0.018 * u);
  // the board
  const x0 = 0.17 * u, x1 = w - x0, y0 = at(1.51), y1 = at(0.87);
  const box = (inset, r, color) => { c.fillStyle = color; c.beginPath(); c.roundRect(x0 + inset * u, y0 + inset * u, x1 - x0 - inset * 2 * u, y1 - y0 - inset * 2 * u, r * u); c.fill(); };
  box(0, 0.07, INK); box(0.012, 0.062, YEL); box(0.03, 0.05, "#12544a"); box(0.052, 0.036, CREAM);
  wear(c, w, h);
}
/** Mud from below, and scratches: it has been on the road for a while. */
function wear(c, w, h) {
  const g = c.createLinearGradient(0, h * 0.55, 0, h);
  g.addColorStop(0, "rgba(94,38,22,0)"); g.addColorStop(1, "rgba(94,38,22,.34)");
  c.fillStyle = g; c.fillRect(0, 0, w, h);
}

function bumper(c, w, h) {
  c.fillStyle = "#1b1418"; c.fillRect(0, 0, w, h);
  c.fillStyle = "#ffc21f";
  const s = h * 0.62;
  for (let i = -2; i < w / s + 2; i += 2) { const x = i * s; poly(c, [[x, h], [x + s, h], [x + s + h * 0.8, 0], [x + h * 0.8, 0]]); }
  c.fillStyle = "rgba(20,12,14,.9)"; c.fillRect(0, 0, w, h * 0.07); c.fillRect(0, h * 0.93, w, h * 0.07);
}

/** Through the glass: the bus from the back seat to the windscreen. */
function cabin(c, w, h) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#6b3a22"); g.addColorStop(0.45, "#3a1d1a"); g.addColorStop(1, "#1c0f14");
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const vx = w * 0.5, vy = h * 0.4;
  // ceiling and its lamps
  c.fillStyle = "#8a5230"; poly(c, [[0, 0], [w, 0], [vx + w * 0.09, vy - h * 0.16], [vx - w * 0.09, vy - h * 0.16]]);
  for (const k of [0.2, 0.52, 0.74]) { const y = (vy - h * 0.16) * k, half = w * 0.09 * (1.15 - k); c.fillStyle = "#ffe9a8"; c.fillRect(vx - half, y, half * 2, h * 0.055 * (1.2 - k)); }
  // windows down both sides, and the windscreen with the wet morning in it
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const k0 = 1 - 0.72 ** i, k1 = 1 - 0.72 ** (i + 0.82), X = (k) => vx + s * (w * 0.5 - (w * 0.41) * k), top = (k) => h * 0.12 + (vy - h * 0.09 - h * 0.12) * k, foot = (k) => h * 0.62 + (vy + h * 0.06 - h * 0.62) * k;
    c.fillStyle = "#a9c9b8"; poly(c, [[X(k0), top(k0)], [X(k1), top(k1)], [X(k1), foot(k1)], [X(k0), foot(k0)]]);
  }
  c.fillStyle = "#d8ead2"; c.fillRect(vx - w * 0.085, vy - h * 0.12, w * 0.17, h * 0.2);
  c.fillStyle = "#86a992"; c.fillRect(vx - w * 0.085, vy + h * 0.02, w * 0.17, h * 0.06);
  c.fillStyle = "#2a1418"; c.fillRect(vx - w * 0.004, vy - h * 0.12, w * 0.008, h * 0.2);
  // seats and the heads above them, further and further away
  for (let i = 4; i >= 0; i--) {
    const k = 0.66 ** i, y = vy + h * 0.1 + h * 0.36 * k;
    for (const s of [-1, 1]) {
      const x = vx + s * w * (0.05 + 0.24 * k), half = w * 0.17 * k;
      if ((i * 3 + (s > 0 ? 1 : 0)) % 4) { c.fillStyle = ["#241014", "#3a1a14", "#1c0d12"][i % 3]; c.beginPath(); c.arc(x + half * 0.3 * s, y - h * 0.05 * k, h * 0.115 * k, 0, 7); c.fill(); }
      c.fillStyle = i % 2 ? "#1f5a52" : "#256a5e"; c.beginPath(); c.roundRect(x - half, y, half * 2, h, h * 0.06 * k); c.fill();
      c.fillStyle = "rgba(255,233,190,.5)"; c.fillRect(x - half, y + h * 0.045 * k, half * 2, h * 0.014 * k);
    }
  }
}

function glass(c, w, h) {
  // the light of the sky lies across it
  c.fillStyle = "rgba(214,236,220,.10)"; c.fillRect(0, 0, w, h);
  c.fillStyle = "rgba(230,246,234,.13)";
  poly(c, [[w * 0.62, 0], [w * 0.8, 0], [w * 0.62, h], [w * 0.44, h]]); poly(c, [[w * 0.84, 0], [w * 0.88, 0], [w * 0.7, h], [w * 0.66, h]]);
  let a = 7;
  const r = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 150; i++) {
    const x = r() * w, y = r() * h, s = (0.6 + r() * 2.2) * (w / 768);
    c.fillStyle = "rgba(20,30,30,.28)"; c.beginPath(); c.ellipse(x, y + s * 0.5, s, s * 1.25, 0, 0, 7); c.fill();
    c.fillStyle = "rgba(240,252,244,.6)"; c.beginPath(); c.ellipse(x - s * 0.2, y - s * 0.2, s * 0.62, s * 0.8, 0, 0, 7); c.fill();
    if (i % 9 === 0) { c.fillStyle = "rgba(236,250,240,.16)"; c.fillRect(x - s * 0.5, 0, s, y); }
  }
}

/** The words the page would write: only the name and what to do, for views from further away. */
function lettering(c, w) {
  const u = w / 2.3, name = me.name.toUpperCase();
  c.textAlign = "center"; c.textBaseline = "alphabetic";
  const size = fitText(c, name, w * 0.95, 0.66 * u, { stretch: "normal" }), y = 0.49 * u;
  for (let i = 9; i > 0; i--) { c.fillStyle = INK; c.fillText(name, w / 2 + i * size * 0.008, y + i * size * 0.008); }
  c.lineJoin = "round"; c.strokeStyle = CREAM; c.lineWidth = size * 0.05; c.strokeText(name, w / 2, y);
  const g = c.createLinearGradient(0, y - size * 0.68, 0, y);
  g.addColorStop(0, "#ffe066"); g.addColorStop(0.55, "#ffc21f"); g.addColorStop(1, "#ff9417");
  c.fillStyle = g; c.fillText(name, w / 2, y);
  // the board and the bumper
  c.fillStyle = "#12544a"; fitText(c, me.site, 1.9 * u, 0.24 * u, { weight: 700, stretch: "normal" }); c.fillText(me.site, w / 2, 1.0 * u);
  c.fillStyle = "#ffc21f"; c.beginPath(); c.roundRect(w / 2 - 0.62 * u, 1.27 * u, 1.24 * u, 0.33 * u, 0.04 * u); c.fill();
  c.fillStyle = "#1b1012"; fitText(c, start.go.toUpperCase(), 1.1 * u, 0.24 * u); c.fillText(start.go.toUpperCase(), w / 2, 1.52 * u);
}
