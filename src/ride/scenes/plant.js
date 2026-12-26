import * as THREE from "three";
import { Builder, MY_SHIRT, beside, fitText, road, sign } from "../kit";
import { person, stroll } from "../people";
import { signs } from "../../story";

/** The plant: a medicine line on the night shift, with one batch waiting to be signed. */
export function plant(mats) {
  const g = new THREE.Group();
  const b = new Builder(91);
  const X = 694, W = 62, D = 20;
  b.roadside(X, -21);
  b.box("#b9c6d2", W, 0.5, D, 0, -0.1, 0).box("#e9f2f4", W, 11, 0.4, 0, 0.4, -D / 2, { jitter: 0.008 });
  for (const s of [-1, 1]) b.box("#dfe9ee", 0.4, 11, D, (s * W) / 2, 0.4, 0, { jitter: 0.008 });
  b.box("#2c4770", W + 1.5, 0.7, D + 1.5, 0, 11.4, 0).box("#f4c542", W + 1.6, 0.18, D + 1.6, 0, 11.3, 0);
  for (let i = 0; i <= 6; i++) { const x = -W / 2 + (i * W) / 6; b.box("#36537f", 0.28, 11, 0.28, x, 0.4, D / 2).box("#36537f", 0.2, 0.2, D, x, 10.6, 0); }
  b.box("#36537f", W, 0.18, 0.18, 0, 7.6, D / 2);
  for (let i = 0; i < 8; i++) b.box("#f4fbff", 4.6, 0.12, 0.5, -W / 2 + 3.9 + i * 7.75, 10.1, 1.5, { glow: true, jitter: 0 });
  // tanks and pipes at the back
  for (let i = 0; i < 6; i++) {
    const x = -25 + i * 5.2;
    b.cyl("#c9d6de", 1.7, 4.6, x, 1.2, -6, { fine: true }).ball("#dbe6ec", [1.7, 0.8, 1.7], x, 5.8, -6, { fine: true }).cyl("#3f7fae", 1.74, 0.4, x, 3.2, -6, { fine: true });
    for (const s of [-1, 1]) b.cyl("#6b7f92", 0.12, 1.3, x + s * 1.1, 0.4, -5);
    b.bar("#e8a13a", [x, 6.4, -6], [x, 8.4, -6], 0.14);
  }
  b.bar("#e8a13a", [-25, 8.4, -6], [22, 8.4, -6], 0.16).bar("#3f9f8a", [-25, 9.1, -7], [28, 9.1, -7], 0.16);
  // main belt, and the branch that runs beside it
  const belt = (x0, x1, z) => {
    b.box("#31486b", x1 - x0, 0.28, 1.5, (x0 + x1) / 2, 1.5, z).box("#8fa3b5", x1 - x0, 0.1, 1.7, (x0 + x1) / 2, 1.42, z);
    for (let x = x0 + 0.6; x < x1; x += 3) b.box("#6b7f92", 0.18, 1.1, 1.3, x, 0.4, z);
  };
  belt(-28, 29, 4); belt(-9, 6, 0.4);
  b.box("#31486b", 1.5, 0.28, 3.8, -9, 1.5, 2.2).box("#31486b", 1.5, 0.28, 3.8, 6, 1.5, 2.2);
  // stations the batch passes through
  const station = (x, z, c, w = 3) => { b.box(c, w, 0.5, 2.6, x, 3.7, z).box("#e9f2f4", w, 0.9, 2.3, x, 4.2, z); for (const s of [-1, 1]) for (const q of [-1, 1]) b.box("#8fa3b5", 0.2, 3.4, 0.2, x + (s * w) / 2.2, 0.4, z + q * 1.1); };
  station(-21, 4, "#2f77a8"); station(-14, 4, "#3f9f8a"); station(-1.5, 4, "#e8a13a", 4); station(-1.5, 0.4, "#d86aa0", 4); station(25, 4, "#2f77a8");
  // people on shift, in white coats and hair covers
  const crew = { wear: "coat", legs: "#dfe9ee", dye: "#bfe0ee", shoes: "#f7fbff", y: 0.4, light: 0.62, eyes: 0.2 };
  for (const [x, z, a, pose, top] of [[-24.5, 5.75, Math.PI, "work", 1.3], [-17, 5.75, Math.PI, "type", 1.3], [3.4, 5.75, Math.PI, "work", 1.3], [21, 5.75, Math.PI, "work", 1.3], [-6, -1.1, 0, "work", 1.3], [-12.4, -4.2, 0.4, "look"]]) person(b, x, z, "#f7fbff", { ...crew, r: a, pose, top });
  const stand = new THREE.Matrix4().copy(b.stack[b.stack.length - 1]);
  person(b, 0, 0, "#f7fbff", { ...crew, load: "phone", path: stroll((k, out) => out.set(-27 + k * 32, 0.4, 7.4).applyMatrix4(stand), 32, { speed: 0.9, rest: 5 }) });
  // the desk by the gate, and the one who wrote the software
  b.box("#31486b", 2.1, 0.12, 0.95, 12.9, 1.15, 6.9).box("#24385a", 0.12, 0.8, 0.8, 12.0, 0.4, 6.9).box("#24385a", 0.12, 0.8, 0.8, 13.8, 0.4, 6.9);
  b.at(12.9, 1.27, 6.9, 0.25).box("#22304a", 0.95, 0.04, 0.6, 0, 0, 0).box("#22304a", 0.95, 0.64, 0.05, 0, 0.02, 0.32, { r: [0.25, 0, 0] }).box("#8ff0dc", 0.86, 0.54, 0.03, 0, 0.08, 0.28, { glow: true, r: [0.25, 0, 0], jitter: 0 }).end();
  const me = person(b, 12.8, 6.05, MY_SHIRT, { y: 0.4, r: 0.12, pose: "type", top: 0.83, legs: "#2d3f66", close: true, light: 0.62, eyes: 2 });
  b.end();
  b.roadside(X, -10.2);
  for (let i = 0; i < 16; i++) b.box("#2f6b48", 2.6, 1, 0.9, -30 + i * 4, 0, 0, { jitter: 0.12 });
  b.end();
  g.add(b.build(mats, mats.hall));

  // the sign on the roof, on two lines
  const words = signs.plant.split(" "), cutAt = Math.ceil(words.length / 2), lines = [words.slice(0, cutAt).join(" "), words.slice(cutAt).join(" ")];
  const name = sign(17, 4.6, (c, w, h) => {
    c.fillStyle = "#ffc21f"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#14264a"; c.textAlign = "center"; c.textBaseline = "middle";
    const size = Math.min(...lines.map((l) => fitText(c, l, w * 0.92, h * 0.46)));
    lines.forEach((l, i) => { fitText(c, l, w, size); c.fillText(l, w / 2, h * (0.31 + i * 0.44)); });
  }, 1280);
  const nm = new THREE.Mesh(name.geo, mats.signMat(name.tex, true));
  beside(X + 7, -9.9, 14.4, nm.position); nm.rotation.y = road.yaw(X + 7);
  const back = new Builder(1);
  back.roadside(X + 7, -10.2);
  for (const x of [-7, 0, 7]) back.bar("#2b2338", [x, 11.6, 0], [x, 16.6, 0], 0.14).bar("#2b2338", [x, 11.6, -3], [x, 15.6, -0.1], 0.1);
  back.end();
  g.add(back.build(mats));
  g.add(nm);

  // Moving batches
  const cb = new Builder(92);
  cb.box("#c98a4a", 1.2, 0.35, 1.1, 0, 0, 0);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) cb.cyl("#fffdf4", 0.14, 0.45, -0.38 + i * 0.38, 0.35, -0.34 + j * 0.34).cyl(["#e8413a", "#2f77a8", "#f2b22d"][j], 0.12, 0.14, -0.38 + i * 0.38, 0.8, -0.34 + j * 0.34);
  const crateGeo = cb.geometry();
  const holder = new THREE.Group();
  beside(X, -21, 0, holder.position); holder.rotation.y = road.yaw(X);
  g.add(holder);
  const crates = Array.from({ length: 15 }, () => { const m = new THREE.Mesh(crateGeo, mats.hall); holder.add(m); return m; });
  const arm = new THREE.Group();
  const ab = new Builder(1);
  for (let i = 0; i < 5; i++) ab.box(i % 2 ? "#fff3d6" : "#d3261f", 0.62, 0.22, 0.14, -0.3 - i * 0.62, 0, 0);
  arm.add(ab.build(mats, mats.hall));
  arm.position.set(16.2, 2.6, 5.1);
  holder.add(arm);
  const lampM = new THREE.MeshBasicMaterial({ color: "#ffb52e" });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), lampM);
  lamp.position.set(16.4, 3.9, 5.1);
  const post = new Builder(1); post.box("#36537f", 0.3, 3.3, 0.3, 16.4, 0.4, 5.1);
  holder.add(lamp, post.build(mats, mats.hall));

  let open = 0, flow = 0;
  const amber = new THREE.Color("#ffb52e"), green = new THREE.Color("#4ff08a");
  return {
    group: g, from: 590, to: 830,
    update({ dt, signed }) {
      me.do(signed ? "cheer" : "type");
      open += ((signed ? 1 : 0) - open) * Math.min(1, dt * 4);
      flow += dt;
      arm.rotation.z = -open * 1.25;
      lampM.color.copy(amber).lerp(green, open);
      lamp.scale.setScalar(1 + (1 - open) * 0.12 * Math.sin(flow * 5));
      const gate = 14.6;
      const u = signed ? (signed.t = (signed.t || 0) + dt) : 0;
      crates.forEach((m, i) => {
        let x, z = 4;
        if (i < 9) { // coming up the line, queueing at the gate
          const slot = gate - i * 1.7;
          x = Math.min(slot, slot - 0) + u * 2.6;
          if (x > 28) x = -28 + ((x - 28) % 56);
          if (!signed && i > 4) x = slot - 1.2 + Math.sin(flow * 0.8 + i) * 0.12;
        } else if (i < 12) { x = -8.5 + ((flow * 1.4 + (i - 9) * 4.6) % 14); z = 0.4; }
        else { x = 17 + ((flow * 1.6 + (i - 12) * 4) % 11.5); }
        m.position.set(x, 1.78, z);
      });
    },
  };
}
