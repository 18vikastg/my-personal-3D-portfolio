import * as THREE from "three";
import { Builder, MY_SHIRT, beside, fitText, rng, road, sign } from "../kit";
import { plants, scatter, wood } from "../land";
import { U } from "../look";
import { person } from "../people";
import { STOP } from "../route";
import { signs } from "../../story";

/** A hoarding over the road, painted for the paper. */
export function hoarding(mats) {
  const g = new THREE.Group();
  const b = new Builder(101);
  const X = 786, Z = -20;
  b.roadside(X, Z);
  b.box("#5a4a78", 24, 9, 10, 0, 0, -2).box("#eadfd0", 24.4, 0.4, 10.4, 0, 9, -2);
  for (let i = 0; i < 7; i++) for (let f = 0; f < 2; f++) b.box((i + f) % 3 ? "#ffcf7a" : "#243a60", 1.6, 1.8, 0.2, -10 + i * 3.3, 1.6 + f * 3.6, 3, { glow: (i + f) % 3 > 0, jitter: 0 });
  for (let x = -11; x <= 11; x += 3.6) {
    b.bar("#2b2338", [x, 9.4, 0], [x, 21, 0], 0.16).bar("#2b2338", [x, 9.4, -4], [x, 20.6, -0.2], 0.12);
    if (x < 10) b.bar("#2b2338", [x, 9.8, -0.2], [x + 3.6, 14, -0.2], 0.08);
  }
  for (const y of [10.6, 15, 20.8]) b.bar("#2b2338", [-12.4, y, -0.2], [12.4, y, -0.2], 0.1);
  for (let i = 0; i < 5; i++) { const x = -10 + i * 5; b.bar("#2b2338", [x, 10.8, 0.2], [x, 10.2, 2.4], 0.06).box("#fff6cf", 0.8, 0.25, 0.4, x, 10.2, 2.4, { glow: true }); }
  b.box("#8a6a50", 25, 0.14, 1.2, 0, 10.4, 0.7);
  b.end();
  // on the ledge, in the light of his own hoarding
  b.roadside(X, Z);
  const me = person(b, 9.4, 0.95, MY_SHIRT, { y: 10.54, r: -0.25, pose: "wave", close: true, light: 0.9, eyes: 2 });
  b.end();
  g.add(b.build(mats));

  const poster = sign(24, 10, (c, w, h) => {
    c.fillStyle = "#ffc42b"; c.fillRect(0, 0, w, h);
    // sun rays, the way cinema hoardings do it
    c.save(); c.translate(w * 0.8, h * 0.62);
    for (let i = 0; i < 28; i++) { c.fillStyle = i % 2 ? "#ff9f1c" : "#ffc42b"; c.beginPath(); c.moveTo(0, 0); const a = (i / 28) * Math.PI * 2; c.arc(0, 0, w, a, a + Math.PI / 14); c.fill(); }
    c.restore();
    c.fillStyle = "#c81e2b"; c.beginPath(); c.arc(w * 0.8, h * 0.55, h * 0.36, 0, 7); c.fill();
    c.fillStyle = "#fff3d6"; c.textAlign = "center"; c.textBaseline = "middle";
    const { big, small, number, caption } = signs.hoarding;
    fitText(c, number, w * 0.25, h * 0.26); c.fillText(number, w * 0.8, h * 0.52);
    fitText(c, caption, w * 0.23, h * 0.09, { stretch: "normal", weight: 600 }); c.fillText(caption, w * 0.8, h * 0.7);
    c.textAlign = "left"; c.fillStyle = "#4a0d2a";
    fitText(c, big[0], w * 0.5, h * 0.46); c.fillText(big[0], w * 0.045, h * 0.25);
    c.fillStyle = "#c81e2b";
    fitText(c, big[1], w * 0.55, h * 0.46); c.fillText(big[1], w * 0.045, h * 0.59);
    c.fillStyle = "#4a0d2a";
    fitText(c, small, w * 0.5, h * 0.14, { weight: 700 }); c.fillText(small, w * 0.048, h * 0.87);
  }, 1536);
  const m = new THREE.Mesh(poster.geo, mats.signMat(poster.tex, true));
  beside(X, Z + 0.25, 15.8, m.position); m.rotation.y = road.yaw(X);
  g.add(m);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), halo("#ffb84a", 0.35));
  beside(X, Z - 1.5, 16, glow.position); glow.rotation.y = road.yaw(X);
  g.add(glow);
  return { group: g, from: 690, to: 890, update({ t }) { me.do(t % 9 < 4.5 ? "wave" : "cheer"); } };
}

/** A soft round light. `hole` leaves the middle dark: half its width and height, as a part of the whole. */
export function halo(color, a, hole = [0, 0]) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { c: { value: new THREE.Color(color) }, a: { value: a }, hole: { value: new THREE.Vector2(...hole) } },
    vertexShader: `varying vec2 v; void main(){ v=uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 c; uniform float a; uniform vec2 hole; varying vec2 v; void main(){ float d = max(0., 1.-length(v)); if (abs(v.x) < hole.x && abs(v.y) < hole.y) discard; gl_FragColor = vec4(c*d*d*a, 1.); }`,
  });
}

/** The picture house. The camera goes in through the doors and into the screen. */
export const CINEMA = 856;
export function cinema(mats) {
  const g = new THREE.Group();
  const b = new Builder(111);
  b.roadside(CINEMA, -12);
  const RED = "#8f1620", CR = "#ffe9c2";
  // front, with an opening in the middle
  b.box(RED, 11, 13, 3, -9.5, 0, 0).box(RED, 11, 13, 3, 9.5, 0, 0).box(RED, 8.2, 8, 3, 0, 5, 0);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.box(i % 2 ? "#b3222b" : CR, 0.5, 15 + i * 0.8, 3.3 + i * 0.1, s * (5.2 + i * 0.72), 0, 0);
  b.box("#b3222b", 7, 5.5, 2.6, 0, 13, 0).box(CR, 7.6, 0.4, 3, 0, 18.4, 0);
  for (const s of [-1, 1]) { b.box("#5f0d16", 6, 0.5, 3.4, s * 11.9, 13, 0); for (let k = 0; k < 3; k++) b.box("#ffd27a", 1.1, 1.8, 0.1, s * (10 + k * 1.9), 8.8, 1.5, { glow: true, jitter: 0 }); }
  // canopy
  b.box("#3a0a12", 17, 0.9, 4.6, 0, 4.6, 3.4).box("#5b2413", 16.4, 0.08, 4.2, 0, 4.54, 3.4, { glow: true, jitter: 0 });
  // none in the middle row, where the camera walks in
  for (let i = 0; i < 15; i++) for (let k = 0; k < 4; k++) if (i !== 7) b.ball("#ffe39a", 0.13, -7.7 + i * 1.1, 4.5, 1.9 + k, { glow: true });
  for (let i = 0; i < 34; i++) b.ball(i % 2 ? "#fff3c8" : "#ff9a5a", 0.13, -8.4 + i * 0.51, 4.72, 5.75, { glow: true });
  for (let i = 0; i < 34; i++) b.ball(i % 2 ? "#ff9a5a" : "#fff3c8", 0.13, -8.4 + i * 0.51, 5.4, 5.75, { glow: true });
  // ticket window and queue
  b.box("#2c0a10", 2.6, 3, 0.4, -6.6, 0, 1.6).box("#ffd27a", 1.6, 1.1, 0.1, -6.6, 1.5, 1.82, { glow: true, jitter: 0 });
  [["#e9a0b4", "saree"], ["#f2b0a0"], ["#f7f1df"], ["#5a7fc4"]].forEach(([c, wear], i) => person(b, -6.4 - i * 0.2, 2.8 + i * 0.95, c, { y: 0.1, r: Math.PI + (i === 1 ? 0.5 : 0), pose: ["talk", "stand", "look", "stand"][i], light: 0.45, wear, legs: wear ? "#7d2b5a" : "#2b2a44", hair: wear ? "bun" : "short" }));
  // holding the door open for you
  person(b, 3.1, 3.4, MY_SHIRT, { y: 0.1, r: -0.1, pose: "wave", close: true, light: 0.6, eyes: 2 });
  person(b, 5.8, 4.6, "#3aa66a", { y: 0.1, r: 1.3, pose: "talk", light: 0.45 }); person(b, 6.8, 4.8, "#f7f1df", { y: 0.1, r: -1.5, pose: "talk", light: 0.45 });
  // doors folded back
  for (const s of [-1, 1]) b.box("#5b1a16", 0.16, 4.4, 1.9, s * 3.9, 0, 2.2);

  // the hall behind
  b.at(0, 0, -1.5);
  b.box("#1c0508", 26, 0.1, 40, 0, 0, -21).box("#240609", 0.4, 14, 40, -13, 0, -21).box("#240609", 0.4, 14, 40, 13, 0, -21).box("#180407", 26, 0.4, 40, 0, 14, -21);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.box("#5f0d16", 0.3, 12, 2.4, s * 12.7, 0.5, -6 - i * 6).ball("#ff7a4a", [0.12, 0.35, 0.3], s * 12.4, 5, -9 - i * 6, { glow: true });
  for (let row = 0; row < 9; row++) for (let i = 0; i < 16; i++) {
    const x = (i - 7.5) * 1.25 + (i < 8 ? -1.1 : 1.1), z = -9 - row * 2.3;
    b.box("#7d1219", 0.98, 1.2, 0.26, x, 0.3, z).box("#5f0d16", 0.98, 0.3, 0.8, x, 0.45, z - 0.4);
    if ((i * 7 + row * 5) % 6 === 0) b.ball("#120306", [0.26, 0.3, 0.26], x, 1.8, z - 0.1);
  }
  b.box("#0a0103", 25, 13, 0.3, 0, 0.5, -40.6);
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) b.box(k % 2 ? "#7d1219" : "#5f0d16", 0.6, 12.4, 0.6, s * (10 + k * 0.52), 0.4, -39.8 + (k % 2) * 0.25);
  b.end();
  b.end();
  g.add(b.build(mats, mats.facade));

  const top = sign(6.6, 4.6, (c, w, h) => {
    c.fillStyle = "#b3222b"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#ffe9c2"; c.textAlign = "center"; c.textBaseline = "middle";
    signs.cinema.name.forEach((word, i) => { fitText(c, word, w * 0.9, h * 0.44); c.fillText(word, w / 2, h * (0.32 + i * 0.38)); });
  }, 768);
  const tm = new THREE.Mesh(top.geo, mats.signMat(top.tex, true));
  beside(CINEMA, -10.62, 15.7, tm.position); tm.rotation.y = road.yaw(CINEMA);
  const mar = sign(16.4, 0.72, (c, w, h) => {
    c.fillStyle = "#fff3d6"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#8f1620"; c.textAlign = "center"; c.textBaseline = "middle";
    fitText(c, signs.cinema.showing, w * 0.96, h * 0.86, { weight: 700 });
    c.fillText(signs.cinema.showing, w / 2, h * 0.58);
  }, 1536);
  const mm = new THREE.Mesh(mar.geo, mats.signMat(mar.tex, true));
  beside(CINEMA, -6.25, 5.06, mm.position); mm.rotation.y = road.yaw(CINEMA);
  g.add(tm, mm);

  const SCREEN = [19.4, 10.06], show = projector(signs.cinema, ...SCREEN);
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.8), mats.signMat(show.poster, true));
    beside(CINEMA + s * 11, -10.35, 4.4, p.position); p.rotation.y = road.yaw(CINEMA);
    g.add(p);
  }
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(...SCREEN), show.screen);
  beside(CINEMA, -53.8, 6.6, screen.position); screen.rotation.y = road.yaw(CINEMA);
  // its light on the curtains and the walls, but not on itself
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(46, 30), halo("#fff", 0.5, SCREEN.map((v, i) => v / [46, 30][i])));
  spill.material.uniforms.c.value = show.light;
  beside(CINEMA, -53.4, 6.6, spill.position); spill.rotation.y = road.yaw(CINEMA);

  // projector beam: dust in the light, thinner towards its edges
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(9, 40, 40, 1, true).translate(0, -20, 0).rotateX(Math.PI / 2).scale(1, 0.62, 1),
    new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, light: { value: show.light } },
      vertexShader: `varying vec3 p, n, e; void main(){ p=position; vec4 q=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal; e=-q.xyz; gl_Position = projectionMatrix*q; }`,
      fragmentShader: `uniform float uTime; uniform vec3 light; varying vec3 p, n, e; void main(){ float d = .7+.3*sin(p.x*1.3+uTime)*sin(p.y*1.7-uTime*.7); float edge = pow(abs(dot(normalize(n), normalize(e))), 1.6); gl_FragColor = vec4((light + max(light.r, max(light.g, light.b))*.25)*.13*d*edge*(1.+p.z/40.*.6), 1.); }` })
  );
  beside(CINEMA, -14, 11.5, beam.position); beam.rotation.y = road.yaw(CINEMA); beam.rotation.x = -0.1;
  g.add(screen, spill, beam);
  return {
    group: g, from: 790, to: 925,
    update({ dt, b: beat, still, reel }) {
      beam.visible = spill.visible = beat > STOP.films + 0.2 && beat < STOP.film + 0.8;
      // the film is fetched on the way there, and starts as you walk in
      if (!still && !reel) show.update(dt, beat > STOP.films - 0.6, beat > STOP.films + 0.5 && beat < STOP.film + 0.9);
    },
    leave: show.stop,
  };
}

/**
 * What is on the cinema's screen: the poster, and once you are inside, the film.
 *   light  what it throws into the hall. While the film runs, that follows the film
 */
function projector({ poster, film, light = "#e01a20" }, width, height) {
  const u = { m: { value: null }, f: { value: null }, mPart: { value: new THREE.Vector2(1, 1) }, fPart: { value: new THREE.Vector2(1, 1) }, k: { value: 0 }, uTime: U.uTime };
  /** Fills the screen with a picture of any shape, and keeps its middle. */
  const fill = (part, w, h) => { const wide = w / h / (width / height); part.value.set(Math.min(1, 1 / wide), Math.min(1, wide)); };
  const picture = new THREE.TextureLoader().load(poster, ({ image }) => fill(u.mPart, image.width, image.height));
  picture.colorSpace = THREE.SRGBColorSpace;
  u.m.value = picture;
  // The screen breathes like a projector
  const screen = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: `varying vec2 v; void main(){ v=uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D m, f; uniform vec2 mPart, fPart; uniform float uTime, k; varying vec2 v;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      void main(){
        vec3 a = texture2D(m, (v-.5)*(1. - .035*sin(uTime*.12))*mPart+.5).rgb*1.65;
        vec3 b = pow(texture2D(f, (v-.5)*fPart+.5).rgb, vec3(2.2))*1.15;
        // the poster goes dark before the film begins
        vec3 c = (k < .5 ? a*(1.-2.*k) : b*(2.*k-1.))*(.97 + .05*sin(uTime*17.)*sin(uTime*7.3));
        c += (h(v*900.+uTime)-.5)*(.004+.05*c);
        float s = smoothstep(.0025,.0,abs(v.x - h(vec2(floor(uTime*3.),1.)))) * step(.8,h(vec2(floor(uTime*3.),2.)));
        c += s*.1;
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });

  const own = new THREE.Color(light), now = own.clone(), seen = new THREE.Color();
  let video = null, eye = null, ready = false, rolling = false, wait = 0;
  const get = () => {
    video = Object.assign(document.createElement("video"), { src: film, muted: true, loop: true, playsInline: true, preload: "auto" });
    video.addEventListener("playing", () => { u.f.value = new THREE.VideoTexture(video); fill(u.fPart, video.videoWidth, video.videoHeight); ready = true; }, { once: true });
    eye = Object.assign(document.createElement("canvas"), { width: 4, height: 2 }).getContext("2d", { willReadFrequently: true });
    eye.imageSmoothingQuality = "high";
  };
  /** The colour the film has at the moment, on the whole: strong when it is bright. */
  const look = () => {
    eye.drawImage(video, 0, 0, 4, 2);
    const d = eye.getImageData(0, 0, 4, 2).data, sum = [0, 0, 0];
    for (let i = 0; i < d.length; i++) if (i % 4 < 3) sum[i % 4] += (d[i] / 255) ** 2.2 / 8;
    const top = Math.max(...sum, 1e-4);
    seen.setRGB(...sum).multiplyScalar(Math.min(1, 1.7 * Math.sqrt(top)) / top);
  };
  return {
    screen, poster: picture, light: now,
    /** `near`: time to get the film. `on`: time to show it, from the start. */
    update(dt, near, on) {
      if (!film || !(near || video)) return;
      if (!video) get();
      if (on !== rolling) {
        rolling = on;
        if (on) { video.currentTime = 0; video.play().catch(() => {}); } else video.pause();
      }
      const shown = on && ready;
      u.k.value = Math.min(1, Math.max(0, u.k.value + (shown ? dt : -dt) / 1.1));
      if (shown && (wait -= dt) < 0) { wait = 0.15; look(); }
      now.lerp(shown ? seen : own, 1 - Math.exp(-dt * 5));
    },
    /** Nobody is here any more. */
    stop() { if (rolling) { rolling = false; u.k.value = 0; video.pause(); } },
  };
}

/** Morning again, an open road, and a sign with nothing on it yet. */
export const GANTRY = 1056;
export function morning(mats) {
  const g = new THREE.Group();
  const r = rng(55);
  const trees = [], coco = [], tufts = [], pink = [];
  for (let i = 0; i < 330; i++) { const s = r() < 0.5 ? -1 : 1; trees.push({ x: 960 + r() * 520, d: s * (17 + r() ** 1.4 * 130), s: 0.6 + r() * 0.8, r: r() * 6 }); }
  for (let i = 0; i < 50; i++) { const s = r() < 0.5 ? -1 : 1; coco.push({ x: 970 + r() * 330, d: s * (11 + r() * 32), s: 0.85 + r() * 0.5, r: r() * 6 }); }
  for (let i = 0; i < 640; i++) { const s = r() < 0.5 ? -1 : 1; tufts.push({ x: 965 + r() * 300, d: s * (5.6 + r() * 20), s: 0.6 + r() * 0.8, r: r() * 6 }); }
  for (let i = 0; i < 22; i++) { const s = r() < 0.5 ? -1 : 1; pink.push({ x: 1030 + r() * 200, d: s * (11 + r() * 16), s: 0.8 + r() * 0.35, r: r() * 6 }); }
  g.add(wood(mats, trees, 8, "#57893f", "#83a849"), scatter(plants.coconut(), mats.leaf, coco, 0.1), scatter(plants.tuft("#7fa045", "#d9b54a"), mats.leaf, tufts, 0.2, false), scatter(plants.trumpet(), mats.lit, pink, 0.08));

  const b = new Builder(121);
  b.roadside(GANTRY, 0, 0, 0);
  for (const z of [-7.4, 7.4]) b.box("#8f9aa3", 0.5, 11.6, 0.5, 0, 0, z).box("#c9c2b4", 1.4, 0.7, 1.4, 0, 0, z);
  for (const y of [8.2, 11.2]) b.box("#8f9aa3", 0.3, 0.3, 15.2, 0.35, y, 0);
  for (let i = 0; i < 9; i++) b.bar("#8f9aa3", [0.35, 8.3, -7.2 + i * 1.6], [0.35, 11.3, -5.6 + i * 1.6 > 7.4 ? 7.2 : -5.6 + i * 1.6], 0.07);
  b.box("#e9efe6", 0.2, 5.0, 13.2, -0.1, 7.2, 0);
  b.end();
  g.add(b.build(mats));
  let name = "";
  const draw = (c, w, h) => {
    c.fillStyle = "#0b6b45"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "#fffaf0"; c.lineWidth = h * 0.018; c.beginPath(); c.roundRect(h * 0.045, h * 0.045, w - h * 0.09, h - h * 0.09, h * 0.07); c.stroke();
    c.fillStyle = "#fffaf0"; c.textBaseline = "middle"; c.textAlign = "left";
    if (signs.next.local) {
      fitText(c, signs.next.local, w * 0.4, h * 0.2, { family: "Anek Kannada", stretch: "normal", weight: 600 });
      c.fillText(signs.next.local, w * 0.07, h * 0.23);
    }
    c.textAlign = signs.next.local ? "right" : "center";
    fitText(c, signs.next.name, w * 0.38, h * 0.2, { stretch: "normal", weight: 600 });
    c.fillText(signs.next.name, w * (signs.next.local ? 0.93 : 0.5), h * 0.23);
    c.textAlign = "center";
    c.fillStyle = "#ffd83d";
    fitText(c, name || signs.next.empty, w * 0.86, h * 0.5);
    c.fillText(name || signs.next.empty, w / 2, h * 0.64);
  };
  const sg = sign(12.8, 4.6, draw, 1536);
  const m = new THREE.Mesh(sg.geo, mats.signMat(sg.tex, true));
  beside(GANTRY, 0, 9.7, m.position);
  m.position.x -= 0.25;
  m.rotation.y = road.yaw(GANTRY) - Math.PI / 2;
  g.add(m);

  return { group: g, from: 890, to: 2000, setName(n) { name = n; sg.paint(); }, update() {} };
}
