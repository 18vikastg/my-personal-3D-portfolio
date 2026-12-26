import * as THREE from "three";
import { Builder, MY_SHIRT, beside, fitText, rng, road, sign } from "../kit";
import { plants, scatter } from "../land";
import { person, stroll } from "../people";
import { STOP } from "../route";
import { screens } from "./screens";
import { shops } from "../../story";

const WALLS = ["#f2b134", "#3aa6a0", "#ef7f5a", "#5a7fc4", "#e9a0b4", "#8fbf6a", "#f4dcae", "#b889c9"];
const FIRST = 474, GAP = 15.5, ROOM = 7;
export const shopX = (i) => FIRST + i * GAP;
const SHIRTS = ["#e8413a", "#f7f1df", "#2f77a8", "#c8662b", "#3aa66a", "#d86aa0"];

/** A Bengaluru auto: yellow top, green body. Faces +x. */
export function auto(mats) {
  const b = new Builder(71);
  b.box("#1d7a46", 2.3, 0.75, 1.3, 0, 0.35, 0).box("#1d7a46", 0.5, 1, 1.0, 1.15, 0.35, 0).box("#ffc51c", 2.1, 0.16, 1.36, -0.1, 1.85, 0).box("#ffc51c", 0.08, 0.9, 1.3, -1.1, 1.0, 0);
  b.box("#223b40", 0.06, 0.6, 1.05, 1.02, 1.25, 0).box("#2a1c1c", 0.7, 0.4, 1.1, -0.6, 1.0, 0);
  for (const z of [-0.62, 0.62]) b.bar("#ffc51c", [0.95, 1.1, z], [0.8, 1.9, z], 0.04).bar("#ffc51c", [0, 1.05, z], [0, 1.9, z], 0.03);
  for (const [x, z] of [[1.15, 0], [-0.75, 0.6], [-0.75, -0.6]]) b.add(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 12), "#1b1719", [x, 0.3, z], [Math.PI / 2, 0, 0]);
  b.box("#fff2b0", 0.08, 0.2, 0.2, 1.43, 0.95, 0, { glow: true });
  return b.build(mats);
}

/** A plain city block with lit windows. `bare` is a part of its front without any: [half its width, from, to]. */
export function building(b, x, d, w, h, depth, color, r, opts = {}) {
  b.roadside(x, d);
  b.box(color, w, h, depth, 0, 0, 0, { jitter: 0.012 });
  b.box("#fff3dc", w + 0.3, 0.3, depth + 0.3, 0, h, 0);
  const floors = Math.floor((h - 4) / 3.1), cols = Math.max(2, Math.floor(w / 2.7));
  for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
    const wx = -w / 2 + (c + 0.5) * (w / cols), wy = 4.6 + f * 3.1;
    if (wy + 1.6 > h || (opts.bare && Math.abs(wx) < opts.bare[0] + 0.7 && wy + 1.6 > opts.bare[1] && wy < opts.bare[2])) continue;
    const on = r() < (opts.lit ?? 0.55);
    b.panel("#fff3dc", 1.36, 1.72, wx, wy - 0.1, depth / 2 + 0.05);
    b.panel(on ? ["#ffd27a", "#ffb95e", "#ffe6a3"][Math.floor(r() * 3)] : "#264a5c", 1.1, 1.45, wx, wy, depth / 2 + 0.08, { glow: on, jitter: 0 });
    if (r() < 0.3) b.box("#e9e4da", 0.8, 0.5, 0.4, wx, wy - 0.75, depth / 2 + 0.2);
    if (f > 0 && r() < 0.35) b.box(["#e8413a", "#2f77a8", "#f7f1df", "#f2b22d"][Math.floor(r() * 4)], 0.7, 0.9, 0.05, wx, wy - 1.05, depth / 2 + 0.55);
  }
  if (r() < 0.75) { b.cyl("#23242b", 0.85, 1.7, (r() - 0.5) * w * 0.5, h + 0.9, 0, { fine: true }); }
  if (r() < 0.5) b.bar("#54555e", [w * 0.3, h, 0], [w * 0.3, h + 3.4, 0], 0.04);
  b.end();
}

/** The street of shops. Each project has its own painted signboard and window. */
export function street(mats) {
  const g = new THREE.Group();
  const r = rng(77);
  const b = new Builder(78);
  // pavement
  for (let x = 432; x < 900; x += 4) { b.roadside(x + 2, -7.4); b.box("#d8b3a4", 3.95, 0.28, 3.4, 0, 0, 0, { jitter: 0.07 }).box(Math.floor(x / 4) % 2 ? "#ffcb2e" : "#2a2228", 3.95, 0.3, 0.25, 0, 0, 1.8); b.end(); }
  for (let x = 432; x < 900; x += 6) { b.roadside(x + 3, 7.2); b.box("#c79d94", 5.9, 0.25, 3, 0, 0, 0, { jitter: 0.06 }); b.end(); }

  const boards = [], films = screens(mats);
  shops.slice(0, ROOM).forEach((s, i) => {
    const x = shopX(i), wall = WALLS[i], h = 12.7 + ((i * 37) % 3) * 2.2;
    building(b, x, -14.5, 14, h, 10, wall, r, { lit: 0.6, bare: films.hang(b, s.id, x, -9.5) });
    b.roadside(x, -9.45);
    // shop opening, lit from inside
    b.box("#ffcf86", 9.6, 2.7, 0.1, 0, 0.35, 0.02, { glow: true, jitter: 0 }).box("#4b2a35", 10, 0.2, 0.3, 0, 3.05, 0.05);
    for (const px of [-5, 5]) b.box("#fff3dc", 0.4, 3.1, 0.35, px, 0, 0.05);
    for (let k = 0; k < 9; k++) b.box(k % 2 ? "#fff3dc" : ["#d3261f", "#14573a", "#1f4f93"][i % 3], 1.13, 0.1, 1.9, -4.5 + k * 1.13, 3.02, 0.95, { r: [0.32, 0, 0] });
    b.box("#3a2430", 9.2, 0.9, 0.7, 0, 0.3, 0.5).box("#c98a4a", 9.4, 0.12, 0.9, 0, 1.2, 0.5);
    (OUTSIDE[s.outside] || OUTSIDE.notices)(b, r);
    b.end();
    const sg = sign(12, 2.5, (c, w, hh) => {
      c.fillStyle = s.paint || "#14305f"; c.fillRect(0, 0, w, hh);
      c.strokeStyle = "#ffd15c"; c.lineWidth = hh * 0.035; c.strokeRect(hh * 0.07, hh * 0.07, w - hh * 0.14, hh - hh * 0.14);
      c.textAlign = "center"; c.textBaseline = "middle";
      if (s.local) {
        c.fillStyle = "#ffd15c";
        fitText(c, s.local, w * 0.84, hh * 0.4, { family: "Anek Kannada", stretch: "normal" });
        c.fillText(s.local, w / 2, hh * 0.31);
      }
      c.fillStyle = "#fff6e4";
      fitText(c, s.title, w * 0.86, hh * (s.local ? 0.34 : 0.62));
      c.fillText(s.title, w / 2, hh * (s.local ? 0.77 : 0.54));
    }, 1024);
    const m = new THREE.Mesh(sg.geo, mats.signMat(sg.tex, true));
    beside(x, -9.05, 4.55, m.position);
    m.rotation.set(0.06, road.yaw(x), 0, "YXZ");
    m.userData.shop = s.id;
    boards.push(m);
    g.add(m);
    b.roadside(x, -9.3); b.box("#4b2a35", 12.4, 2.8, 0.25, 0, 3.15, 0); for (const px of [-4, 0, 4]) { b.bar("#4b2a35", [px, 6, 0], [px, 6.3, 1.1], 0.04).ball("#fff0b8", 0.17, px, 6.2, 1.15, { glow: true }); } b.end();
  });

  // The rest of the block, before and after the shops, and a second row behind
  const spare = shops.length < ROOM ? Array.from({ length: ROOM - shops.length }, (_, k) => [shopX(ROOM - 1 - k), 14]) : [];
  for (const [x, w] of [[456, 14], [600, 15], ...spare]) building(b, x, -14.5, w, 11 + r() * 10, 10, WALLS[Math.floor(r() * 8)], r);
  const back = new Builder(79);
  for (let x = 428; x < 640; x += 15) building(back, x, -46 - r() * 8, 13, 20 + r() * 20, 10, WALLS[Math.floor(r() * 8)], r, { lit: 0.4 });
  for (let x = 420; x < 900; x += 19) building(back, x, -84 - r() * 14, 16, 26 + r() * 34, 12, ["#8a7fb0", "#a98bb0", "#7f8fb8"][Math.floor(r() * 3)], r, { lit: 0.35 });

  // The metro viaduct behind the shops
  for (let x = 430; x < 640; x += 14) { b.roadside(x, -28); b.cyl("#d8cfc8", 1, 13, 0, 0, 0, { fine: true }).box("#d8cfc8", 2.2, 1, 6, 0, 13, 0); b.end(); }
  for (let x = 424; x < 646; x += 6) { b.roadside(x + 3, -28); b.box("#e6ddd4", 6.05, 1.1, 7, 0, 14, 0).box("#f3ece2", 6.05, 1, 0.3, 0, 15.1, 3.4); b.end(); }

  // Lamps, festoon lights, people
  for (const x of [451, 482, 513, 544, 575, 606, 636, 664, 722, 752, 774, 806, 836, 880]) { b.roadside(x - 0.4, -5.9); b.bar("#453a4a", [0, 0, 0], [0, 7, 0], 0.08).bar("#453a4a", [0, 7, 0], [0, 7.4, 1.8], 0.06).box("#fff0b8", 0.3, 0.12, 0.8, 0, 7.3, 1.9, { glow: true }); b.end(); }
  for (let x = FIRST - GAP / 2; x < 580; x += GAP) for (let k = 0; k <= 12; k++) {
    const t = k / 12, p = beside(x + Math.sin(k) * 0.2, -9 + t * 16, 8.2 - Math.sin(t * Math.PI) * 1.5);
    b.ball(["#ffd76a", "#ff8f6a", "#fff3c8"][k % 3], 0.13, p.x, p.y, p.z, { glow: true });
    if (k) { const q = beside(x + Math.sin(k - 1) * 0.2, -9 + ((k - 1) / 12) * 16, 8.3 - Math.sin(((k - 1) / 12) * Math.PI) * 1.5); b.bar("#3a2430", q.toArray(), [p.x, p.y + 0.1, p.z], 0.02); }
  }
  // People: some walk past the shops, some stop to talk, some look at their phones
  const dress = (i) => i % 3 === 0 ? { wear: "saree", legs: ["#7d2b5a", "#1f6f8a", "#b4281c"][(i / 3) % 3 | 0], hair: "bun" } : i % 7 === 2 ? { wear: "kurta", legs: "#f7f1df", hair: "bun", extra: SHIRTS[(i + 3) % 6] } : { legs: ["#33405e", "#4a3a35", "#2c4a4a"][i % 3], bag: i % 5 === 1, extra: "#2c3a5e" };
  for (let i = 0; i < 18; i++) {
    const from = 436 + r() * 150, far = i % 4 !== 3, long = 26 + r() * 26, d = far ? -7.5 + r() * 1.5 : 6.9, back = r() < 0.5;
    const place = (k, out) => beside(from + (back ? 1 - k : k) * long, d, 0.28, out);
    person(b, 0, 0, SHIRTS[i % 6], { ...dress(i), load: i % 6 === 4 ? "phone" : undefined, path: stroll(place, long, { speed: 0.95 + r() * 0.5, rest: 1 + r() * 4, start: r() }) });
  }
  for (let i = 0; i < 9; i++) {
    const x = 440 + r() * 180;
    if (x > 574 && x < 592) continue;
    b.roadside(x, -7.3 + r() * 1.1, 0.28, r() * 6);
    if (i % 3 === 2) person(b, 0, 0, SHIRTS[i % 6], { ...dress(i + 1), pose: "look" });
    else { person(b, -0.42, 0, SHIRTS[i % 6], { ...dress(i), r: Math.PI / 2, pose: "talk", eyes: 0.3 }); person(b, 0.42, 0, SHIRTS[(i + 2) % 6], { ...dress(i + 1), r: -Math.PI / 2, pose: "talk", eyes: 0.3 }); }
    b.end();
  }
  // The one in yellow is up a ladder, still painting
  b.roadside(shopX(1) + 3.6, -7.9, 0.28);
  for (const k of [-0.28, 0.28]) b.bar("#c98a4a", [k, 0, 0.75], [k, 3.6, -0.55], 0.045);
  for (let k = 0; k < 7; k++) b.bar("#c98a4a", [-0.28, 0.4 + k * 0.45, 0.6 - k * 0.163], [0.28, 0.4 + k * 0.45, 0.6 - k * 0.163], 0.032);
  const brush = new Builder(2).bar("#7a4a2c", [0, 0.1, 0], [0, -0.18, 0], 0.02).box("#fff6e4", 0.09, 0.13, 0.04, 0, -0.3, 0).build(mats);
  g.add(brush);
  person(b, 0, 0.42, MY_SHIRT, { y: 1.72, r: Math.PI, pose: "paint", close: true, eyes: 0, tool: brush, load: "brush" });
  b.cyl("#e8413a", 0.15, 0.24, 0.42, 2.7, 0.1);
  b.end();
  g.add(b.build(mats), back.build(mats, mats.lit, false));

  const pink = [], coco = [];
  for (let i = 0; i < 12; i++) pink.push({ x: FIRST - 7.75 - 15.5 + i * 15.5, d: -6.7, y: 0.2, s: 0.58 + r() * 0.16, r: r() * 6 });
  for (const x of [648, 740, 748, 757, 766, 806, 814, 824, 890, 900]) pink.push({ x, d: -18 - r() * 26, y: 0, s: 0.9 + r() * 0.5, r: r() * 6 });
  for (let i = 0; i < 12; i++) coco.push({ x: 432 + r() * 205, d: -24 - r() * 12, y: 0, s: 1 + r() * 0.5, r: r() * 6 });
  g.add(scatter(plants.trumpet(), mats.lit, pink, 0.08), scatter(plants.coconut(), mats.leaf, coco, 0.1));

  // Metro train
  const tb = new Builder(80);
  for (let k = 0; k < 4; k++) {
    tb.box("#f3f0f2", 13, 2.6, 2.8, k * 13.6, 0, 0).box("#7a2f91", 13.05, 0.5, 2.86, k * 13.6, 0.4, 0).box("#7a2f91", 13.05, 0.25, 2.86, k * 13.6, 2.2, 0);
    for (let w = 0; w < 6; w++) tb.box("#ffe09a", 1.4, 0.95, 2.9, k * 13.6 - 5 + w * 2, 1.05, 0, { glow: true, jitter: 0 });
  }
  const train = tb.build(mats);
  g.add(train, films.build());

  const autos = [0, 1, 2, 3].map(() => { const a = auto(mats); g.add(a); return a; });
  return {
    group: g, from: 357, to: 910, boards, leave: films.stop,
    update({ t, dt, b: beat, still, cue }) {
      films.update(dt, beat > STOP.college, !still && beat > STOP.work - 0.8 && beat < STOP.reels + 0.4, cue);
      const k = ((t * 17) % 420) + 330;
      beside(k, -28, 15.2, train.position);
      train.rotation.y = road.yaw(k);
      train.visible = k > 412 && k < 610;
      autos.forEach((a, i) => {
        const back = i % 2 === 0;
        const x = back ? 640 - ((t * (5 + i) + i * 60) % 230) : [0, 545, 0, 600][i];
        beside(x, back ? 2.2 : -4.9, 0, a.position);
        a.rotation.y = road.yaw(x) + (back ? Math.PI : 0);
      });
    },
  };
}

/** What stands outside each shop, to say what the project does. */
const OUTSIDE = {
  /** Sacks of spice, a balance, and the first customer. */
  spices(b) {
    [["#c8321f", -3.9], ["#e8a21c", -2.7], ["#7a4a24", -1.5], ["#6d8f3a", -0.3], ["#d9b06a", 0.9]].forEach(([c, x], k) => {
      b.cyl("#e6d2a8", 0.52, 0.75, x, 0.28, 2.2 + (k % 2) * 0.12, { fine: true, jitter: 0.05 }).add(new THREE.TorusGeometry(0.5, 0.09, 6, 16), "#d3bb8c", [x, 1.03, 2.2 + (k % 2) * 0.12], [Math.PI / 2, 0, 0]);
      b.add(new THREE.ConeGeometry(0.46, 0.42, 14), c, [x, 1.22, 2.2 + (k % 2) * 0.12], [0, 0, 0], 1, { jitter: 0.12 });
    });
    // strings of red chillies under the awning
    for (const x of [-4.4, 4.4]) for (let k = 0; k < 9; k++) b.ball("#d3261f", [0.13, 0.2, 0.13], x + Math.sin(k * 2) * 0.05, 2.7 - k * 0.19, 1.6);
    b.bar("#8c98a0", [3.1, 1.32, 0.9], [3.1, 2.2, 0.9], 0.03).bar("#8c98a0", [2.6, 2.15, 0.9], [3.6, 2.15, 0.9], 0.025).cyl("#d8962c", 0.26, 0.05, 2.6, 1.62, 0.9, { fine: true }).cyl("#d8962c", 0.26, 0.05, 3.6, 1.62, 0.9, { fine: true });
    for (const x of [2.6, 3.6]) b.bar("#8c98a0", [x, 2.15, 0.9], [x, 1.66, 0.9], 0.012);
    person(b, 2.4, 3.5, "#c2476b", { r: Math.PI + 0.3, y: 0.28, wear: "saree", legs: "#1f6f8a", hair: "bun", pose: "talk" });
    person(b, 2.1, -0.3, "#f7f1df", { y: 0.35, pose: "talk", light: 0.5 });
  },
  /** A red post box, and the mail that goes in it. */
  post(b, r) {
    b.cyl("#d3261f", 0.62, 1.7, -3.4, 0.3, 2.3, { fine: true }).ball("#d3261f", [0.7, 0.3, 0.7], -3.4, 2.02, 2.3, { fine: true }).box("#1b1012", 0.62, 0.1, 0.2, -3.4, 1.6, 2.87).box("#fff6e4", 0.5, 0.36, 0.06, -3.4, 1.05, 2.93);
    for (let k = 0; k < 9; k++) b.box(["#fff7e2", "#f6d9a8", "#cfe3ee"][k % 3], 0.62, 0.03, 0.42, -2.4 + r() * 1.8, 0.31 + k * 0.03, 2.1 + r() * 0.9, { r: [0, r() * 3, 0] });
  },
  /** A notice board, with students in front of it. */
  notices(b) {
    b.box("#5b3322", 3.4, 2, 0.15, 3.2, 0.8, 2.3).box("#2c6e63", 3.1, 1.7, 0.2, 3.2, 0.95, 2.3);
    for (let k = 0; k < 7; k++) b.box(["#fff7e2", "#ffd76a", "#bfe0ee"][k % 3], 0.55, 0.65, 0.24, 2.05 + (k % 4) * 0.75, 1.1 + Math.floor(k / 4) * 0.8, 2.3);
    ["#f7f1df", "#2f77a8", "#e8413a"].forEach((c, k) => person(b, 1.6 + k * 1.2, 3.4, c, { y: 0.28, r: Math.PI + (k - 1) * 0.3, pose: k === 1 ? "talk" : "stand", eyes: 0, idcard: true, bag: k !== 1, extra: "#2f77a8", hair: k === 2 ? "bun" : "short", wear: k === 2 ? "kurta" : "trousers" }));
  },
  /** A line of people, a token board, and the one who can’t wait. */
  queue(b) {
    ["#e9a0b4", "#f7f1df", "#5a7fc4", "#8fbf6a"].forEach((c, k) => person(b, -4.1 + k * 1.15, 2.6, c, { y: 0.28, r: Math.PI / 2, pose: k % 2 ? "look" : "stand", hair: k ? "short" : "grey" }));
    b.box("#2f77a8", 0.62, 0.1, 0.6, 1.4, 0.72, 2.6).box("#2f77a8", 0.08, 0.62, 0.6, 1.1, 0.78, 2.6);
    for (const z of [2.25, 2.95]) b.add(new THREE.TorusGeometry(0.34, 0.035, 5, 18), "#1b1719", [1.35, 0.64, z]);
    person(b, 1.35, 2.6, "#d86aa0", { y: 0.28, r: Math.PI / 2, pose: "sit", seat: 0.54, hair: "grey" });
    b.box("#1b1012", 1.6, 0.9, 0.2, 3.4, 2.05, 1.6).box("#ff5a3c", 0.9, 0.5, 0.24, 3.4, 2.25, 1.6, { glow: true });
    b.box("#fff", 0.9, 0.9, 0.1, 4.5, 1.7, 0.4).box("#d3261f", 0.22, 0.6, 0.14, 4.5, 1.85, 0.4).box("#d3261f", 0.6, 0.22, 0.14, 4.5, 2.04, 0.4);
  },
  /** Two chairs and a table between them. */
  interview(b) {
    b.box("#7b4a2c", 1.9, 0.1, 1, 0, 1.0, 2.6).box("#5b3322", 0.12, 0.75, 0.8, -0.8, 0.3, 2.6).box("#5b3322", 0.12, 0.75, 0.8, 0.8, 0.3, 2.6);
    for (const s of [-1, 1]) b.box("#a3171c", 0.6, 0.08, 0.6, s * 1.55, 0.72, 2.6).box("#a3171c", 0.08, 0.8, 0.6, s * 1.85, 0.75, 2.6);
    person(b, -1.55, 2.6, "#f7f1df", { r: Math.PI / 2, y: 0.28, pose: "sit", seat: 0.52, top: 0.82, eyes: 0.2 });
    person(b, 1.55, 2.6, "#1f4f93", { r: -Math.PI / 2, y: 0.28, pose: "sit", seat: 0.52, top: 0.82, then: "write", wear: "kurta", hair: "bun", eyes: 0.2 });
    b.box("#fff7e2", 0.4, 0.02, 0.5, 0.1, 1.1, 2.6);
  },
  /** A half-painted poster on an easel. */
  easel(b) {
    b.bar("#7b4a2c", [-3.9, 0.3, 2.4], [-3.4, 3, 2.1], 0.06).bar("#7b4a2c", [-2.1, 0.3, 2.4], [-2.6, 3, 2.1], 0.06);
    b.box("#fff7e2", 2.4, 1.9, 0.08, -3, 1.0, 2.35).ball("#f2b22d", [0.5, 0.5, 0.05], -3.4, 2.2, 2.4).box("#ef7f5a", 1.2, 0.5, 0.1, -2.6, 1.25, 2.36).box("#2f77a8", 0.7, 0.8, 0.1, -3.7, 1.15, 2.36);
    person(b, -2.7, 3.05, "#3aa66a", { r: Math.PI - 0.25, y: 0.28, pose: "paint", eyes: 0 });
    ["#e8413a", "#2f77a8", "#f2b22d"].forEach((c, k) => b.cyl(c, 0.16, 0.3, -2.4 + k * 0.4, 0.3, 3.1));
  },
  /** Arcade machines. */
  arcade(b) {
    for (const x of [-3.2, -1.9]) b.box("#2c1f4a", 1.05, 1.9, 0.9, x, 0.3, 2.1).box("#ffcb2e", 1.1, 0.35, 0.95, x, 2.1, 2.1, { glow: true }).box("#53e0c0", 0.8, 0.6, 0.06, x, 1.35, 2.56, { glow: true }).box("#e8413a", 0.9, 0.12, 0.4, x, 1.05, 2.7);
    person(b, -3.2, 3.12, "#35a7c9", { r: Math.PI, y: 0.28, pose: "type", top: 0.86, eyes: 0 });
    person(b, -1.8, 3.6, "#e9a0b4", { r: Math.PI + 0.5, y: 0.28, s: 0.74, pose: "cheer", wear: "shorts", eyes: 0 });
  },
};
