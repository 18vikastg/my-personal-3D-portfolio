import * as THREE from "three";
import { Builder, MY_SHIRT, beside, fitText, road, sign } from "../kit";
import { person } from "../people";
import { signs } from "../../story";
import { halo } from "./night";

/** The stall where the reels are made: a phone on a tripod, and lights that follow the music. */
export const STALL = 582.6;
export function stall(mats) {
  const g = new THREE.Group();
  const b = new Builder(131);
  const PLUM = "#3a1750", DARK = "#1c0c2b", WOOD = "#8a5a34";
  b.roadside(STALL, -9.4);

  // the building it leans against
  b.box("#7c4f9e", 15.4, 13.4, 9, 0, 0, -8.2, { jitter: 0.012 }).box("#fff3dc", 15.7, 0.3, 9.3, 0, 13.4, -8.2);
  for (let i = 0; i < 4; i++) b.box("#fff3dc", 1.5, 2.0, 0.1, -5.4 + i * 3.6, 8.2, -3.68).box(i % 3 ? "#ffd27a" : "#264a5c", 1.2, 1.7, 0.16, -5.4 + i * 3.6, 8.35, -3.68, { glow: i % 3 > 0, jitter: 0 });

  // one small room, open to the street
  b.box("#5b3322", 11.2, 0.3, 4.6, 0, 0.0, -1.2).box(PLUM, 11, 4.4, 0.2, 0, 0.3, -3.4).box(PLUM, 0.2, 4.4, 4.2, -5.5, 0.3, -1.3).box(PLUM, 0.2, 4.4, 4.2, 5.5, 0.3, -1.3).box(DARK, 11.4, 0.25, 4.8, 0, 4.7, -1.2);
  for (const x of [-5.5, 5.5]) b.box("#ffc21f", 0.34, 4.5, 0.34, x, 0.2, 1.0);

  // the desk: a laptop, a monitor, and an old tablet as the third screen
  b.box(WOOD, 4.7, 0.12, 1.2, 2.35, 1.15, -2.5).box("#5b3322", 0.14, 0.9, 1, 0.2, 0.3, -2.5).box("#5b3322", 0.14, 0.9, 1, 4.5, 0.3, -2.5);
  b.box("#221a2e", 1.75, 1.05, 0.08, 2.5, 1.62, -2.8).box("#221a2e", 0.5, 0.36, 0.3, 2.5, 1.27, -2.8).box("#79e6ff", 1.62, 0.92, 0.04, 2.5, 1.68, -2.74, { glow: true, jitter: 0 });
  b.box("#cfd6da", 1.05, 0.04, 0.72, 0.95, 1.27, -2.35).box("#cfd6da", 1.05, 0.7, 0.05, 0.95, 1.3, -2.72, { r: [-0.18, 0, 0] }).box("#ffe08a", 0.94, 0.58, 0.03, 0.95, 1.37, -2.68, { glow: true, r: [-0.18, 0, 0], jitter: 0 });
  b.at(4.0, 1.27, -2.45, -0.45).box("#15131c", 0.72, 0.98, 0.06, 0, 0.03, 0, { r: [-0.2, 0, 0] }).box("#ff8fb8", 0.62, 0.84, 0.03, 0, 0.1, 0.03, { glow: true, r: [-0.2, 0, 0], jitter: 0 }).end();
  for (let k = 0; k < 7; k++) b.box(["#1f5f77", "#4a2b7a", "#2f9e7a"][k % 3], 0.5 + ((k * 7) % 5) * 0.14, 0.05, 0.02, 2.18, 2.42 - k * 0.1, -2.71);
  // speakers, left and right
  for (const x of [-4.7, -3.5]) b.box("#15131c", 0.95, 1.9, 0.75, x, 0.3, -2.75).cyl("#4a4456", 0.33, 0.06, x, 0.85, -2.36, { r: [Math.PI / 2, 0, 0], fine: true }).cyl("#4a4456", 0.2, 0.06, x, 1.6, -2.36, { r: [Math.PI / 2, 0, 0], fine: true });

  // the lazy engineer, talking to the camera, with a phone he is about to fix
  const me = person(b, -0.9, -0.5, MY_SHIRT, { y: 0.3, r: 0.5, pose: "talk", close: true, seed: 0.05, light: 0.6, eyes: 0 });

  // tripod, phone and ring light
  const tx = 2.15, tz = 1.65;
  for (let k = 0; k < 3; k++) b.bar("#15131c", [tx, 1.5, tz], [tx + Math.cos(k * 2.09 + 0.5) * 0.62, 0.28, tz + Math.sin(k * 2.09 + 0.5) * 0.62], 0.032);
  b.bar("#15131c", [tx, 1.4, tz], [tx, 2.1, tz], 0.035);
  b.end();
  // three people have stopped to watch
  b.roadside(STALL, -7.1, 0.28);
  person(b, 4.3, 0.4, "#e9a0b4", { r: Math.PI + 0.55, wear: "saree", legs: "#1f6f8a", hair: "bun", eyes: 0 });
  person(b, 5.4, -0.1, "#f7f1df", { r: Math.PI + 0.75, pose: "look", eyes: 0 });
  person(b, 5.0, 1.1, "#3aa66a", { r: Math.PI + 0.7, s: 0.7, pose: "clap", wear: "shorts", eyes: 0 });
  b.end();
  g.add(b.build(mats));

  // the filming phone faces him, with a ring of light around it
  const rig = new THREE.Group();
  beside(STALL, -9.4, 0, rig.position); rig.rotation.y = road.yaw(STALL);
  const cam = new THREE.Group();
  cam.position.set(tx, 2.42, tz);
  cam.lookAt(-0.9, 2.2, -0.5);
  const cb = new Builder(1);
  cb.box("#15131c", 0.46, 0.86, 0.06, 0, -0.43, 0).box("#2c2838", 0.16, 0.16, 0.03, 0.1, 0.18, 0.045);
  cb.add(new THREE.TorusGeometry(0.72, 0.07, 8, 32), "#fff4d8", [0, 0, 0.02], [0, 0, 0], 1, { glow: true, jitter: 0 });
  // what the phone sees, on its back: him, and a red dot
  cb.box("#5b2f86", 0.4, 0.76, 0.02, 0, -0.38, -0.035, { glow: true, jitter: 0 }).box(MY_SHIRT, 0.17, 0.26, 0.02, -0.02, -0.33, -0.045, { glow: true, jitter: 0 }).ball("#8a5536", [0.065, 0.075, 0.02], -0.02, 0.01, -0.045, { glow: true }).ball("#ff3b2e", [0.03, 0.03, 0.02], 0.13, 0.3, -0.05, { glow: true });
  cam.add(cb.build(mats));
  rig.add(cam);
  const light = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), halo("#ffe9c0", 0.5));
  light.position.copy(cam.position); light.quaternion.copy(cam.quaternion);
  rig.add(light);

  // equaliser on the back wall, and tubes of light around the front
  const bars = [], tubes = [];
  const paint = (hex) => new THREE.MeshBasicMaterial({ color: hex, fog: false });
  const cube = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  for (let i = 0; i < 13; i++) { const m = new THREE.Mesh(cube, paint("#fff")); m.position.set(-2.55 + i * 0.42 - 0.6, 2.55, -3.27); m.scale.set(0.27, 1, 0.06); bars.push(m); rig.add(m); }
  for (const [x, y, z, w, h, d] of [[-5.5, 0.4, 1.2, 0.12, 4.3, 0.06], [5.5, 0.4, 1.2, 0.12, 4.3, 0.06], [0, 4.62, 1.24, 11.1, 0.12, 0.06], [0, 4.5, -3.2, 10.7, 0.08, 0.06]]) { const m = new THREE.Mesh(cube, paint("#fff")); m.position.set(x, y, z); m.scale.set(w, h, d); tubes.push(m); rig.add(m); }
  const wash = new THREE.Mesh(new THREE.PlaneGeometry(15, 8), halo("#ff4fa0", 0.55));
  wash.position.set(-0.6, 2.9, -3.2);
  rig.add(wash);
  g.add(rig);

  const s = sign(11.4, 2.1, (c, w, h) => {
    c.fillStyle = "#2a0f3d"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "#ffc21f"; c.lineWidth = h * 0.04; c.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h - h * 0.16);
    c.textAlign = "center"; c.textBaseline = "middle";
    const { local, name } = signs.stall;
    if (local) { c.fillStyle = "#ff8fc0"; fitText(c, local, w * 0.8, h * 0.36, { family: "Anek Kannada", stretch: "normal" }); c.fillText(local, w / 2, h * 0.29); }
    c.fillStyle = "#ffd15c"; fitText(c, name, w * 0.88, h * (local ? 0.46 : 0.7)); c.fillText(name, w / 2, h * (local ? 0.69 : 0.55));
  }, 1024);
  const m = new THREE.Mesh(s.geo, mats.signMat(s.tex, true));
  beside(STALL, -8.15, 6.0, m.position); m.rotation.y = road.yaw(STALL);
  g.add(m);

  const c = new THREE.Color();
  return {
    group: g, from: 470, to: 760,
    /** Two beats a second, the way a song would drive it. */
    update({ t, horn, b: now }) {
      me.do(horn > 0.05 || Math.floor((now * 7 + t) / 9) % 3 === 2 ? "wave" : "talk");
      const beat = Math.pow(1 - ((t * 2.05) % 1), 2.4) + horn;
      bars.forEach((x, i) => {
        const v = 0.25 + Math.abs(Math.sin(t * (2.3 + (i % 5) * 0.7) + i * 1.7)) * 0.75 + beat * 0.45 * (1 - Math.abs(i - 6) / 9);
        x.scale.y += (v * 0.95 - x.scale.y) * 0.35;
        x.material.color.setHSL((0.86 + i * 0.018 + t * 0.03) % 1, 0.95, 0.52 + beat * 0.12);
      });
      tubes.forEach((x, i) => x.material.color.copy(c.setHSL((0.55 + i * 0.07 + Math.floor(t * 2.05) * 0.13) % 1, 0.95, 0.42 + beat * 0.3)));
      wash.material.uniforms.c.value.setHSL((0.88 + Math.floor(t * 1.025) * 0.11) % 1, 0.9, 0.45);
      wash.material.uniforms.a.value = 0.3 + beat * 0.45;
    },
  };
}
