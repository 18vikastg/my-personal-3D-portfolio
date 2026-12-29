import * as THREE from "three";
import { Builder, MY_SHIRT, beside, fitText, rng, road, sign, smooth } from "../kit";
import { TERRACES, garden, ground, plants, scatter, wood } from "../land";
import { U, mood } from "../look";
import { person, stroll } from "../people";
import { STOP } from "../route";
import { signs } from "../../story";
import { handset } from "./phone";
import { halo } from "./night";

const TILE = "#b8452b", TILE2 = "#a13a25", WOOD = "#5b3322", LIME = "#fff0cf", BASE = "#b5482f";
export const HOUSE = 118, SCHOOL = 200;
const TWIN_SHIRT = "#35a7c9";

/** The village: paddies in the rain, tiled houses, and a phone tower much too far away. */
export function villageScene(mats) {
  const g = new THREE.Group();
  const r = rng(42);
  const b = new Builder(21);

  const crop = paddies(b, mats, r);
  g.add(crop.group);
  greenery(g, mats, r);
  const home = house(b, mats);
  g.add(home.group);
  for (const [x, d, s, wall] of [[146, -24, 0.86, "#cfe3d2"], [164, -37, 0.8, LIME], [141, -47, 0.78, "#f3cfae"], [92, -68, 0.72, LIME], [70, -73, 0.7, "#cfe3d2"], [48, -70, 0.72, "#f3cfae"], [122, -56, 0.75, "#f7e3b0"]]) cottage(b, x, d, s, wall);
  for (const [x, d, s] of [[133, -33, 1], [104.5, -31, 0.85], [152, -41, 0.9]]) haystack(b, x, d, s);
  cart(b, 137, -13.5);
  shrine(b, 22, -66);
  poles(b);

  // People at work in the fields, under the woven rain covers worn there
  for (const [x, row, turn, shirt] of [[63.5, 1, 0.5, "#e9a0b4"], [66, 1, 0.4, "#f7f1df"], [68.6, 1, 0.3, "#c2476b"], [49, 2, 0.8, "#f2b22d"], [51.4, 2, 0.7, "#5b8fb0"], [90, 2, -0.6, "#f7f1df"]]) {
    b.roadside(x, (TERRACES[row][0] + TERRACES[row + 1][0]) / 2, TERRACES[row][1] - 0.12);
    person(b, 0, 0, shirt, { r: turn, pose: "plant", wear: "lungi", legs: "#d8cdb4", cover: true, extra: "#d3a456", eyes: 0 });
    b.end();
  }
  // Someone coming home along the road with an umbrella, and someone on the way out with a pot
  g.add(walker(b, mats, "umbrella", [77, 97], 3.9, 1.05, "#e9a0b4", { wear: "saree", legs: "#7d2b5a", hair: "bun" }));
  g.add(walker(b, mats, "head", [150, 124], 4.6, 1.15, "#2f77a8", { wear: "saree", legs: "#e0a030", hair: "bun" }));

  // The tower. One bar on a good day.
  const tx = -4, td = -138, ty = ground(tx, td);
  b.roadside(tx, td, ty - 1);
  for (let i = 0; i < 9; i++) {
    const w0 = 2.1 - i * 0.2, w1 = w0 - 0.2, y = i * 3.1, c = i % 2 ? "#fff4e6" : "#d8402f";
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      b.bar(c, [sx * w0, y, sz * w0], [sx * w1, y + 3.1, sz * w1], 0.17);
      b.bar(c, [sx * w0, y, sz * w0], [sx * (sx === sz ? 1 : -1) * -w1, y + 3.1, sz * (sx === sz ? -1 : 1) * -w1], 0.09);
    }
  }
  for (const [dx, y] of [[-0.8, 25], [0.8, 25.6], [0, 23]]) b.cyl("#e9efe6", 0.55, 1.9, dx, y, 0.5);
  b.end();
  const lampAt = beside(tx, td, ty + 28.4);
  const lampMat = new THREE.MeshBasicMaterial({ color: "#ff3b2e", fog: false });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), lampMat);
  const lampGlow = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), halo("#ff2a1c", 0.9));
  lamp.position.copy(lampAt); lampGlow.position.copy(lampAt);
  g.add(lamp, lampGlow);

  // Kitchen smoke
  const puffs = [];
  const smoke = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { c: { value: mood.low } },
    vertexShader: `varying vec2 v; varying float k; void main(){ v = uv*2.-1.; k = length(vec3(modelMatrix[0])); vec4 m = modelViewMatrix*vec4(0.,0.,0.,1.); m.xy += position.xy*k; gl_Position = projectionMatrix*m; }`,
    fragmentShader: `uniform vec3 c; varying vec2 v; varying float k; void main(){ float d = max(0., 1.-length(v)); gl_FragColor = vec4(mix(c, vec3(1.), .35), d*d*.62*smoothstep(.2,.9,k)*(1.-smoothstep(1.6,4.4,k))); }`,
  });
  const puff = new THREE.PlaneGeometry(2, 2);
  for (let i = 0; i < 11; i++) { const p = new THREE.Mesh(puff, smoke); puffs.push(p); g.add(p); }
  const chimney = beside(HOUSE + 3.4, -20.5, 5.4);

  const mist = valleyMist(r);
  const birds = egrets();
  g.add(b.build(mats), mist.group, birds.group);

  // The phone on the table that the visitor can repair
  const bench = repairBench(mats);
  g.add(bench.group);

  return {
    group: g, from: -400, to: 330,
    update(env) {
      const { t, horn } = env;
      home.update(env);
      puffs.forEach((p, i) => {
        const k = (t * 0.07 + i / puffs.length) % 1;
        p.position.set(chimney.x + k * k * 9 + Math.sin(t * 0.7 + i * 2) * 0.3 * k, chimney.y + k * 7.5, chimney.z);
        p.scale.setScalar(0.25 + k * 4.2);
      });
      const on = Math.sin(t * 2.4) > -0.2 ? 1 : 0.12;
      lampMat.color.setRGB(on, 0.12 * on, 0.08 * on);
      lampGlow.material.uniforms.a.value = 0.9 * on;
      crop.update();
      mist.update(t);
      birds.update(t, horn);
      bench.update(env);
    },
  };
}

/** Terraced paddies: water, mud banks between them, and rows of rice in every shade of green. */
function paddies(b, mats, r) {
  const rows = [], water = [], shade = [];
  const greens = ["#a9dd4a", "#7ccb45", "#58b548", "#c3e258"];
  for (let k = 0; k < TERRACES.length; k++) {
    const d0 = TERRACES[k][0], d1 = k + 1 < TERRACES.length ? TERRACES[k + 1][0] : d0 - 11;
    let x0 = -74 + r() * 6;
    while (x0 < 103) {
      let x1 = Math.min(103.5, x0 + 15 + r() * 13);
      if (103.5 - x1 < 8) x1 = 103.5;
      const mid = (x0 + x1) / 2, level = road.y(mid) + TERRACES[k][1];
      const at = (x, d, y = 0) => { const v = beside(x, d); return [v.x, level + y, v.z]; };
      for (let x = x0; x < x1; x += 4) {
        const xe = Math.min(x + 4, x1);
        const [a, c, e, f] = [at(x, d0), at(xe, d0), at(x, d1), at(xe, d1)];
        for (const v of [a, c, e, c, f, e]) water.push(...v);
        bank(b, at(x, d0), at(xe, d0));
      }
      for (let d = d0; d > d1; d -= 4) bank(b, at(x0, d), at(x0, Math.max(d - 4, d1)));
      // young rice stands in open water, older rice hides it
      const age = r(), gap = age < 0.35 ? 1.25 : 0.82, tall = age < 0.35 ? 0.62 : 1.0 + r() * 0.25, green = greens[Math.floor(r() * 4)];
      for (let d = d0 - 0.9; d > d1 + 0.5; d -= gap) for (let x = x0 + 2.4; x < x1 - 1.6; x += 4) {
        rows.push({ x, d, y: level - road.y(x) - 0.04, r: road.yaw(x), s: tall, w: 1 / tall, c: green });
      }
      shade.push(age);
      x0 = x1;
    }
  }
  const sheet = paddyWater(water);
  const group = new THREE.Group();
  group.add(sheet.mesh, scatter(plants.row(), mats.crop, rows, 0.09, false));
  return { group, update: sheet.update };
}
/** Water between the rice, from a list of corners: it has the sky in it, and rings where the drops land. */
export function paddyWater(corners) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(corners, 3));
  const u = { uSky: { value: mood.mid }, uLow: { value: mood.low }, uFog: { value: mood.fog }, uRain: { value: 0 }, uNear: { value: 1 }, uFar: { value: 2 }, uTime: U.uTime };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: `varying vec3 vP, vW; varying float vZ; void main(){ vP = position; vW = (modelMatrix*vec4(position,1.)).xyz; vec4 m = modelViewMatrix*vec4(position,1.); vZ = -m.z; gl_Position = projectionMatrix*m; }`,
    fragmentShader: `
      uniform vec3 uSky, uLow, uFog; uniform float uRain, uTime, uNear, uFar; varying vec3 vP, vW; varying float vZ;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      void main(){
        vec3 v = normalize(cameraPosition - vW);
        float up = pow(1. - clamp(v.y, 0., 1.), 2.2);
        vec3 c = mix(vec3(.05,.13,.085), mix(uSky, uLow, .35), .22 + .7*up);
        // rings where the drops land
        float ring = 0.;
        for (int i = 0; i < 2; i++) {
          vec2 q = vP.xz*(.9 + float(i)*.5) + float(i)*7.3, id = floor(q);
          float t = fract(uTime*.8 + h(id)), d = length(fract(q) - .5 - (vec2(h(id+3.), h(id+9.)) - .5)*.4);
          ring += smoothstep(.045, .0, abs(d - t*.4)) * (1.-t);
        }
        c += ring * .3 * uRain * smoothstep(60., 14., vZ);
        c = mix(c, uFog, smoothstep(uNear, uFar, vZ));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  return { mesh, update() { u.uRain.value = mood.rain; u.uNear.value = mood.near; u.uFar.value = mood.far; } };
}
function bank(b, a, c) {
  const m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2], dx = c[0] - a[0], dz = c[2] - a[2];
  b.box("#5f7f3a", Math.hypot(dx, dz) + 0.35, 1.5, 0.55, m[0], m[1] - 1.32, m[2], { r: [0, -Math.atan2(dz, dx), 0], jitter: 0.14 });
}

function greenery(g, mats, r) {
  const forest = [[], []], areca = [], tufts = [], banana = [], coco = [];
  const clear = (x, d) => d > -62 - 6 * Math.sin(x * 0.07) && x > -78 && x < 222;
  for (let i = 0; i < 1500; i++) {
    const x = -190 + r() * 450, d = -(22 + r() ** 1.35 * 190);
    if (clear(x, d)) continue;
    forest[i % 2].push({ x, d, s: 0.62 + r() * 0.85, r: r() * 6 });
  }
  for (let i = 0; i < 60; i++) forest[i % 2].push({ x: -180 + r() * 440, d: 44 + r() * 100, s: 0.9 + r(), r: r() * 6 });
  // the garden behind and beside the house
  for (let i = 0; i < 150; i++) {
    const x = 105 + r() * 82, d = -(27 + r() * 36);
    if ((Math.abs(x - 146) < 9 && d > -31) || (Math.abs(x - 164) < 8 && d > -44) || (Math.abs(x - 141) < 8 && d > -54 && d < -40) || (Math.abs(x - 122) < 7 && d < -50 && d > -62)) continue;
    areca.push({ x, d, s: 0.85 + r() * 0.4, r: r() * 6, lean: (r() - 0.5) * 0.09, lean2: (r() - 0.5) * 0.09 });
  }
  for (const [x, d] of [[104.6, -13], [131.5, -26], [128, -29], [106, -25], [155, -14], [158, -17]]) areca.push({ x, d, s: 1.1, r: x });
  for (const [x, d, s] of [[107.2, -15, 1], [108.6, -17.5, 1.2], [130, -19.5, 1.15], [131.5, -17.2, 0.9], [138, -20, 1], [156, -21, 1.1], [172, -31, 1]]) banana.push({ x, d, s, r: x * 3 });
  for (const [x, d, s] of [[36, -62, 1.2], [58, -64, 1.1], [81, -63, 1.25], [176, -18, 1.1], [180, -24, 1.25], [100, -61, 1.1]]) coco.push({ x, d, s, r: x });
  for (let i = 0; i < 300; i++) {
    const near = r() < 0.5, x = -90 + r() * 330, d = near ? 4.6 + r() * 9 : -(4.4 + r() * 2.8);
    if (!near && x > 105 && x < 133) continue;
    tufts.push({ x, d, y: near ? undefined : -0.1, s: 0.5 + r() * 0.65, r: r() * 6 });
  }
  g.add(wood(mats, forest[0], 1), wood(mats, forest[1], 2, "#24664a", "#5a9d52"));
  g.add(garden(mats, areca), scatter(plants.banana(), mats.leaf, banana, 0.08), scatter(plants.coconut(), mats.leaf, coco, 0.08), scatter(plants.tuft(), mats.leaf, tufts, 0.2, false));
}

/** Someone who goes up and down a stretch of road with an umbrella, or a pot on the head. Returns what they carry. */
function walker(b, mats, load, [from, to], d, speed, shirt, look) {
  const thing = new Builder(3);
  if (load === "umbrella") thing.bar("#2b1d1c", [0, -0.1, 0], [0, 1.0, 0.05], 0.018).add(new THREE.ConeGeometry(0.8, 0.34, 10), "#22222c", [0, 1.08, 0.05]);
  else thing.ball("#c26a3a", [0.21, 0.19, 0.21], 0, 0, 0, { fine: true }).cyl("#c26a3a", 0.11, 0.12, 0, 0.15, 0, { fine: true }).cyl("#e2c9a0", 0.12, 0.06, 0, -0.2, 0);
  const tool = thing.build(mats);
  const place = (k, out) => beside(from + (to - from) * k, d, 0, out);
  person(b, 0, 0, shirt, { ...look, load, path: stroll(place, Math.abs(to - from), { speed, rest: 3 }), tool });
  return tool;
}

/** Clay tiles in courses, so the ridges catch the ink line. */
function tiles(b, w, h, depth, y, z = 0) {
  b.gable(TILE, w, h, depth, 0, y, z);
  for (let i = 1; i < 6; i++) for (const s of [-1, 1]) {
    const t = i / 6;
    b.box(i % 2 ? TILE2 : "#cb5a38", w + 0.06, 0.13, 0.24, 0, y + h * (1 - t) - 0.02, z + s * (depth / 2) * t, { jitter: 0.08 });
  }
  b.box("#7f2c1d", w + 0.16, 0.22, 0.38, 0, y + h - 0.1, z);
}
function window3(b, x, y, z, lit = true) {
  b.box("#2f6d72", 1.5, 1.35, 0.12, x, y, z).box(lit ? "#ffcf70" : "#22383a", 1.1, 0.98, 0.16, x, y + 0.18, z, { glow: lit, jitter: 0 });
  for (let k = -1; k <= 1; k++) b.box("#4b2c20", 0.06, 0.98, 0.1, x + k * 0.3, y + 0.18, z + 0.08);
}
function cottage(b, x, d, s, wall) {
  b.roadside(x, d, ground(x, d), Math.sin(x) * 0.25);
  smallHouse(b, s, wall, Math.sin(x * 7) > -0.2, Math.sin(x * 5) > 0);
  b.end();
}
export function smallHouse(b, s, wall, lit, lit2 = lit) {
  b.at(0, 0, 0, 0, s);
  b.box("#a4553a", 11.4, 0.5, 8, 0, -0.1, 0.4).box(wall, 9.4, 3, 5, 0, 0.4, -0.6).box(BASE, 9.5, 0.7, 5.1, 0, 0.4, -0.6);
  tiles(b, 11.8, 2.9, 8.8, 3.2, 0.1);
  for (let i = 0; i < 4; i++) b.cyl(WOOD, 0.13, 2.9, -4.6 + i * 3.07, 0.4, 3.6);
  b.box(WOOD, 1.3, 2.1, 0.12, 0.4, 0.42, 1.96);
  window3(b, -2.7, 1.3, 1.95, lit); window3(b, 3.1, 1.3, 1.95, lit2);
  b.end();
}

/** Home: a small tiled house with a veranda, and the table where the phones get fixed. */
function house(b, mats) {
  const g = new THREE.Group();
  b.roadside(HOUSE, -18);
  // yard and plinth
  b.box("#b9654a", 25, 0.1, 13, 0.5, -0.03, 4, { jitter: 0.03 });
  b.box("#b0583a", 14.6, 0.7, 9, 0, -0.3, 0.4).box("#8f2f22", 14.2, 0.08, 8.6, 0, 0.4, 0.4);
  b.box(LIME, 11.4, 3.2, 5.2, 0, 0.45, -1).box(BASE, 11.5, 0.75, 5.3, 0, 0.45, -1);
  tiles(b, 14.6, 3.3, 10.4, 3.5, 0.1);
  for (const x of [-6.4, -2.7, 1.3, 6.7]) b.cyl(WOOD, 0.15, 3.1, x, 0.45, 4.2, { fine: true }).box("#efe3c4", 0.5, 0.3, 0.5, x, 0.45, 4.2);
  b.box(WOOD, 13.4, 0.22, 0.22, 0, 3.45, 4.2);
  b.box(WOOD, 1.6, 2.4, 0.14, -1.4, 0.46, 1.62).box("#2a1510", 1.12, 2.1, 0.18, -1.4, 0.46, 1.63);
  // mango leaves over the door
  for (let i = 0; i < 7; i++) b.box("#4d8f3a", 0.13, 0.34, 0.05, -2.1 + i * 0.235, 2.62, 1.74);
  window3(b, -4.2, 1.5, 1.62); window3(b, 1.4, 1.5, 1.62); window3(b, 4.1, 1.5, 1.62);
  // the low bench along the veranda, with a gap for the steps
  b.box(BASE, 4.2, 0.55, 0.5, -4.3, 0.45, 3.6).box("#e6d2a8", 4.2, 0.08, 0.62, -4.3, 1.0, 3.6);
  for (let i = 0; i < 2; i++) b.box("#9c4a34", 2.4, 0.22, 0.7 + i * 0.6, -1.1, i ? -0.02 : 0.2, 5.1 + i * 0.3);

  // Farmer father with his hoe, mother at the door
  const hoe = new Builder(2).bar("#7a4a2c", [0, 0.12, 0], [0, -1.12, 0], 0.024).box("#6b7178", 0.2, 0.035, 0.24, 0, -1.14, -0.11).build(mats);
  g.add(hoe);
  person(b, -8.9, 7.4, "#f7f1df", { r: 1.1, pose: "dig", wear: "lungi", legs: "#d8cdb4", hair: "grey", towel: true, extra: "#c8323c", tool: hoe, eyes: 0 });
  b.ball("#6b3a26", [0.9, 0.16, 0.7], -7.95, 0.02, 7.9, { jitter: 0.12 });
  person(b, -1.35, 2.35, "#2c7f62", { y: 0.46, r: 0.15, wear: "saree", legs: "#c8323c", hair: "bun" });

  // The table, the boy in yellow behind it, and the people waiting
  b.at(TABLE.x, 0.45, TABLE.z);
  b.box("#8a5a34", 2.9, 0.1, 1.15, 0, 0.72, 0);
  for (const x of [-1.3, 1.3]) for (const z of [-0.42, 0.42]) b.box(WOOD, 0.1, 0.72, 0.1, x, 0, z);
  b.end();
  const me = person(b, TABLE.x + 0.15, TABLE.z - 0.98, MY_SHIRT, { y: 0.5, s: 0.86, r: 0.05, pose: "work", top: 0.88, wear: "shorts", legs: "#7a4a2c", close: true, eyes: 2 });
  person(b, 2.05, 3.2, "#e9a0b4", { y: 0.46, r: 0.95, pose: "look", wear: "saree", legs: "#5b3f9c", hair: "grey" });
  person(b, 7.3, 3.9, "#8fbf6a", { y: 0, r: -1.0, wear: "lungi", legs: "#f7f1df", eyes: 0.3 });
  person(b, 8.1, 4.9, "#d86aa0", { r: -1.35, s: 0.7, pose: "clap", wear: "skirt", legs: "#7d2b5a", hair: "plaits" });

  // The yard: tulsi, well, brass pots, hens, a bicycle, washing under the eaves
  b.box("#e9dfc8", 1.3, 0.45, 1.3, -4.8, 0, 7.6).box("#c9553a", 0.95, 0.85, 0.95, -4.8, 0.45, 7.6).ball("#3e8d4a", [0.52, 0.56, 0.52], -4.8, 1.6, 7.6);
  for (const x of [-6.3, -5.75]) b.ball("#d8962c", [0.3, 0.26, 0.3], x, 0.72, 4.75, { fine: true }).cyl("#d8962c", 0.15, 0.18, x, 0.94, 4.75);
  b.cyl("#a8674c", 1.15, 0.95, -10.6, 0, 3.4, { fine: true }).cyl("#16333a", 0.95, 0.97, -10.6, 0.01, 3.4, { fine: true });
  b.bar(WOOD, [-11.6, 0.8, 3.4], [-11.6, 2.8, 3.4], 0.08).bar(WOOD, [-9.6, 0.8, 3.4], [-9.6, 2.8, 3.4], 0.08).bar(WOOD, [-11.8, 2.8, 3.4], [-9.4, 2.8, 3.4], 0.08);
  for (const [x, z, a] of [[2.2, 8.2, 0.6], [3.4, 7.7, 2.6], [1.5, 9.0, 4], [-7.2, 9.4, 1.2]]) {
    b.at(x, 0, z, a).ball(x > 3 ? "#f7f1df" : "#a3472a", [0.2, 0.17, 0.13], 0, 0.27, 0).ball("#a3472a", 0.09, 0.2, 0.45, 0).box("#e8413a", 0.08, 0.07, 0.02, 0.2, 0.5, 0).bar("#e8a13a", [0, 0.13, 0.04], [0, 0, 0.04], 0.015).bar("#3a2018", [-0.16, 0.32, 0], [-0.32, 0.5, 0], 0.05).end();
  }
  bicycle(b, 9.9, 1.2, 0.2);
  b.bar("#ddd", [6.4, 3.0, 4.35], [11.6, 2.7, 4.6], 0.015).bar(WOOD, [11.6, 0, 4.6], [11.6, 2.75, 4.6], 0.06);
  [["#e8413a", 1.25], ["#f7f1df", 0.8], ["#35a7c9", 0.75], [MY_SHIRT, 0.75]].forEach(([c, h], i) => b.box(c, 0.8, h, 0.03, 7.6 + i * 1.02, 2.9 - i * 0.05 - h, 4.4 + i * 0.05));
  // a laterite wall along the road, open in the middle
  for (let x = -13; x < 13; x += 1.3) if (x < -3.6 || x > 1.6) for (let j = 0; j < 2; j++) b.box(j ? "#c0603d" : "#a8472d", 1.24, 0.42, 0.55, x + (j ? 0.6 : 0), j * 0.42 - 0.1, 11.4, { jitter: 0.12 });
  // The twins: one looks on while the other hunts for a signal from the top of the wall
  person(b, -4.3, 11.4, TWIN_SHIRT, { y: 0.75, s: 0.74, r: 0.5, pose: "reach", wear: "shorts", legs: "#33405e", load: "phone", close: true, eyes: 0 });
  b.end();
  return {
    group: g,
    update({ b: beat }) { me.do(Math.abs(beat - STOP.home) < 0.42 ? "wave" : "work"); },
  };
}
/** Where the repair table stands, in the house's own measurements. */
const TABLE = { x: 4.35, z: 3.95 };

function bicycle(b, x, z, turn) {
  b.at(x, 0, z, turn);
  for (const k of [-0.55, 0.55]) b.add(new THREE.TorusGeometry(0.34, 0.03, 5, 18), "#1b1719", [k, 0.36, 0]).cyl("#8c98a0", 0.04, 0.1, k, 0.31, 0);
  const f = "#14573a";
  b.bar(f, [-0.55, 0.36, 0], [-0.1, 0.38, 0], 0.025).bar(f, [-0.55, 0.36, 0], [-0.2, 0.86, 0], 0.025).bar(f, [-0.1, 0.38, 0], [-0.22, 0.96, 0], 0.028).bar(f, [-0.1, 0.38, 0], [0.4, 0.82, 0], 0.028).bar(f, [-0.2, 0.86, 0], [0.38, 0.92, 0], 0.028).bar(f, [0.36, 1.05, 0], [0.55, 0.36, 0], 0.028);
  b.box("#1b1719", 0.3, 0.07, 0.16, -0.24, 0.96, 0).bar("#8c98a0", [0.36, 1.05, -0.26], [0.36, 1.05, 0.26], 0.022).box("#8c98a0", 0.46, 0.03, 0.18, -0.62, 0.78, 0);
  b.end();
}
function haystack(b, x, d, s) {
  b.roadside(x, d, ground(x, d)).at(0, 0, 0, 0, s);
  b.cyl("#d9a94a", 1.75, 1.6, 0, 0, 0, { fine: true, jitter: 0.12 }).add(new THREE.ConeGeometry(2.05, 2.3, 16), "#e6bd62", [0, 2.7, 0], [0, 0, 0], 1, { jitter: 0.14 }).cyl("#7a4a2c", 0.07, 1, 0, 3.6, 0);
  b.end().end();
}
function cart(b, x, d) {
  b.roadside(x, d, 0, 0.5);
  b.box("#7a4a2c", 2.7, 0.12, 1.3, 0, 0.95, 0).bar("#7a4a2c", [1.2, 1.0, 0], [3.6, 0.25, 0], 0.07).bar("#7a4a2c", [3.55, 0.3, -0.7], [3.55, 0.3, 0.7], 0.06);
  for (const z of [-0.78, 0.78]) {
    b.add(new THREE.TorusGeometry(0.78, 0.07, 5, 20), "#5b3322", [0, 0.82, z]);
    for (let i = 0; i < 6; i++) b.bar("#8a5a34", [0, 0.82, z], [Math.cos(i * 1.047) * 0.76, 0.82 + Math.sin(i * 1.047) * 0.76, z], 0.035);
    b.box("#8a5a34", 2.7, 0.5, 0.05, 0, 1.05, z * 0.82);
  }
  b.end();
}
/** The small temple at the edge of the fields. */
function shrine(b, x, d) {
  b.roadside(x, d, ground(x, d));
  b.box("#cbb79a", 7, 0.7, 7, 0, -0.2, 0).box("#fff6e4", 4.4, 3.2, 4.4, 0, 0.5, 0).box("#d8402f", 4.5, 0.35, 4.5, 0, 0.5, 0).box("#2a1510", 1.2, 2, 0.2, 0, 0.5, 2.2);
  for (let i = 0; i < 4; i++) b.box(i % 2 ? "#ffcf3a" : "#fff6e4", 4.2 - i * 0.95, 0.75, 4.2 - i * 0.95, 0, 3.7 + i * 0.75, 0);
  b.ball("#e8a13a", [0.35, 0.5, 0.35], 0, 6.95, 0).bar("#7a4a2c", [1.9, 3.7, 1.9], [1.9, 8, 1.9], 0.04).box("#ff8a1f", 1.1, 0.6, 0.03, 2.48, 7.3, 1.9);
  b.end();
}
/** The one power line. */
function poles(b) {
  let prev = null;
  for (let x = -84; x < 240; x += 27) {
    if (Math.abs(x - HOUSE) < 12 || Math.abs(x - SCHOOL) < 10) x += 9;
    const y = -0.4;
    b.roadside(x, -5.4, y).box("#cfc7ba", 0.24, 7.4, 0.2, 0, 0, 0).box("#8c98a0", 0.12, 0.12, 1.5, 0, 6.9, 0).end();
    const here = [-0.6, 0.6].map((z) => beside(x, -5.4 + z, y + 7.05));
    if (prev) here.forEach((h, i) => {
      let q = prev[i];
      for (let k = 1; k <= 5; k++) { const p = prev[i].clone().lerp(h, k / 5); p.y -= Math.sin((k / 5) * Math.PI) * 0.8; b.bar("#3b2b2a", q.toArray(), p.toArray(), 0.018); q = p; }
    });
    prev = here;
  }
}

function valleyMist(r) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { c: { value: mood.low }, a: { value: 1 } },
    vertexShader: `varying vec2 v; void main(){ v=uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 c; uniform float a; varying vec2 v; void main(){ float f = smoothstep(0.,.35,v.y)*(1.-smoothstep(.35,1.,v.y))*smoothstep(0.,.25,v.x)*(1.-smoothstep(.75,1.,v.x)); gl_FragColor = vec4(c, f*a); }`,
  });
  const group = new THREE.Group();
  for (let i = 0; i < 11; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(150 + r() * 90, 14 + r() * 12), mat);
    beside(-120 + i * 36, -78 - (i % 4) * 24, 10 + (i % 3) * 7, m.position);
    m.userData.x = m.position.x;
    group.add(m);
  }
  return {
    group,
    update(t) {
      mat.uniforms.a.value = 0.3 + mood.rain * 0.4;
      group.children.forEach((m, i) => { m.position.x = m.userData.x + Math.sin(t * 0.05 + i) * 9; });
    },
  };
}
function egrets() {
  const wing = new THREE.BufferGeometry();
  wing.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.35, 0, 0, 0.45, 1.7, 0, 0.1], 3));
  const mat = new THREE.MeshBasicMaterial({ color: "#fffdf2", side: THREE.DoubleSide });
  const group = new THREE.Group(), list = [];
  for (let i = 0; i < 9; i++) {
    const one = new THREE.Group(), L = new THREE.Mesh(wing, mat), R = new THREE.Mesh(wing, mat);
    R.scale.x = -1;
    one.add(L, R);
    one.rotation.y = -Math.PI / 2;
    list.push([one, L, R]);
    group.add(one);
  }
  return {
    group,
    update(t, horn) {
      list.forEach(([one, L, R], i) => {
        const k = (t * (3.2 + horn * 5) + i * 4) % 190;
        one.position.set(-20 + k + (i % 3) * 3, 23 + Math.sin(t * 0.5 + i) * 1.5 + (i % 4) * 1.8 + horn * 5, -34 - Math.abs(i - 4) * 2.6);
        const f = Math.sin(t * (6 + horn * 9) + i) * 0.55;
        L.rotation.z = f; R.rotation.z = -f;
      });
    },
  };
}

/**
 * The phone that needs fixing. It lies on the table until the visitor gets there,
 * then someone hands it over: it comes up close, back side first.
 * `fix` is null, then { step, t }: 1 takes the battery out, 2 puts it back and it wakes.
 */
function repairBench(mats) {
  const p = handset(mats);
  const table = beside(HOUSE, -18), yaw = road.yaw(HOUSE);
  table.add(new THREE.Vector3(TABLE.x - 0.7, 1.33, TABLE.z + 0.1).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw));
  const flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, yaw + 0.5));
  const held = new THREE.Quaternion(), spin = new THREE.Quaternion(), e = new THREE.Euler();
  const at = new THREE.Vector3(), dir = new THREE.Vector3(), m = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
  let open = 0, turn = 0;
  return {
    group: p.group,
    update({ t, dt, b, fix, shot, tall }) {
      const step = fix?.step || 0;
      if (fix) fix.t = (fix.t || 0) + dt;
      open += ((step === 1 ? 1 : 0) - open) * (1 - Math.exp(-dt * 5));
      turn += ((step === 2 && fix.t > 0.7 ? 1 : 0) - turn) * (1 - Math.exp(-dt * 4));
      p.open(open);
      p.screen(step === 2 && fix.t > 1.5, t);
      const near = 1 - smooth(0.22, 0.6, Math.abs(b - STOP.phones));
      dir.copy(shot.look).sub(shot.cam).normalize();
      at.copy(shot.cam).addScaledVector(dir, 2.3);
      at.y += (tall ? 0.1 : 0.02) + Math.sin(turn * Math.PI) * 0.16 + Math.sin(t * 1.5) * 0.014;
      p.group.position.lerpVectors(table, at, near);
      p.group.position.y += Math.sin(near * Math.PI) * 0.7;
      p.group.scale.setScalar(0.1 + ((tall ? 0.165 : 0.235) - 0.1) * near);
      held.setFromRotationMatrix(m.lookAt(shot.cam, at, UP));
      spin.setFromEuler(e.set(-0.1 + Math.sin(t * 0.9) * 0.03, Math.PI * (1 - turn) + 0.3 - turn * 0.5 + Math.sin(t * 0.7) * 0.05, 0.06));
      p.group.quaternion.slerpQuaternions(flat, held.multiply(spin), near);
    },
  };
}

/** School: one long tiled building, a flagpole and a line of white shirts. */
export function schoolScene(mats) {
  const g = new THREE.Group();
  const b = new Builder(33), r = rng(34);
  b.roadside(SCHOOL, -21);
  b.box("#b9654a", 38, 0.1, 22, 0, -0.03, 3, { jitter: 0.03 });
  b.box("#b0583a", 30, 0.7, 8.6, 0, -0.3, -1).box("#fff3d3", 28, 3.6, 5.4, 0, 0.4, -2.2).box("#2f6fa8", 28.1, 1.1, 5.5, 0, 0.4, -2.2);
  tiles(b, 31, 3.1, 10.2, 3.9, -1.2);
  for (let i = 0; i < 9; i++) b.box("#fff3d3", 0.42, 3.5, 0.42, -14 + i * 3.5, 0.4, 2.7).box("#2f6fa8", 0.46, 1.1, 0.46, -14 + i * 3.5, 0.4, 2.7);
  b.box(WOOD, 29, 0.2, 0.2, 0, 3.85, 2.7);
  for (let i = 0; i < 4; i++) { const x = -10.5 + i * 7; b.box("#2f6d72", 1.4, 2.4, 0.12, x, 0.42, 0.55); window3(b, x + 2.3, 1.7, 0.55, i % 2 === 0); window3(b, x - 2.2, 1.7, 0.55, i % 2 === 1); }
  // flagpole on its round step
  const fx = 2.6;
  b.cyl("#e9dfc8", 1.5, 0.35, fx, 0, 9, { fine: true }).cyl("#e9dfc8", 1.0, 0.35, fx, 0.35, 9, { fine: true }).bar("#f3f0f2", [fx, 0.6, 9], [fx, 9.4, 9], 0.06);
  [["#ff8f1f", 2], ["#fffaf0", 1], ["#138a3a", 0]].forEach(([c, k]) => { for (let i = 0; i < 6; i++) b.box(c, 0.44, 0.52, 0.04, fx + 0.3 + i * 0.42, 7.5 + k * 0.52 + Math.sin(i * 0.9) * 0.06, 9 + Math.sin(i * 0.9 + 0.8) * 0.12, { jitter: 0.01 }); });
  b.add(new THREE.TorusGeometry(0.17, 0.025, 5, 16), "#1f3f94", [fx + 1.35, 8.32, 9.13]);
  // the line for assembly, with a twin already in it. The yard slopes down with the road.
  const step = (x) => Math.max(0, road.y(SCHOOL + x) - road.y(SCHOOL) - 0.04);
  for (let i = 0; i < 14; i++) {
    const girl = i % 3 === 1, x = -12 + (i % 7) * 1.45, z = i < 7 ? 7.4 : 9.1;
    if (i === 11 || i === 12) continue;
    person(b, x + (r() - 0.5) * 0.2, z, "#f7f7f2", { y: step(x), r: 1.1 + (r() - 0.5) * 0.3, s: 0.78, pose: i === 3 || i === 9 ? "talk" : "stand", wear: girl ? "skirt" : "shorts", legs: "#2b4a86", hair: girl ? "plaits" : "short", bag: i % 4 === 0, extra: ["#2c6e63", "#b4281c", "#385b9c"][i % 3], shoes: "#2b1d1c" });
  }
  person(b, -4.7, 9.4, TWIN_SHIRT, { y: step(-4.7), r: 0.5, s: 0.8, pose: "wave", wear: "shorts", legs: "#2b4a86", bag: true, extra: "#2c6e63", close: true });
  // his brother comes running in with his bag on, a little late
  const place = new THREE.Matrix4().copy(b.stack[b.stack.length - 1]), spot = new THREE.Vector3(), LATE = [[13.5, 16.4], [3, 13.6], [-6.1, 9.4]];
  const lane = new THREE.QuadraticBezierCurve(...LATE.map(([x, z]) => new THREE.Vector2(x, z))), far = lane.getLength(), p0 = new THREE.Vector2(), p1 = new THREE.Vector2();
  const late = person(b, -6.1, 9.4, MY_SHIRT, {
    s: 0.8, pose: "wave", speed: "run", wear: "shorts", legs: "#2b4a86", bag: true, extra: "#b4281c", close: true, eyes: 2,
    path(t, me) {
      const k = late.k;
      lane.getPoint(k, p0); lane.getTangent(Math.min(0.999, k), p1);
      spot.set(p0.x, step(p0.x) * (1 - smooth(9.5, 13, p0.y)), p0.y).applyMatrix4(place);
      me.dist = k * far; me.going = k > 0 ? 1 - smooth(0.97, 1, k) : 1;
      const turn = smooth(0.93, 1, k);
      me.at(spot.x, spot.y, spot.z, road.yaw(SCHOOL) + Math.atan2(p1.x, p1.y) * (1 - turn) + 0.6 * turn);
    },
  });
  // teacher
  person(b, 5.4, 7.4, "#e8d2f0", { r: -1.2, pose: "talk", wear: "saree", legs: "#7a2f91", hair: "bun" });
  bicycle(b, 13.4, 3.8, 0.1); bicycle(b, 14.6, 4.1, 0.15);
  b.end();
  // the big tree with a seat round it
  b.roadside(SCHOOL + 21, -15);
  b.cyl("#e9dfc8", 2.3, 0.7, 0, -0.1, 0, { fine: true }).cyl("#6b4636", 0.55, 4.2, 0, 0.4, 0).bar("#6b4636", [0, 3.6, 0], [2.2, 6, 0.4], 0.24).bar("#6b4636", [0, 3.6, 0], [-2.2, 6, -0.4], 0.24);
  for (let i = 0; i < 15; i++) b.ball(["#2f7a45", "#418f4d", "#5aa554"][i % 3], [2 + r(), 1.4 + r() * 0.6, 2 + r()], (r() - 0.5) * 7, 6 + r() * 2.6, (r() - 0.5) * 6, { r: [r() * 3, r() * 3, 0] });
  b.end();
  g.add(b.build(mats));

  const s = sign(11, 1.25, (c, w, h) => {
    c.fillStyle = "#2f6fa8"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#fff8e6"; c.textAlign = "center"; c.textBaseline = "middle";
    const { local, name } = signs.school;
    if (local) { fitText(c, local, w * 0.3, h * 0.72, { family: "Anek Kannada", stretch: "normal" }); c.fillText(local, w * 0.2, h * 0.55); }
    fitText(c, name, w * (local ? 0.56 : 0.9), h * 0.66, { weight: 700, stretch: "normal" }); c.fillText(name, w * (local ? 0.66 : 0.5), h * 0.56);
  }, 1024);
  const m = new THREE.Mesh(s.geo, mats.signMat(s.tex));
  beside(SCHOOL - 3.6, -21 + 4.05, 4.45, m.position); m.rotation.y = road.yaw(SCHOOL - 3.6);
  g.add(m);
  return { group: g, from: 60, to: 330, update({ b: beat }) { late.k = smooth(-0.62, -0.06, beat - STOP.school); } };
}
