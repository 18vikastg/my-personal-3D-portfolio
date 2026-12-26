import * as THREE from "three";
import { Film } from "../film";
import { Builder, MY_SHIRT, beside, fitText, road, sign } from "../kit";
import { person } from "../people";
import { STOP } from "../route";
import { signs } from "../../story";
import { halo } from "./night";

/** The stall where the reels are made: a phone on a tripod that really films, and lights that follow the music. */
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
  const mx = -1.5, mz = -1, tx = 0.6, tz = 1.5, up = 2.2;
  const me = person(b, mx, mz, MY_SHIRT, { y: 0.3, r: Math.atan2(tx - mx, tz - mz), pose: "talk", close: true, seed: 0.05, light: 0.6, eyes: 0 });

  // tripod, phone and ring light
  for (let k = 0; k < 3; k++) b.bar("#15131c", [tx, 1.2, tz], [tx + Math.cos(k * 2.09 + 0.5) * 0.62, 0.28, tz + Math.sin(k * 2.09 + 0.5) * 0.62], 0.032);
  b.bar("#15131c", [tx, 1.1, tz], [tx, up - PHONE.h / 2, tz], 0.035);
  b.end();
  // three people have stopped to watch
  b.roadside(STALL, -7.1, 0.28);
  person(b, 4.3, 0.4, "#e9a0b4", { r: Math.PI + 0.55, wear: "saree", legs: "#1f6f8a", hair: "bun", eyes: 0 });
  person(b, 5.4, -0.1, "#f7f1df", { r: Math.PI + 0.75, pose: "look", eyes: 0 });
  person(b, 5.0, 1.1, "#3aa66a", { r: Math.PI + 0.7, s: 0.7, pose: "clap", wear: "shorts", eyes: 0 });
  b.end();
  g.add(b.build(mats));

  // the filming phone faces him, with a ring of light around it, and its screen faces the street
  const rig = new THREE.Group();
  beside(STALL, -9.4, 0, rig.position); rig.rotation.y = road.yaw(STALL);
  const cam = new THREE.Group();
  cam.position.set(tx, up, tz);
  cam.lookAt(mx, up - 0.06, mz);
  const cb = new Builder(1);
  cb.add(slab(PHONE.w, PHONE.h, 0.07, 0.07), "#15131c", [0, 0, -0.035], [0, 0, 0], 1, { jitter: 0 }).box("#2c2838", 0.2, 0.2, 0.03, 0.12, PHONE.h / 2 - 0.28, 0.05);
  cb.add(new THREE.TorusGeometry(0.82, 0.075, 12, 72), "#fff4d8", [0, 0, 0.02], [0, 0, 0], 1, { glow: true, jitter: 0 });
  cb.bar("#15131c", [0, -PHONE.h / 2, 0], [0, -0.82, 0], 0.03);
  cam.add(cb.build(mats));
  const show = finder(signs.stall.film);
  show.mesh.position.z = -0.0365; show.mesh.rotation.y = Math.PI;
  show.lens.position.copy(cam.position); show.lens.lookAt(mx, 1.62, mz);
  cam.add(show.mesh);
  rig.add(cam, show.lens);
  const light = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), halo("#ffe9c0", 0.5));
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
    group: g, from: 470, to: 760, leave: show.stop, view: show,
    /** Two beats a second, the way a song would drive it. */
    update({ t, horn, b: now, still }) {
      show.update(now, t, still);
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

/** The phone on the tripod, and how big its screen is. */
const PHONE = { w: 0.6, h: 1.22 }, GLASS = [0.54, 1.16];

/** A flat box with round corners, seen from the front. */
function slab(w, h, d, r) {
  const x = w / 2 - r, y = h / 2 - r, s = new THREE.Shape();
  s.absarc(x, y, r, 0, Math.PI / 2).absarc(-x, y, r, Math.PI / 2, Math.PI).absarc(-x, -y, r, Math.PI, Math.PI * 1.5).absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2);
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 6 });
}

/**
 * What is on that phone: your reel, or as long as there is none, what the phone
 * sees at this moment. The ride films it for that, with `lens`, onto `target`.
 */
function finder(src) {
  const [w, h] = GLASS, reel = new Film(src);
  const target = src ? null : new THREE.WebGLRenderTarget(368, 790, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: false });
  const lens = new THREE.PerspectiveCamera(27, w / h, 0.2, 30);
  let began = null, shown = -1;
  // the camera app: a red dot and the time, and the button that starts it all
  const app = sign(w, h, () => {}, 368);
  const paint = (sec) => app.paint((c, W, H) => {
    const mid = W / 2, low = H - 92;
    c.textAlign = "center"; c.textBaseline = "middle";
    c.fillStyle = "#e5342b"; c.beginPath(); c.roundRect(mid - 62, 30, 124, 42, 21); c.fill();
    c.fillStyle = "#fff"; c.beginPath(); c.arc(mid - 38, 51, 8, 0, 7); c.fill();
    c.font = '700 28px "Anek"'; c.fillText(`${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`, mid + 14, 53);
    const dark = c.createLinearGradient(0, H - 220, 0, H); dark.addColorStop(0, "rgba(10,4,18,0)"); dark.addColorStop(1, "rgba(10,4,18,.75)");
    c.fillStyle = dark; c.fillRect(0, H - 220, W, 220);
    c.lineWidth = 7; c.strokeStyle = "#fff"; c.beginPath(); c.arc(mid, low, 44, 0, 7); c.stroke();
    c.fillStyle = "#e5342b"; c.beginPath(); c.roundRect(mid - 17, low - 17, 34, 34, 8); c.fill();
    c.fillStyle = "#ffc21f"; c.beginPath(); c.roundRect(38, low - 24, 48, 48, 12); c.fill();
    c.lineWidth = 5; c.beginPath(); c.arc(W - 62, low, 21, 0.9, 5.6); c.stroke();
    c.fillStyle = "#fff"; c.beginPath(); c.moveTo(W - 58, low - 12); c.lineTo(W - 34, low - 8); c.lineTo(W - 40, low - 31); c.fill();
  });
  const u = { m: { value: target && target.texture }, app: { value: app.tex }, part: { value: new THREE.Vector2(1, 1) }, film: { value: 0 } };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `uniform sampler2D m, app; uniform vec2 part; uniform float film; varying vec2 v;
      void main(){
        vec2 q = max(abs(v-.5)*vec2(${w},${h}) - vec2(${w},${h})*.5 + .05, 0.);
        if (length(q) > .05) discard;
        vec3 c = texture2D(m, (v-.5)*part+.5).rgb;
        vec4 a = texture2D(app, v);
        c = film > .5 ? pow(c, vec3(2.2)) : mix(c*1.25, a.rgb, a.a);
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  return {
    mesh, lens, target,
    /** Is there something to film? Only while somebody is looking. */
    on: false,
    update(beat, t, still) {
      const near = Math.abs(beat - STOP.reels) < 0.6;
      this.on = near && !src;
      if (src) {
        if (!still) reel.run(Math.abs(beat - STOP.reels) < 1.4, near, true);
        if (reel.picture && !u.film.value) {
          const wide = reel.video.videoWidth / reel.video.videoHeight / (w / h);
          u.part.value.set(Math.min(1, 1 / wide), Math.min(1, wide)); u.m.value = reel.picture; u.film.value = 1;
        }
        return;
      }
      if (!near) { began = null; return; }
      began ??= t;
      const sec = still ? 12 : Math.floor(t - began);
      if (sec !== shown) paint((shown = sec));
    },
    stop() { reel.stop(); },
  };
}
