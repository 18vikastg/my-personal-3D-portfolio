import * as THREE from "three";
import { Builder, beside, fitText, rng, road, sign } from "../kit";
import { ground, plants, scatter, wood } from "../land";
import { STOP } from "../route";
import { CAMPUS } from "./campus";
import { signs } from "../../story";

/** The college stands here, and in front of it the camera needs room. */
const taken = (x, d) => d > -40 && d < 44 && Math.abs(x - CAMPUS.x) < 24;

/** The highway across the plains: wind turbines, boulders, a painted lorry. */
export function highway(mats) {
  const g = new THREE.Group();
  const r = rng(9);
  const bl = [], tf = [], co = [], bushes = [];
  for (let i = 0; i < 190; i++) { const s = r() < 0.72 ? -1 : 1; bl.push({ x: 262 + r() * 185, d: s * (13 + r() * 85), s: 0.4 + r() ** 3 * 2.4, r: r() * 6 }); }
  for (let i = 0; i < 520; i++) { const s = r() < 0.6 ? -1 : 1, x = 255 + r() * 185, d = s * (6 + r() * 34); if (d > 0 && Math.abs(x - 351) < 4) continue; tf.push({ x, d, s: 0.6 + r() * 0.8, r: r() * 6 }); }
  for (let i = 0; i < 26; i++) co.push({ x: 285 + r() * 140, d: -(24 + r() * 40), s: 0.8 + r() * 0.5, r: r() * 6 });
  for (let i = 0; i < 90; i++) bushes.push({ x: 270 + r() * 165, d: -(16 + r() * 110), s: 0.3 + r() * 0.4, r: r() * 6 });
  const [rocks, grass, palms, scrub] = [bl, tf, co, bushes].map((list) => list.filter((p) => !taken(p.x, p.d)));
  g.add(scatter(plants.boulder(), mats.lit, rocks, 0.12), scatter(plants.tuft("#b98a32", "#e3b64a"), mats.leaf, grass, 0.2, false), scatter(plants.coconut(), mats.leaf, palms, 0.1), wood(mats, scrub, 6, "#7f8a3a", "#a59b3f"));

  const b = new Builder(31), towers = new Builder(32);
  const rotors = [];
  for (const [x, d, s] of [[278, -96, 1.1], [304, -128, 1.25], [326, -92, 1], [352, -118, 1.2], [380, -96, 1.05], [404, -130, 1.2]]) {
    const y = ground(x, d);
    towers.roadside(x, d, y - 1).at(0, 0, 0, 0, s);
    towers.add(new THREE.CylinderGeometry(0.42, 0.95, 32, 10), "#fff6e6", [0, 16, 0]).box("#fff6e6", 1.2, 1.2, 3, 0, 31.5, 0.3).end().end();
    const rb = new Builder(1);
    rb.ball("#e9ddc9", 0.7, 0, 0, 0);
    for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; rb.box("#fffaf0", 0.85, 13, 0.2, -Math.sin(a) * 6.8, Math.cos(a) * 6.8 - 6.5, 0, { r: [0, 0, a] }); }
    const m = rb.build(mats);
    beside(x, d, y - 1 + 32.1 * s, m.position);
    m.position.z += 2.1 * s;
    m.scale.setScalar(s);
    rotors.push(m);
    g.add(m);
  }
  g.add(towers.build(mats));
  // power line
  let prev = null;
  for (let x = 256; x < 390; x += 24) {
    b.roadside(x, -13);
    b.box("#5a4238", 0.2, 8, 0.2, 0, 0, 0).box("#5a4238", 0.16, 0.16, 2, 0, 7.3, 0);
    b.end();
    const here = [-0.8, 0.8].map((z) => beside(x, -13 + z, 7.45));
    if (prev) here.forEach((h, i) => {
      let q = prev[i];
      for (let k = 1; k <= 5; k++) { const p = prev[i].clone().lerp(h, k / 5); p.y -= Math.sin((k / 5) * Math.PI) * 0.9; b.bar("#3b2b2a", q.toArray(), p.toArray(), 0.022); q = p; }
      if (i) for (let k = 0; k < 6; k++) { const p = prev[1].clone().lerp(h, 0.3 + k * 0.06); p.y -= 0.72; b.ball("#33242a", [0.13, 0.17, 0.11], p.x, p.y, p.z); }
    });
    prev = here;
  }
  // milestone
  b.roadside(350, 7.4);
  b.box("#fffaf0", 1.5, 1.35, 0.42, 0, 0, 0).add(new THREE.CylinderGeometry(0.75, 0.75, 0.42, 16, 1, false, 0, Math.PI), "#ffc21f", [0, 1.35, 0], [Math.PI / 2, -Math.PI / 2, 0]);
  b.end();
  g.add(b.build(mats));
  const ms = sign(1.4, 1.3, (c, w, h) => {
    c.fillStyle = "#fffaf0"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#1a1412"; c.textAlign = "center"; c.textBaseline = "middle";
    const { local, name, year } = signs.milestone;
    if (local) { fitText(c, local, w * 0.84, h * 0.3, { family: "Anek Kannada", stretch: "normal" }); c.fillText(local, w / 2, h * 0.2); }
    fitText(c, name, w * 0.84, h * 0.26, { stretch: "normal", weight: 700 });
    c.fillText(name, w / 2, h * (local ? 0.48 : 0.34));
    fitText(c, year, w * 0.8, h * 0.44, { stretch: "normal" });
    c.fillText(year, w / 2, h * 0.8);
  }, 256);
  const msm = new THREE.Mesh(ms.geo, mats.signMat(ms.tex));
  beside(350, 7.63, 0.68, msm.position);
  msm.rotation.y = road.yaw(350);
  g.add(msm);

  const truck = lorry(mats);
  g.add(truck);
  return {
    group: g, from: 180, to: 440, until: STOP.year4,
    update({ t, b: beat }) {
      rotors.forEach((m, i) => { m.rotation.z = -t * (0.7 + i * 0.05) - i; });
      const x = 412 - (beat - STOP.college + 1) * 92;
      truck.position.set(x, road.y(x), road.z(x) - road.lane(x));
      truck.rotation.y = road.yaw(x) + Math.PI;
    },
  };
}

/** An Indian goods lorry, facing +x. */
export function lorry(mats) {
  const b = new Builder(61);
  b.box("#e8731f", 1.9, 2.1, 2.3, 2.9, 0.9, 0).box("#ffcf3a", 2.0, 0.5, 2.4, 2.9, 2.95, 0).box("#1c4a50", 0.06, 0.85, 1.9, 3.87, 1.9, 0).box("#1c4a50", 0.9, 0.7, 2.34, 3.1, 1.95, 0);
  b.box("#3b2a2a", 7.4, 0.35, 2.1, 0, 0.6, 0).box("#1f6f8a", 5.2, 1.9, 2.4, -1.05, 0.95, 0);
  for (let i = 0; i < 6; i++) for (const z of [-1, 1]) b.box("#ffcf3a", 0.1, 1.9, 0.06, -3.5 + i * 0.98, 0.95, z * 1.21);
  for (const z of [-1, 1]) b.box("#e8413a", 5.2, 0.3, 0.06, -1.05, 1.75, z * 1.22);
  for (const [x, h] of [[-2.6, 0.7], [-1.3, 1], [0.1, 0.8]]) b.ball("#d9b56a", [1, h, 1.05], x, 2.8, 0);
  for (const x of [-2.4, 2.6]) for (const z of [-1, 1]) b.add(new THREE.CylinderGeometry(0.52, 0.52, 0.35, 14), "#1b1719", [x, 0.52, z], [Math.PI / 2, 0, 0]);
  b.box("#e8413a", 0.1, 1.9, 2.4, -3.68, 0.95, 0);
  const g = b.build(mats);
  const s = sign(2.3, 1.8, (c, w, h) => {
    c.fillStyle = "#e8413a"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "#ffcf3a"; c.lineWidth = 14; c.strokeRect(14, 14, w - 28, h - 28);
    c.fillStyle = "#fff3d6"; c.textAlign = "center"; c.textBaseline = "middle";
    [["HORN", 0.26], ["OK", 0.51], ["PLEASE", 0.76]].forEach(([x, y], i) => { c.fillStyle = i === 1 ? "#ffcf3a" : "#fff3d6"; fitText(c, x, w * 0.76, h * 0.25); c.fillText(x, w / 2, h * y); });
  }, 384);
  const m = new THREE.Mesh(s.geo, mats.signMat(s.tex));
  m.position.set(-3.75, 1.9, 0);
  m.rotation.y = -Math.PI / 2;
  g.add(m);
  return g;
}
