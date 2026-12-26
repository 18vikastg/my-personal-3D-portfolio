import * as THREE from "three";
import { Builder, MY_SHIRT, clamp, fitText, mix, rng, road, sign, smooth } from "../kit";
import { U } from "../look";
import { plants, scatter } from "../land";
import { person as anyone, stroll } from "../people";
import { STOP } from "../route";
import { building } from "./street";
import { signs } from "../../story";

const H = 3.7, FL = [0, 1, 2, 3, 4].map((i) => 0.4 + i * H), WALL = "#fff1d6", LEFT = -13, WELL = 7, RIGHT = 13, BACK = -9;
/** The colour it is painted on the outside, and the same in the shade. */
const ROSE = new THREE.Color(signs.college.walls), DEEP = ROSE.clone().multiplyScalar(0.62);
/** Where the college stands on the road, and the height of its four floors and the roof. */
export const CAMPUS = { x: 418, d: -11, floors: FL };
const ROOMS = [
  { wall: "#f7d980", low: "#cf6a3c", floor: "#c08a58", side: "#eabd62" },
  { wall: "#a3d8c8", low: "#2f807c", floor: "#dcc9a6", side: "#86c6b6" },
  { wall: "#7f8bd0", low: "#3d4b8c", floor: "#cda57c", side: "#6974be" },
  { wall: "#f6a75f", low: "#bb4c3c", floor: "#b07a5e", side: "#e58e4e" },
];
const SHIRTS = ["#e8413a", "#f7f1df", "#2f77a8", "#3aa66a", "#d86aa0", "#8fbf6a", "#c8662b"];
const GIRL = { wear: "kurta", hair: "plaits", legs: "#f7f1df" };
/** Everybody in here has the lights on. */
const person = (b, x, z, shirt, o) => anyone(b, x, z, shirt, { lamp: 0.34, ...o });

/* ---- The one in yellow: a place on every floor, and the stairs in between ---- */

const IN = -2.2, OUT = -4.7;
const stairs = (f) => [[7.9, FL[f], IN], [11.8, FL[f] + H / 2, IN], [12.35, FL[f] + H / 2, IN - 0.5], [12.35, FL[f] + H / 2, OUT + 0.5], [11.8, FL[f] + H / 2, OUT], [7.9, FL[f + 1], OUT]];
/** Where he is on each floor, which way he faces, and what he does there. */
const PLACES = [
  { at: [2.2, FL[0], -2.28], turn: -Math.PI / 2, move: "sit", how: { seat: 0.46, top: 0.76, then: "raise" } },
  { at: [1.95, FL[1], -3.25], turn: 0.12, move: "sit", how: { seat: 0.48, top: 0.79, then: "type" } },
  { at: [0.5, FL[2], -5.4], turn: 0.62, move: "talk" },
  { at: [1.6, FL[3], -7.75], turn: Math.PI, move: "teach" },
];
const WAYS = [
  [[-17, 0.2, 2.6], [-6, 0.2, 2.2], [-1.5, FL[0], 0], [0.6, FL[0], -1.3], PLACES[0].at],
  [PLACES[0].at, [3.2, FL[0], -1.4], [6.8, FL[0], -1.7], ...stairs(0), [6.7, FL[1], -4.5], [3.2, FL[1], -4.6], PLACES[1].at],
  [PLACES[1].at, [2.6, FL[1], -4.3], [6.6, FL[1], -3.4], ...stairs(1), [6.4, FL[2], -3.6], [2.6, FL[2], -2.6], PLACES[2].at],
  [PLACES[2].at, [1.6, FL[2], -3.4], [6.4, FL[2], -2.3], ...stairs(2), [6.6, FL[3], -6.4], [3.4, FL[3], -6.9], PLACES[3].at],
  [PLACES[3].at, [2.4, FL[3], -6.2], [2.7, FL[3], -3.2], [6.4, FL[3], -2.4], ...stairs(3), [7.6, FL[4], -3.7]],
].map((points) => {
  const p = points.map((q) => new THREE.Vector3(...q)), at = [0];
  for (let i = 1; i < p.length; i++) at.push(at[i - 1] + p[i].distanceTo(p[i - 1]));
  return { p, at, long: at[at.length - 1] };
});
const along = (way, d, out) => { let i = 1; while (i < way.p.length - 1 && d > way.at[i]) i++; return out.lerpVectors(way.p[i - 1], way.p[i], clamp((d - way.at[i - 1]) / (way.at[i] - way.at[i - 1]))); };
/** The gown is for the roof. He puts it on beside the door at the top of the stairs, steps out, and goes into the middle of it all. */
const GOWNED = [3.69, 3.97], DOOR = new THREE.CatmullRomCurve3([[7.6, -3.7], [8.25, -3.5], [8.5, -2.75], [7.7, -1.85], [5.2, -1.6], [2.3, -2.2]].map(([x, z]) => new THREE.Vector3(x, FL[4], z)));

/** How far along he is: which way, and how much of it. `e` counts from the first year's stop. */
function progress(e) {
  const i = clamp(Math.floor(e) + 1, 0, 4), f = i === 0 ? clamp((e + 0.62) / 0.52) : i === 4 ? clamp((e - 3 - 0.1) / 0.58) : clamp((e - (i - 1) - 0.12) / 0.72);
  // an even run, eased only at the ends
  return [i, mix(f, smooth(0, 1, f), 0.6)];
}
/** Where he is, in metres from the middle of the college's front. The camera follows this. */
export function leadAt(e, out) {
  if (e > GOWNED[0]) return DOOR.getPointAt(smooth(...GOWNED, e), out);
  const [i, k] = progress(e);
  return along(WAYS[i], k * WAYS[i].long, out);
}

/**
 * The engineering college, cut open like a doll's house: a floor for each year,
 * and the roof for the day it was over. The one in yellow runs up as you scroll.
 */
export function campus(mats) {
  const g = new THREE.Group(), r = rng(401), b = new Builder(402), live = [];
  b.roadside(CAMPUS.x, CAMPUS.d);
  const base = b.stack[b.stack.length - 1].clone(), yaw = road.yaw(CAMPUS.x);
  const inner = new THREE.Group();
  inner.applyMatrix4(base);
  g.add(inner);
  const hang = (w, h, x, y, z, draw, px = 512, glow = false, cuts = 1) => {
    const s = sign(w, h, draw, px, cuts), m = new THREE.Mesh(s.geo, glow ? mats.signMat(s.tex, true) : mats.board(s.tex));
    m.position.set(x, y, z);
    m.receiveShadow = !glow;
    inner.add(m);
    return s;
  };
  /** A screen whose picture moves on, a few times a second. A still shows all three well on their way. */
  const screen = (w, h, x, y, z, hz, draw, px = 512) => {
    const s = hang(w, h, x, y, z, (c, cw, ch) => draw(c, cw, ch, 0), px, true);
    let last = 0;
    live.push((t, e, still) => { const n = still ? 238 : Math.floor(t * hz); if (n !== last && Math.abs(e - Math.floor((y - FL[0]) / H)) < 0.9) { last = n; s.paint((c, cw, ch) => draw(c, cw, ch, n)); } });
    b.box("#23222b", w + 0.18, h + 0.18, 0.1, x, y - h / 2 - 0.09, z - 0.07);
  };

  shell(b, hang);
  const fans = new THREE.Group();
  inner.add(fans);
  for (const [f, x] of [[0, -5], [0, 3.4], [1, -4], [1, 4.2], [3, 1]]) fans.add(fan(b, mats, x, FL[f] + 2.95, -4.2));
  classroom(b, hang);
  lab(b, screen, r);
  office(b, screen, r);
  workshop(b, hang);
  const roof = rooftop(b, mats, inner, hang);
  b.end();
  g.add(b.build(mats, mats.room));

  // The front, and the city behind, which nobody sees from inside
  const out = new THREE.Group(), o = new Builder(403), sky = new Builder(405);
  o.roadside(CAMPUS.x, CAMPUS.d);
  outside(o, r);
  o.end();
  for (const [x, d, w, h, c] of [[352, -88, 15, 22, "#a98bb0"], [368, -72, 14, 29, "#8a7fb0"], [384, -92, 16, 36, "#7f8fb8"], [396, -60, 13, 20, "#e9a0b4"], [411, -80, 15, 31, "#a98bb0"], [404, -48, 12, 15, "#f4dcae"], [424, -66, 13, 25, "#7f8fb8"], [336, -76, 13, 17, "#8a7fb0"]]) building(sky, x, d, w, h, 11, c, r, { lit: 0.4 });
  out.add(o.build(mats, mats.facade), sky.build(mats, mats.facade, false), scatter(plants.forest(41, "#3f8a4a", "#5fa653"), mats.lit, [[398, -7.2, 0.5], [437, -7.4, 0.55], [385, -9, 0.8], [381, -17, 1.15]].map(([x, d, s], i) => ({ x, d, s, r: i })), 0.1));
  g.add(out);
  // and the tarmac in front, for when there is nothing else in the world
  const f = new Builder(404);
  f.roadside(CAMPUS.x, CAMPUS.d).box("#4b4650", 60, 0.1, 9, 0, -0.03, 10.6).box("#bf6f2c", 60, 0.1, 5, 0, -0.06, 4).end();
  const front = f.build(mats);
  g.add(front);

  const me = runner(b, base, yaw);
  /** Close to a floor there is nothing to see but the college itself. */
  const alone = (beat) => beat > STOP.year1 - 0.05 && beat < STOP.year4 + 0.3;
  return {
    group: g, from: 335, to: 500, alone,
    update(env) {
      const e = env.b - STOP.year1;
      front.visible = alone(env.b);
      out.visible = !front.visible;
      me(e);
      roof(env.t, e);
      fans.children.forEach((m, i) => { m.rotation.y = env.t * (5 + i * 0.4); });
      for (const paint of live) paint(env.t, e, env.still);
    },
  };
}

/** Floors, walls and the stairs that join them, painted a colour for each year. */
function shell(b, hang) {
  FL.forEach((y, i) => {
    b.box(WALL, RIGHT - LEFT + 1, 0.42, 9.8, 0, y - 0.44, -4.6, { jitter: 0.01 }).box(ROSE, RIGHT - LEFT + 1.14, 0.46, 0.12, 0, y - 0.46, 0.35, { jitter: 0.01 }).box("#ffe9d2", RIGHT - LEFT + 1.14, 0.06, 0.16, 0, y - 0.03, 0.36, { jitter: 0 });
    if (i === 4) return;
    const c = ROOMS[i], W = WELL - LEFT, tall = H - 0.42;
    b.box(c.floor, W, 0.03, 8.9, (LEFT + WELL) / 2, y - 0.02, -4.5, { jitter: 0.02 }).box("#b9654a", RIGHT - WELL, 0.03, 6.4, 10, y - 0.02, -3.2);
    b.box(c.wall, W, tall, 0.2, (LEFT + WELL) / 2, y, BACK, { jitter: 0.012 }).box(c.low, W, 0.85, 0.06, (LEFT + WELL) / 2, y, BACK + 0.12, { jitter: 0.02 }).box(WALL, W, 0.07, 0.1, (LEFT + WELL) / 2, y + 0.85, BACK + 0.14);
    b.box(c.side, 0.16, tall, 9, LEFT + 0.1, y, -4.5).box(c.side, 0.24, tall, 3.2, WELL, y, -7.4).box(c.side, 0.24, 0.6, 5.8, WELL, y + tall - 0.6, -2.9);
    b.box("#dc5a41", RIGHT - WELL, tall, 0.2, 10, y, -6.5, { jitter: 0.012 });
    // lights on the ceiling
    for (const x of [-9, -0.8, 5]) b.box("#8a8f96", 1.7, 0.05, 0.24, x, y + tall - 0.05, -2.2).box("#fff8df", 1.6, 0.05, 0.15, x, y + tall - 0.1, -2.2, { glow: true, jitter: 0 });
    // the way up: one flight to the landing, turn, and another
    for (let k = 0; k < 11; k++) {
      const up = (H / 22) * (k + 1);
      b.box("#ffe9c4", 0.37, 0.3, 1.7, 7.9 + 0.355 * (k + 0.5), y + up - 0.3, IN, { jitter: 0.03 }).box("#ffe9c4", 0.37, 0.3, 1.7, 11.8 - 0.355 * (k + 0.5), y + H / 2 + up - 0.3, OUT, { jitter: 0.03 });
    }
    b.box("#ffe9c4", 1.25, 0.26, 4.3, 12.38, y + H / 2 - 0.26, -3.45);
    b.bar("#23424a", [7.9, y + 0.95, -1.38], [11.8, y + H / 2 + 0.95, -1.38], 0.045).bar("#23424a", [11.8, y + H / 2 + 0.95, -1.38], [12.95, y + H / 2 + 0.95, -1.38], 0.045);
    for (let k = 0; k <= 5; k++) b.bar("#23424a", [7.95 + k * 0.76, y + k * 0.36 + 0.1, -1.38], [7.95 + k * 0.76, y + k * 0.36 + 0.95, -1.38], 0.022);
    const [when, tag] = signs.college.years[i];
    hang(1.75, 1.75, 8.5, y + 1.72, -6.38, (c2, w, h) => {
      c2.fillStyle = "#dc5a41"; c2.fillRect(0, 0, w, h);
      c2.textAlign = "center"; c2.textBaseline = "middle"; c2.fillStyle = "#fff1d6";
      fitText(c2, tag, w * 0.9, h * 0.86); c2.fillText(tag, w / 2, h * 0.62);
      fitText(c2, when, w * 0.96, h * 0.2, { stretch: "normal", weight: 700 }); c2.fillText(when, w / 2, h * 0.11);
    }, 256);
  });
  for (const x of [LEFT - 0.28, RIGHT + 0.28]) b.box(ROSE, 0.57, FL[4] + 0.5, 9.9, x, 0, -4.55, { jitter: 0.01 });
}

function fan(b, mats, x, y, z) {
  b.bar("#e9e4da", [x, y, z], [x, y + 0.34, z], 0.03);
  const f = new Builder(1).cyl("#e9e4da", 0.16, 0.12, 0, -0.08, 0);
  for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; f.box("#cbb79a", 1.05, 0.02, 0.2, Math.cos(a) * 0.68, -0.03, -Math.sin(a) * 0.68, { r: [0, a, 0] }); }
  const m = f.build(mats, mats.room);
  m.position.set(x, y, z);
  return m;
}

/** Year one: benches, a blackboard, and a first program in C. */
function classroom(b, hang) {
  const y = FL[0];
  hang(5.4, 1.95, -1.3, y + 1.98, BACK + 0.16, (c, w, h) => {
    c.fillStyle = "#1f4f45"; c.fillRect(0, 0, w, h); c.strokeStyle = "#7a4a2c"; c.lineWidth = h * 0.05; c.strokeRect(0, 0, w, h);
    c.fillStyle = c.strokeStyle = "#f4efe0"; c.textBaseline = "middle"; c.textAlign = "left";
    c.font = `600 ${h * 0.14}px "Anek", sans-serif`;
    signs.college.board.forEach((line, i) => c.fillText(line, w * 0.33, h * (0.2 + i * 0.2)));
    c.lineWidth = 4; c.beginPath();
    for (let i = 0; i <= 60; i++) { const x = w * (0.05 + i * 0.0038), v = h * (0.3 - Math.sin(i * 0.21) * 0.13); if (i) c.lineTo(x, v); else c.moveTo(x, v); }
    c.stroke();
    c.beginPath(); c.moveTo(w * 0.04, h * 0.3); c.lineTo(w * 0.29, h * 0.3); c.moveTo(w * 0.05, h * 0.12); c.lineTo(w * 0.05, h * 0.5); c.stroke();
    for (const s of [0.15, 0.11]) { c.beginPath(); for (let i = 0; i <= 6; i++) { const a = (i * Math.PI) / 3; c.lineTo(w * 0.17 + Math.cos(a) * h * s, h * 0.74 + Math.sin(a) * h * s); } c.stroke(); }
  }, 768);
  b.box("#8a5a3a", 6.4, 0.16, 1.9, -1.2, y, -7.9);
  person(b, 1.15, -7.95, "#7fb0c8", { y: y + 0.16, r: Math.PI, pose: "teach", legs: "#3a3f55", hair: "grey" });
  const bench = (x, z, people) => {
    b.box("#a8653a", 0.5, 0.06, 1.7, x - 0.52, y + 0.7, z).box("#a8653a", 0.34, 0.06, 1.7, x + 0.02, y + 0.4, z);
    for (const s of [-0.78, 0.78]) b.box("#4a4f55", 0.05, 0.7, 0.05, x - 0.52, y, z + s).box("#4a4f55", 0.05, 0.42, 0.05, x + 0.02, y, z + s);
    people.forEach(([dz, shirt, then, o]) => { person(b, x, z + dz, shirt, { y, r: -Math.PI / 2, pose: "sit", seat: 0.46, top: 0.76, then, eyes: 0.15, ...o }); b.box("#fffaf0", 0.24, 0.02, 0.32, x - 0.5, y + 0.76, z + dz); });
  };
  const she = { ...GIRL, extra: "#c8323c" };
  bench(2.2, -2.7, [[-0.42, SHIRTS[2], "write"]]);
  bench(4, -2.5, [[0.4, SHIRTS[1], "write"], [-0.42, SHIRTS[4], "write", she]]);
  bench(5.8, -2.5, [[0.1, SHIRTS[3], "raise"]]);
  bench(3, -5.6, [[0.4, SHIRTS[4], "raise", she], [-0.4, SHIRTS[5], "write"]]);
  bench(4.9, -5.6, [[0.2, SHIRTS[0], "write"]]);
  b.box("#fffaf0", 0.24, 0.02, 0.32, 1.7, y + 0.76, -2.28);
  // windows with the morning in them
  for (const x of [3.4, 5.4, -10.2, -8.1, -6]) window(b, hang, x, y + 1.15, "#8fd0dc", "#e9f4dc", "#4f9a5a");
}

/** A window in the back wall, with a view of sky and trees. */
function window(b, hang, x, y, sky, low, trees) {
  b.box(WALL, 1.62, 1.72, 0.08, x, y, BACK + 0.13);
  hang(1.4, 1.5, x, y + 0.86, BACK + 0.19, (c, w, h) => {
    const G = c.createLinearGradient(0, 0, 0, h), r = rng(Math.round(x * 10) + 500); G.addColorStop(0, sky); G.addColorStop(1, low); c.fillStyle = G; c.fillRect(0, 0, w, h);
    c.fillStyle = trees; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(w * (i / 8), h * (0.98 - r() * 0.14), w * (0.12 + r() * 0.1), 0, 7); c.fill(); }
    c.fillStyle = WALL; c.fillRect(w * 0.475, 0, w * 0.05, h); c.fillRect(0, h * 0.62, w, h * 0.04);
  }, 128, true);
}

const laptop = (b, x, y, z, turn = 0) => b.at(x, y, z, turn).box("#c9ced6", 0.42, 0.02, 0.29, 0, 0, 0).box("#c9ced6", 0.42, 0.28, 0.02, 0, 0.02, 0.15, { r: [0.3, 0, 0] }).box("#9fe0ff", 0.38, 0.24, 0.01, 0, 0.04, 0.13, { r: [0.3, 0, 0], glow: true, jitter: 0 }).end();
const stool = (b, x, y, z, color = "#4a4f55") => b.cyl(color, 0.22, 0.07, x, y + 0.41, z).cyl("#4a4f55", 0.05, 0.42, x, y, z);

/** Year two: the lab. On the wall a search tree grows, one number at a time. */
const KEYS = [50, 25, 75, 12, 37, 62, 87, 6, 18, 31, 43, 56, 68, 81, 93];
function lab(b, screen, r) {
  const y = FL[1];
  screen(5.2, 2.05, -1.1, y + 1.98, BACK + 0.2, 1.1, (c, w, h, n) => {
    c.fillStyle = "#0f3b4a"; c.fillRect(0, 0, w, h);
    const last = Math.min(KEYS.length, (n % 20) + 1), at = (i) => { const d = Math.floor(Math.log2(i + 1)), k = i + 1 - 2 ** d; return [w * ((k + 0.5) / 2 ** d), h * (0.15 + d * 0.24)]; };
    const way = new Set(); for (let i = last - 1; i >= 0; i = Math.floor((i - 1) / 2)) { way.add(i); if (!i) break; }
    c.lineWidth = h * 0.018;
    for (let i = 1; i < last; i++) { const p = at(i), q = at(Math.floor((i - 1) / 2)); c.strokeStyle = way.has(i) ? "#ffc21f" : "#5fb3c0"; c.beginPath(); c.moveTo(...q); c.lineTo(...p); c.stroke(); }
    c.textAlign = "center"; c.textBaseline = "middle";
    for (let i = 0; i < last; i++) {
      const [x, v] = at(i), s = h * (i > 6 ? 0.075 : 0.095);
      c.fillStyle = way.has(i) ? "#ffc21f" : "#e8f6f2"; c.beginPath(); c.arc(x, v, s, 0, 7); c.fill();
      c.fillStyle = "#0f3b4a"; c.font = `700 ${s * 1.05}px "Anek", sans-serif`; c.fillText(KEYS[i], x, v + s * 0.1);
    }
  }, 768);
  // machines along the wall
  b.box("#e9e0cc", 5, 0.07, 0.85, 4.3, y + 0.74, -8.3).box("#8a8f96", 4.9, 0.7, 0.06, 4.3, y, -8.6);
  for (const [i, x] of [2.6, 4.3, 6].entries()) {
    b.box("#2a2c33", 0.78, 0.5, 0.06, x, y + 1.0, -8.45).box(["#7fe0b0", "#8fd0ff", "#ffd98a"][i], 0.7, 0.42, 0.02, x, y + 1.04, -8.41, { glow: true, jitter: 0 }).box("#2a2c33", 0.08, 0.2, 0.08, x, y + 0.8, -8.48);
    for (let k = 0; k < 4; k++) b.box("#24414a", 0.24 + r() * 0.3, 0.035, 0.01, x - 0.12 + r() * 0.06, y + 1.12 + k * 0.085, -8.395, { glow: true, jitter: 0 });
    person(b, x, -7.55, SHIRTS[(i * 2 + 1) % 7], { y, r: Math.PI, pose: "sit", seat: 0.48, top: 0.74, then: "type", hair: i === 1 ? "plaits" : "short", eyes: 0 });
    stool(b, x, y, -7.55);
  }
  // the table in front
  b.box("#e9e0cc", 4.6, 0.07, 0.8, 3.1, y + 0.72, -2.55);
  for (const x of [1, 5.2]) b.box("#8a8f96", 0.07, 0.72, 0.7, x, y, -2.55);
  laptop(b, 1.95, y + 0.79, -2.7); laptop(b, 4.3, y + 0.79, -2.7, -0.25);
  person(b, 4.3, -3.25, SHIRTS[0], { y, r: -0.25, pose: "sit", seat: 0.48, top: 0.79, then: "type", eyes: 0.2 });
  person(b, 0.75, -3.75, SHIRTS[3], { y, r: 0.75, pose: "talk", eyes: 0.2 });
  for (const x of [1.95, 4.3]) stool(b, x, y, -3.25);
  // a rack with its small lights
  b.box("#23222b", 0.9, 2.2, 0.9, 6.3, y, -5.2);
  for (let i = 0; i < 9; i++) b.box(["#7fe06a", "#ffc21f", "#7fe06a"][i % 3], 0.07, 0.05, 0.02, 6.02 + (i % 4) * 0.13, y + 0.35 + i * 0.19, -4.74, { glow: true, jitter: 0 });
}

/** Year three: the first commits on one screen, and on the other the app that 200 people opened. */
function office(b, screen, r) {
  const y = FL[2], shade = Array.from({ length: 26 * 7 }, () => r());
  screen(3.1, 1.85, -2.5, y + 1.95, BACK + 0.2, 5, (c, w, h, n) => {
    c.fillStyle = "#101a22"; c.fillRect(0, 0, w, h);
    const s = w / 28.6, last = Math.min(182, (n % 260) * 1.4);
    for (let i = 0; i < 182; i++) {
      const x = Math.floor(i / 7), v = i % 7, busy = shade[i] * (0.35 + x / 30);
      c.fillStyle = i > last || busy < 0.22 ? "#22313a" : busy < 0.4 ? "#1f6b45" : busy < 0.62 ? "#2fa35c" : "#7fe06a";
      c.fillRect(s * (1.3 + x), h * 0.2 + s * v * 1.02, s * 0.82, s * 0.82);
    }
    c.fillStyle = "#cfe0d8"; c.textBaseline = "middle"; c.textAlign = "left"; fitText(c, signs.college.first, w * 0.91, h * 0.15, { stretch: "normal", weight: 700 });
    c.fillText(signs.college.first, w * 0.045, h * 0.84);
  });
  screen(4.4, 2.1, 2.1, y + 1.98, BACK + 0.2, 1.2, (c, w, h, n) => {
    c.fillStyle = "#13203f"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#1d2f59"; c.fillRect(0, 0, w, h * 0.18);
    c.textBaseline = "middle"; c.textAlign = "left"; c.fillStyle = "#fff"; c.font = `700 ${h * 0.11}px "Anek", sans-serif`; c.fillText(signs.college.app, w * 0.04, h * 0.1);
    const done = n % 9;
    for (let i = 0; i < 6; i++) {
      const v = h * (0.25 + i * 0.12), ok = i < done;
      c.fillStyle = "#1a2a50"; c.fillRect(w * 0.04, v, w * 0.52, h * 0.095);
      c.fillStyle = ok ? "#4fd18b" : "#ff5d4d"; c.beginPath(); c.arc(w * 0.075, v + h * 0.047, h * 0.027, 0, 7); c.fill();
      c.fillStyle = ok ? "#6f86b8" : "#dfe8ff"; c.fillRect(w * 0.115, v + h * 0.03, w * (0.2 + ((i * 7) % 5) * 0.03), h * 0.034);
      if (ok) { c.strokeStyle = "#4fd18b"; c.lineWidth = h * 0.014; c.beginPath(); c.moveTo(w * 0.5, v + h * 0.05); c.lineTo(w * 0.512, v + h * 0.068); c.lineTo(w * 0.535, v + h * 0.026); c.stroke(); }
    }
    // the shield closes as the list clears
    const x = w * 0.785, v = h * 0.58, s = h * 0.29, full = Math.min(1, done / 6);
    const shield = new Path2D(`M${x} ${v - s}C${x + s * 0.4} ${v - s * 0.72} ${x + s * 0.7} ${v - s * 0.66} ${x + s * 0.86} ${v - s * 0.66}C${x + s * 0.9} ${v + s * 0.3} ${x + s * 0.5} ${v + s * 0.8} ${x} ${v + s}C${x - s * 0.5} ${v + s * 0.8} ${x - s * 0.9} ${v + s * 0.3} ${x - s * 0.86} ${v - s * 0.66}C${x - s * 0.7} ${v - s * 0.66} ${x - s * 0.4} ${v - s * 0.72} ${x} ${v - s}Z`);
    c.save(); c.clip(shield); c.fillStyle = "#26396c"; c.fillRect(x - s, v - s, s * 2, s * 2); c.fillStyle = full === 1 ? "#4fd18b" : "#ffc21f"; c.fillRect(x - s, v + s - s * 2 * full, s * 2, s * 2); c.restore();
    c.strokeStyle = "#dfe8ff"; c.lineWidth = h * 0.02; c.stroke(shield);
  }, 768);
  // the people who use it
  b.box("#e9e0cc", 0.85, 0.07, 3.6, 3.7, y + 0.72, -4.7).box("#8a8f96", 0.6, 0.7, 0.07, 3.7, y, -3.1).box("#8a8f96", 0.6, 0.7, 0.07, 3.7, y, -6.3);
  for (const [z, shirt, o] of [[-3.5, "#dfe9ee", {}], [-4.7, SHIRTS[4], { hair: "bun", wear: "kurta", extra: "#39457f" }], [-5.9, SHIRTS[5], {}]]) {
    person(b, 4.55, z, shirt, { y, r: -Math.PI / 2, pose: "sit", seat: 0.48, top: 0.79, then: z === -4.7 ? undefined : "type", idcard: true, eyes: 0, ...o });
    stool(b, 4.55, y, z, "#39457f");
    b.box("#39457f", 0.07, 0.6, 0.44, 4.82, y + 0.5, z);
    laptop(b, 3.75, y + 0.79, z, Math.PI / 2);
  }
  person(b, 1.75, -4.7, SHIRTS[2], { y, r: -2.1, pose: "talk", idcard: true, eyes: 0 });
  // a plant, and at the far end the room where he wrote the first ones
  b.cyl("#c8683a", 0.26, 0.45, 6.3, y, -7.9);
  for (let i = 0; i < 7; i++) b.ball("#3f9a4c", [0.14, 0.42, 0.1], 6.3 + Math.cos(i * 0.9) * 0.2, y + 0.85 + (i % 2) * 0.2, -7.9 + Math.sin(i * 0.9) * 0.2, { r: [Math.sin(i) * 0.5, 0, Math.cos(i * 0.9) * -0.5] });
  b.box(ROOMS[2].side, 0.2, H - 0.42, 8.8, -5.2, y, -4.4).box("#8a5a3a", 3.4, 0.4, 1.9, -9.8, y, -6.6).box("#e8413a", 3.3, 0.2, 1.8, -9.8, y + 0.4, -6.6).box("#fff6e2", 0.7, 0.16, 1.2, -11, y + 0.58, -6.6);
  b.box("#a8653a", 1.6, 0.07, 0.8, -6.9, y + 0.72, -7.9).box("#a8653a", 0.07, 0.72, 0.7, -7.6, y, -7.9).box("#a8653a", 0.07, 0.72, 0.7, -6.2, y, -7.9);
  laptop(b, -6.9, y + 0.79, -7.9, Math.PI);
}

/** Year four: a whiteboard, a team, and tea. */
function workshop(b, hang) {
  const y = FL[3];
  hang(5.6, 2.05, -1.1, y + 1.97, BACK + 0.2, (c, w, h) => {
    c.fillStyle = "#fbfdfb"; c.fillRect(0, 0, w, h); c.strokeStyle = "#8a8f96"; c.lineWidth = h * 0.04; c.strokeRect(0, 0, w, h);
    c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = h * 0.016;
    const steps = signs.college.flow, bw = w * 0.18;
    steps.forEach((s, i) => {
      const x = w * (0.13 + (i % 4) * 0.245), v = h * 0.25, ink = ["#1c4f8c", "#1c4f8c", "#1c4f8c", "#c8323c"][i % 4];
      c.strokeStyle = c.fillStyle = ink; c.strokeRect(x - bw / 2, v - h * 0.11, bw, h * 0.22);
      fitText(c, s, bw * 0.88, h * 0.14, { stretch: "normal", weight: 700 }); c.fillText(s, x, v + h * 0.012);
      if (i < 3) { c.strokeStyle = "#23222b"; c.beginPath(); c.moveTo(x + bw / 2 + 4, v); c.lineTo(x + w * 0.245 - bw / 2 - 6, v); c.lineTo(x + w * 0.245 - bw / 2 - 16, v - 8); c.stroke(); }
    });
    // one of them can go back
    c.strokeStyle = "#c8323c"; c.beginPath(); c.moveTo(w * 0.62, h * 0.38); c.bezierCurveTo(w * 0.6, h * 0.58, w * 0.4, h * 0.58, w * 0.375, h * 0.39); c.stroke();
    [["#ffd83d", 0.06], ["#ff93ba", 0.17], ["#8fe0c0", 0.28], ["#ffd83d", 0.6], ["#8fd0ff", 0.71], ["#ff93ba", 0.82]].forEach(([color, x], i) => { c.fillStyle = color; c.fillRect(w * x, h * (0.66 + (i % 2) * 0.05), h * 0.23, h * 0.23); c.fillStyle = "rgb(35 34 43 / .6)"; for (let k = 0; k < 3; k++) c.fillRect(w * x + h * 0.035, h * (0.71 + (i % 2) * 0.05 + k * 0.045), h * (0.15 - k * 0.035), h * 0.014); });
  }, 1024);
  hang(3.2, 0.8, 4.5, y + 2.62, BACK + 0.2, (c, w, h) => { c.fillStyle = "#39457f"; c.fillRect(0, 0, w, h); c.fillStyle = "#ffc21f"; c.textAlign = "center"; c.textBaseline = "middle"; fitText(c, signs.college.event, w * 0.88, h * 0.72); c.fillText(signs.college.event, w / 2, h * 0.55); });
  for (let i = 0; i < 24; i++) {
    const dip = (k) => Math.sin(((k % 6) / 6) * Math.PI) * 0.26, x = -12.4 + i * 0.83, top = y + H - 0.62;
    b.ball("#ffe6a3", 0.08, x, top - dip(i), -1.2, { glow: true, jitter: 0 });
    if (i) b.bar("#23222b", [x - 0.83, top + 0.07 - dip(i - 1), -1.2], [x, top + 0.07 - dip(i), -1.2], 0.012);
  }
  // the table the team lives at
  b.box("#a8653a", 3.1, 0.08, 1.5, 4.5, y + 0.72, -4.4);
  for (const x of [3.1, 5.9]) b.box("#23222b", 0.08, 0.72, 1.3, x, y, -4.4);
  for (const [x, z, a, shirt, then, o] of [[3.8, -5.45, 0, SHIRTS[0], "type", {}], [5.2, -5.45, 0, SHIRTS[4], "type", { ...GIRL, extra: "#2c7a78" }], [6.35, -4.4, -Math.PI / 2, SHIRTS[5], undefined, {}]]) {
    person(b, x, z, shirt, { y, r: a, pose: "sit", seat: 0.48, top: 0.8, then, eyes: 0.15, ...o });
    stool(b, x, y, z, "#2c7a78");
  }
  laptop(b, 3.8, y + 0.8, -4.75); laptop(b, 5.2, y + 0.8, -4.75);
  for (const [x, z] of [[4.5, -4.6], [3.3, -4.1], [5.8, -4.0], [4.7, -4.0]]) b.cyl("#e9d3b0", 0.045, 0.11, x, y + 0.8, z).cyl("#b5662e", 0.04, 0.08, x, y + 0.815, z);
  person(b, -1.2, -7.0, SHIRTS[2], { y, r: Math.PI - 0.5, pose: "look", eyes: 0 });
}

/** A long name in two lines, broken where the longer one is shortest. */
function twoLines(text) {
  const words = text.split(" ");
  if (text.length < 18 || words.length < 2) return [text];
  const ways = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")]), long = (l) => Math.max(l[0].length, l[1].length);
  return ways.reduce((a, l) => (long(l) < long(a) ? l : a));
}

/** The roof, May 2026: gowns, caps in the air, and the lights left up from the fest. */
function rooftop(b, mats, inner, hang) {
  const y = FL[4], place = b.stack[b.stack.length - 1].clone(), yaw = road.yaw(CAMPUS.x);
  b.box("#d08461", RIGHT - LEFT, 0.03, 9, 0, y - 0.02, -4.5, { jitter: 0.03 }).box(ROSE, RIGHT - LEFT + 1, 1, 0.3, 0, y, BACK).box(ROSE, 0.3, 1, 9, LEFT, y, -4.5).box(ROSE, 0.3, 1, 9, RIGHT, y, -4.5);
  for (const [w, d, x, z] of [[RIGHT - LEFT + 1.2, 0.42, 0, BACK], [0.42, 9, LEFT, -4.5], [0.42, 9, RIGHT, -4.5]]) b.box("#ffe9d2", w, 0.1, d, x, y + 1, z, { jitter: 0 });
  // the room at the top of the stairs, with a door, and a corner behind the wall where nobody sees him change
  for (const [w, d, x, z] of [[5.4, 2.55, 10, -5.425], [0.08, 1.45, 7.34, -3.425], [0.625, 0.3, 7.6125, -2.85], [3.625, 1.45, 10.8875, -3.425]]) b.box(ROSE, w, 2.8, d, x, y, z, { jitter: 0 });
  b.box(ROSE, 1.15, 0.65, 0.3, 8.5, y + 2.15, -2.85, { jitter: 0 }).box("#ffe9d2", 5.8, 0.24, 4.6, 10, y + 2.8, -4.6).box(WALL, 1.4, 0.12, 0.2, 8.5, y + 2.15, -2.65);
  for (const [w, h, d, x, up, z] of [[1.7, 2.8, 0.04, 8.23, 0, -4.13], [0.04, 2.8, 1.15, 9.06, 0, -3.575], [0.04, 2.8, 1.15, 7.4, 0, -3.575], [1.7, 0.03, 1.15, 8.23, 0, -3.575], [1.7, 0.04, 1.15, 8.23, 2.5, -3.575]]) b.box("#2a1c22", w, h, d, x, y + up, z, { jitter: 0 });
  hang(3.2, 1.45, 10.95, y + 1.6, -2.62, (c, w, h) => {
    const G = c.createLinearGradient(0, 0, w, 0); G.addColorStop(0, "#ffc21f"); G.addColorStop(1, "#ff7f50"); c.fillStyle = G; c.fillRect(0, 0, w, h);
    c.fillStyle = "#43174f"; c.textAlign = "center"; c.textBaseline = "middle"; fitText(c, signs.college.fest, w * 0.88, h * 0.5); c.fillText(signs.college.fest, w / 2, h * 0.54);
  });
  b.cyl("#23242b", 0.95, 1.6, 11, y + 3.04, -5, { fine: true });
  // the college's name, on a curved board like the one on its front
  const W = 7.9, TALL = 2.25, X = 1.7, { name, local } = signs.college, lines = local ? [local, name.toUpperCase()] : twoLines(name);
  for (const x of [-2.4, 2.4]) b.box("#4a4f55", 0.16, 3.4, 0.16, X + x, y, -8.95);
  const board = hang(W, TALL, X, y + 3.95, -8.5, (c, w, h) => {
    c.fillStyle = `#${ROSE.getHexString()}`; c.fillRect(0, 0, w, h);
    // the joints between the panels
    c.fillStyle = "rgb(70 20 26 / .28)"; for (let k = 1; k < 9; k++) c.fillRect((w * k) / 9, 0, 3, h);
    c.fillStyle = "#ffe9d2"; c.fillRect(0, 0, w, h * 0.035); c.fillRect(0, h * 0.965, w, h * 0.035);
    c.fillStyle = "#fffaf0"; c.textAlign = "center"; c.textBaseline = "middle";
    if (local) fitText(c, lines[0], w * 0.9, h * 0.44, { family: "Anek Kannada", stretch: "normal" });
    else fitText(c, lines.reduce((p, q) => (q.length > p.length ? q : p)), w * 0.92, h * (lines.length > 1 ? 0.38 : 0.6));
    c.fillText(lines[0], w / 2, h * (lines.length > 1 ? 0.33 : 0.54));
    if (local) fitText(c, lines[1], w * 0.92, h * 0.32, { stretch: "normal" });
    if (lines[1]) c.fillText(lines[1], w / 2, h * 0.73);
  }, 1024, false, 24);
  const bend = board.geo.attributes.position;
  for (let k = 0; k < bend.count; k++) bend.setZ(k, -(bend.getX(k) ** 2) / 26);
  board.geo.computeVertexNormals();
  // festoon lights over the party
  for (const [x0, z0, x1, z1] of [[-12.6, -0.6, 7.6, -2.8], [-12.6, -6.4, 7.6, -3.4]]) for (let k = 0; k <= 16; k++) {
    const at = (q) => { const t = q / 16; return [x0 + (x1 - x0) * t, y + 5.8 - 1.1 * smooth(0.55, 1, t) - Math.sin(((t * 2) % 1) * Math.PI) * 0.5, z0 + (z1 - z0) * t]; };
    const [x, v, z] = at(k);
    b.ball(["#ffd76a", "#ff8f6a", "#fff3c8"][k % 3], 0.11, x, v - 0.1, z, { glow: true });
    if (k) b.bar("#3a2430", at(k - 1), [x, v, z], 0.016);
  }
  for (const z of [-0.6, -6.4]) b.bar("#4a4f55", [-12.6, y, z], [-12.6, y + 5.8, z], 0.05);
  for (const z of [-2.8, -3.4]) b.bar("#4a4f55", [7.6, y + 3, z], [7.6, y + 4.7, z], 0.04);

  const GOWN = "#26305c", crowd = [[-3, -4.9, 0.3], [-1.1, -3.7, 0.35], [0.5, -5.2, 0.15], [4, -5.3, -0.2], [4.6, -3.3, -0.4], [6.2, -4.9, -0.5], [-4.8, -3.2, 0.5]];
  const people = crowd.map(([x, z, a], i) => person(b, x, z, GOWN, { y, r: a, pose: "cheer", wear: "gown", cap: true, legs: ["#33405e", "#f7f1df"][i % 2], extra: ["#c8323c", "#3aa66a", "#2f77a8"][i % 3], towel: true, hair: i % 3 === 1 ? "plaits" : "short", dye: i % 3 === 1 ? undefined : "#17100f", eyes: 0.4 }));
  // he comes out of the door in his gown, and joins them
  const far = DOOR.getLength(), p0 = new THREE.Vector3(), p1 = new THREE.Vector3();
  const him = person(b, 0, 0, MY_SHIRT, {
    y, pose: "cheer", speed: "run", wear: "gown", sleeves: true, cap: true, towel: true, extra: "#b4281c", legs: "#33405e", close: true, eyes: 2,
    path(t, who) {
      DOOR.getPointAt(him.k, p0); DOOR.getTangentAt(him.k, p1);
      p0.applyMatrix4(place);
      const turn = smooth(0.9, 1, him.k);
      who.dist = him.k * far; who.going = smooth(0.12, 0.34, him.k) * (1 - turn); // small steps until the gown is through the door
      who.at(p0.x, p0.y, p0.z, yaw + Math.atan2(p1.x, p1.z) * (1 - turn) + 0.1 * turn);
    },
  });
  him.k = 0;
  people.push(him);
  const hands = [...crowd.map(([x, z]) => [x, z]), [2.3, -2.2]];

  // caps: up, a turn or two, and back into the hands
  const cb = new Builder(405).box("#161b30", 0.44, 0.025, 0.44, 0, 0.1, 0, { r: [0, 0.6, 0] }).cyl("#161b30", 0.15, 0.12, 0, 0, 0).bar(MY_SHIRT, [0, 0.13, 0], [0.24, 0.1, 0.1], 0.012).bar(MY_SHIRT, [0.24, 0.1, 0.1], [0.27, -0.12, 0.12], 0.016);
  const caps = new THREE.InstancedMesh(cb.geometry(), mats.lit, people.length), o = new THREE.Object3D();
  caps.frustumCulled = false; caps.castShadow = true;
  inner.add(caps);
  const paper = confetti(y);
  inner.add(paper.mesh);
  const ROUND = 5.2, UP = 2.1;
  return (t, e) => {
    him.k = smooth(...GOWNED, e);
    him.shown = e > GOWNED[0];
    const there = him.k > 0.97;
    paper.set(smooth(3.55, 3.95, e) * (1 - smooth(4.6, 4.9, e)));
    people.forEach((p, i) => {
      const n = i * 0.13, u = ((((t - n) % ROUND) + ROUND) % ROUND) / UP, high = u < 1 && (i < crowd.length || there);
      p.wears("cap", !high);
      p.do(u < 1.15 ? "cheer" : i % 3 === 1 ? "clap" : i % 3 === 2 ? "wave" : "talk");
      const [x, z] = hands[i];
      o.position.set(x + Math.sin(i * 9) * 0.5 * Math.sin(u * Math.PI), y + 1.95 + 4 * u * (1 - u) * (2.2 + (i % 3) * 0.45), z + 0.1);
      o.rotation.set(u * 7 + i, u * 9, Math.sin(u * 5 + i) * 0.6);
      o.scale.setScalar(high ? 1.15 : 0);
      o.updateMatrix(); caps.setMatrixAt(i, o.matrix);
    });
    caps.instanceMatrix.needsUpdate = true;
  };
}

/** Bits of coloured paper, falling round and round over the roof. */
function confetti(y) {
  const n = 170, pos = new Float32Array(n * 18), off = new Float32Array(n * 18), col = new Float32Array(n * 18), r = rng(406), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const p = [-6 + r() * 15, r() * 8, -7.6 + r() * 7.6], s = 0.04 + r() * 0.045;
    c.set(["#ffc21f", "#ff7fa8", "#4fc3c0", "#fff1d6", "#e8413a"][i % 5]);
    [[-1, -1.6], [1, -1.6], [-1, 1.6], [1, -1.6], [1, 1.6], [-1, 1.6]].forEach(([u, v], k) => { const j = (i * 6 + k) * 3; pos.set(p, j); off.set([u * s, v * s, i], j); col.set([c.r, c.g, c.b], j); });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("off", new THREE.BufferAttribute(off, 3)); geo.setAttribute("tint", new THREE.BufferAttribute(col, 3));
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uA: { value: 0 } },
    vertexShader: `attribute vec3 off, tint; uniform float uTime, uA; varying vec3 vC;
      void main(){ float i = off.z, t = uTime; vec3 p = position; p.y = mod(p.y - t*(.8 + mod(i, 7.)*.09), 8.) + ${y.toFixed(1)}; p.x += sin(t*1.3 + i)*.35;
        float a = t*(2. + mod(i, 5.)*.5) + i, b = t*3.1 + i*2.; vec2 q = off.xy * uA;
        p += vec3(q.x*cos(a), q.y*cos(b), q.x*sin(a) + q.y*sin(b)); vC = tint*(.75 + .4*abs(cos(b)));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.);
      #include <colorspace_fragment>
    }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return { mesh, set(a) { mat.uniforms.uA.value = a; mesh.visible = a > 0.01; } };
}

/** A wing of the building beside the part that is cut open: panels, pairs of windows, and the dark strip where its stairs are. */
function wing(b, r, x, w, z, strip) {
  const h = FL[4] + 1, front = z + 4;
  b.box(ROSE, w, h, 8, x, 0, z, { jitter: 0.01 }).box(DEEP, w + 0.06, FL[1] - 0.3, 8.06, x, 0, z, { jitter: 0.02 }).box("#ffe9d2", w + 0.3, 0.16, 8.3, x, h, z, { jitter: 0 });
  // the joints between the panels
  for (let y = FL[1] + 0.9; y < h - 0.4; y += 1.23) b.panel(DEEP, w, 0.05, x, y, front + 0.02, { jitter: 0 });
  for (let k = 1; k * 1.75 < w; k++) b.panel(DEEP, 0.05, h - FL[1], x - w / 2 + k * 1.75, FL[1], front + 0.02, { jitter: 0 });
  if (strip !== undefined) b.panel("#6b2329", 1.05, h - 1.2, x + strip, 0.4, front + 0.04, { jitter: 0.02 });
  const pairs = Math.max(1, Math.floor(w / 3.4));
  for (let f = 0; f < 4; f++) for (let p = 0; p < pairs; p++) {
    const at = x - w / 2 + (p + 0.5) * (w / pairs);
    if (strip !== undefined && Math.abs(at - x - strip) < 1.6) continue;
    const on = r() < 0.4;
    b.panel("#fff6ea", 2.15, 1.75, at, FL[f] + 0.95, front + 0.05, { jitter: 0 });
    for (const s of [-0.53, 0.53]) b.panel(on ? "#ffdf98" : "#9fc6c9", 0.88, 1.5, at + s, FL[f] + 1.07, front + 0.08, { glow: on, jitter: 0.02 }).panel("#fff6ea", 0.05, 1.5, at + s, FL[f] + 1.07, front + 0.1, { jitter: 0 });
  }
}

/** The forecourt: steps, flower pots, and people on their way in. */
function outside(b, r) {
  wing(b, r, -18.7, 9.9, -5.1, 1.5);
  wing(b, r, -27.4, 7.4, -3.6);
  wing(b, r, 18.1, 8.7, -5.1, -1.2);
  wing(b, r, 26, 7, -3.6);
  // the low brick planters along the front
  for (const [x, w] of [[-21, 15], [21, 13]]) { b.box("#a5523f", w, 0.75, 1.5, x, 0, 1.3, { jitter: 0.05 }).box("#4f8a45", w - 0.3, 0.12, 1.2, x, 0.75, 1.3); for (let k = 0; k < w * 1.4; k++) b.ball(["#3f9a4c", "#5fb548", "#d86aa0"][k % 5 === 3 ? 2 : k % 2], [0.42, 0.34, 0.42], x - w / 2 + 0.5 + r() * (w - 1), 1 + r() * 0.12, 1 + r() * 0.6, { rough: true }); }
  b.box("#c9b8a4", 60, 0.2, 5.6, -0.8, 0, 3.1, { jitter: 0.03 });
  for (let i = 0; i < 3; i++) b.box("#fff1d6", 3 - i * 0.2, 0.14, 0.9 - i * 0.28, 9.6, 0.1 + i * 0.1, 0.8 - i * 0.12);
  for (const x of [-11, -8, 12.4]) { b.cyl("#c8683a", 0.42, 0.6, x, 0.2, 1.6, { fine: true }); for (let i = 0; i < 6; i++) b.ball(["#3f9a4c", "#5fb548"][i % 2], [0.4, 0.5, 0.4], x + Math.cos(i) * 0.3, 1.05 + r() * 0.35, 1.6 + Math.sin(i) * 0.3, { rough: true }); }
  const M = b.stack[b.stack.length - 1].clone();
  for (const [x0, x1, z, i] of [[-16, 11, 3.6, 0], [15, -9, 2.7, 1]]) anyone(b, 0, 0, SHIRTS[i * 3], { bag: true, extra: "#2c3a5e", wear: i ? "kurta" : "trousers", hair: i ? "plaits" : "short", legs: i ? "#f7f1df" : "#33405e", path: stroll((k, out) => out.set(x0 + (x1 - x0) * k, 0.2, z).applyMatrix4(M), Math.abs(x1 - x0), { speed: 1.2, rest: 3, start: i * 0.4 }) });
}

/** Up the stairs in the yellow shirt, by scroll. */
function runner(b, base, yaw) {
  const here = new THREE.Vector3(), ahead = new THREE.Vector3(), foot = new THREE.Vector3(), rise = H / 22;
  let way = WAYS[0], d = 0, e = -1;
  // the height of the step in front of a foot
  const floor = (a) => { along(way, clamp(d + a, 0, way.long), foot); const f = foot.y - FL[0], k = f % H; return (k < 0.01 || k > H - 0.01 ? foot.y : FL[0] + Math.ceil(f / rise - 0.01) * rise) - here.y; };
  const him = person(b, 0, 0, MY_SHIRT, {
    pose: "sit", ...PLACES[0].how, speed: "run", legs: "#2d3f66", bag: true, extra: "#b4281c", close: true, eyes: 0.6, light: 0.3, lamp: 0.42,
    path(t, me) {
      const [i, k] = progress(e);
      way = WAYS[i]; d = k * way.long;
      along(way, d, here); along(way, Math.min(way.long, d + 0.55), ahead);
      const up = here.y - FL[0], step = (up % H > 0.03 && up % H < H - 0.03) || Math.abs(ahead.y - here.y) > 0.03;
      me.floor = step ? floor : null;
      const go = smooth(0, 0.05, k) * (1 - smooth(0.955, 1, k)), rest = PLACES[clamp(k < 0.5 ? i - 1 : i, 0, 3)].turn;
      let head = Math.atan2(ahead.x - here.x, ahead.z - here.z);
      head += Math.atan2(Math.sin(rest - head), Math.cos(rest - head)) * (1 - go);
      me.going = go; me.dist = d;
      const y = here.y;
      here.applyMatrix4(base);
      me.at(here.x, here.y, here.z, yaw + head);
      here.y = y;
    },
  });
  return (now) => {
    e = now;
    const [i, k] = progress(e), at = WAYS[i].at, { move, how } = PLACES[clamp(Math.round(e), 0, 3)];
    him.shown = i < 4 || k * at[at.length - 1] < at[at.length - 2] - 0.2; // from the top of the last stairs the gown takes over
    him.do(move, how);
    him.wears("bag", e < -0.02);
    him.wears("idcard", e > 1.5);
  };
}
