import * as THREE from "three";
import { Builder, clamp, mix, rng, smooth } from "../kit";
import { garden, plants, scatter, wood } from "../land";
import { LANE } from "../road";
import { U, mood } from "../look";
import { person } from "../people";
import { paddyWater, smallHouse } from "./village";

/**
 * The road before the village, for as long as the bus doesn't let you pass. The
 * bus stays where it is and the country goes by: one stretch of it, three times
 * over, and whatever has fallen behind comes back at the far end, in the rain.
 */
export const STRETCH = 64;
/** How fast it goes by, in metres a second. Seven seconds, and it is all back where it was. */
export const PACE = STRETCH / 7;
const COPIES = 3, BEHIND = 14, HALF = 3.05;

export function laneScene(mats) {
  const g = new THREE.Group(), first = stretch(mats);
  const parts = [first.group, ...Array.from({ length: COPIES - 1 }, () => twin(first.group))];
  const wet = asphalt(), far = hills();
  g.add(...parts, wet.mesh, far.group);

  // Two on their way home along the road, and three at work in the wet
  const b = new Builder(5), long = STRETCH * COPIES, walkers = [];
  const along = (x0, z, yaw, own = 0) => (t, p) => { p.at(LANE - BEHIND + ((((x0 + own * t - gone) % long) + long) % long), z < -6 ? -0.72 : 0.02, z, yaw); p.dist = Math.abs(own) * t; p.going = own ? 1 : 0; };
  const umbrella = new Builder(3).bar("#2b1d1c", [0, -0.1, 0], [0, 1.0, 0.05], 0.018).add(new THREE.ConeGeometry(0.8, 0.34, 10), "#22222c", [0, 1.08, 0.05]).build(mats);
  g.add(umbrella);
  let gone = 36;
  walkers.push(person(b, 0, 0, "#e9a0b4", { wear: "saree", legs: "#7d2b5a", hair: "bun", load: "umbrella", tool: umbrella, path: along(40, 4.1, Math.PI / 2, 1.1), eyes: 0.4 }));
  walkers.push(person(b, 0, 0, "#f7f7f2", { s: 0.74, wear: "skirt", legs: "#2b4a86", hair: "plaits", bag: true, extra: "#b4281c", path: along(118, -4.2, -Math.PI / 2, -1), eyes: 1 }));
  for (const [x, z, shirt] of [[58, -11.6, "#e9a0b4"], [60.4, -11.2, "#f7f1df"], [150, -18.4, "#f2b22d"]]) {
    walkers.push(person(b, 0, 0, shirt, { pose: "plant", wear: "lungi", legs: "#d8cdb4", cover: true, extra: "#d3a456", eyes: 0, path: null }));
    const p = walkers[walkers.length - 1], place = along(x, z, 0.6);
    p.follow = () => place(0, p);
  }

  return {
    group: g, from: LANE - 60, to: LANE + 60,
    update({ dt, run }) {
      gone += run * dt;
      const shift = gone % STRETCH;
      parts.forEach((p, i) => { p.position.x = LANE - BEHIND + i * STRETCH - shift; });
      for (const p of walkers) p.follow?.();
      first.update();
      wet.update(gone);
      far.update();
    },
  };
}

/** The same things again. Shapes and paint are shared, so a copy costs next to nothing. */
function twin(group) {
  const copy = group.clone(), a = [], b = [];
  group.traverse((o) => a.push(o));
  copy.traverse((o) => b.push(o));
  a.forEach((o, i) => { for (const k of ["onBeforeShadow", "onAfterShadow"]) if (Object.hasOwn(o, k)) b[i][k] = o[k]; });
  return copy;
}

/** Up and down along the road, and the same again after one stretch. */
const roll = (x, a, b, c = 0) => { const k = (x / STRETCH) * Math.PI * 2; return Math.sin(k + c) * a + Math.sin(k * 3 + c * 2.1) * b; };
/** Paddies on the left, and on the right the bank the road was cut into. */
function level(x, z) {
  const a = Math.abs(z);
  if (z < 0) return -0.03 - 0.95 * smooth(5.4, 8, a) + smooth(27, 60, a) * (4 + roll(x, 1.6, 0.8));
  return -0.03 + smooth(5, 7.6, a) * (1.35 + roll(x, 0.5, 0.35, 1)) + smooth(8, 40, a) * (7 + roll(x, 2, 1, 2));
}

function stretch(mats) {
  const group = new THREE.Group(), b = new Builder(71), r = rng(9), S = STRETCH;
  // the ground, in strips
  const pos = [], cols = [], C = (h) => new THREE.Color(h), soil = C("#a8432a"), laterite = C("#9a3c26"), grass = C("#4d9a4c"), moss = C("#2f7a4c"), mud = C("#6d5a3a"), c = new THREE.Color();
  for (const ds of [[-90, -60, -44, -34, -27, -8.2, -6.6, -5.2, -HALF], [HALF, 4.3, 5.2, 6.2, 7.4, 9, 13, 20, 32, 50, 90]]) {
    for (let x = 0; x < S; x += 4) for (let j = 0; j < ds.length - 1; j++) {
      const P = (px, z) => [px, level(px, z), z], q = [P(x, ds[j]), P(x + 4, ds[j]), P(x, ds[j + 1]), P(x + 4, ds[j + 1])], m = (ds[j] + ds[j + 1]) / 2, a = Math.abs(m);
      for (const t of [[q[0], q[2], q[1]], [q[1], q[2], q[3]]]) {
        t.forEach((v) => pos.push(...v));
        if (m < 0) c.copy(a < 5 ? soil : a < 8.2 ? grass : a < 28 ? mud : moss);
        else c.copy(a < 4.8 ? soil : a < 7.5 ? laterite : a < 12 ? grass : moss);
        if (a < 8) c.lerp(a < 5 ? grass : soil, r() * 0.35);
        const k = 0.9 + r() * 0.2;
        for (let i = 0; i < 3; i++) cols.push(c.r * k, c.g * k, c.b * k);
      }
    }
  }
  const earth = new THREE.BufferGeometry();
  earth.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  earth.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  earth.computeVertexNormals();
  const ground = new THREE.Mesh(earth, mats.lit);
  ground.receiveShadow = true;
  group.add(ground);

  // Paddies: water, banks of mud, and rice in every shade of green
  const sheet = [], rows = [];
  for (const [z0, z1, y, cuts] of [[-8.3, -14.2, -0.82, [0, 27]], [-14.8, -21, -0.62, [11, 44]], [-21.6, -29, -0.38, [0, 36]]]) {
    for (let x = 0; x < S; x += 8) for (const v of [[x, z0], [x + 8, z0], [x, z1], [x + 8, z0], [x + 8, z1], [x, z1]]) sheet.push(v[0], y, v[1]);
    b.box("#5f7f3a", S, 1.2, 0.55, S / 2, y - 1.05, z1 - 0.3, { jitter: 0.14 });
    cuts.forEach((x0, i) => {
      const x1 = i + 1 < cuts.length ? cuts[i + 1] : S + cuts[0], young = r() < 0.4, green = ["#a9dd4a", "#7ccb45", "#58b548", "#c3e258"][Math.floor(r() * 4)];
      b.box("#5f7f3a", 0.55, 1.2, z0 - z1, x0, y - 1.05, (z0 + z1) / 2, { jitter: 0.14 });
      for (let z = z0 - 0.7; z > z1 + 0.4; z -= young ? 1.25 : 0.85) for (let x = x0 + 2.4; x < x1 - 1.6; x += 4) rows.push({ x: x % S, y: y - 0.04, z, s: young ? 0.62 : 1.08, c: green });
    });
  }
  const water = paddyWater(sheet);
  group.add(water.mesh, scatter(plants.row(), mats.crop, rows, 0.09, false));

  // Trees: a wood above the bank, a palm garden beyond the fields, and big old ones that reach over the road
  const trees = [[], []], areca = [], banana = [], tufts = [], ferns = [];
  const put = (list, x, z, s, more) => list.push({ x, z, d: z, y: level(x, z) - 0.15, s, r: r() * 6, ...more });
  for (let i = 0; i < 46; i++) put(trees[i % 2], r() * S, 10.5 + r() ** 1.5 * 34, 0.7 + r() * 0.75);
  for (let i = 0; i < 26; i++) put(trees[i % 2], r() * S, -(44 + r() * 34), 1 + r() * 0.8);
  for (let i = 0; i < 40; i++) put(areca, r() * S, -(31 + r() * 13), 0.8 + r() * 0.45, { lean: (r() - 0.5) * 0.09, lean2: (r() - 0.5) * 0.09 });
  for (const [x, z] of [[5, 8.4], [8.5, 9.2], [27, 8.8], [30, 9.6], [49, 8.5], [52, 9.4], [13, -33], [40, -32]]) put(banana, x, z, 0.9 + r() * 0.4);
  for (let i = 0; i < 64; i++) put(tufts, r() * S, i % 2 ? 5 + r() * 4 : -(4.4 + r() * 3.4), 0.42 + r() * 0.5);
  for (let i = 0; i < 26; i++) put(ferns, r() * S, 6.4 + r() * 2.4, 0.5 + r() * 0.5);
  group.add(wood(mats, trees[0], 1), wood(mats, trees[1], 2, "#24664a", "#5a9d52"), garden(mats, areca));
  group.add(scatter(plants.banana(), mats.leaf, banana, 0.08), scatter(plants.tuft(), mats.leaf, tufts, 0.2, false), scatter(plants.tuft("#2c7d4d", "#4aa652"), mats.leaf, ferns, 0.2, false));
  for (const [x, side, s] of [[19, 1, 1], [46, 1, 1.12], [35, -1, 0.95]]) old(b, r, x, side, s);

  // The power line, a milestone, and a house on its own little island
  for (let i = 0; i < 2; i++) {
    const x = 9 + i * 32;
    b.box("#cfc7ba", 0.22, 7.6, 0.2, x, -0.3, -4.9).box("#8c98a0", 0.12, 0.12, 1.5, x, 6.9, -4.9);
    for (const z of [-5.5, -4.3]) for (let k = 0; k < 6; k++) { const y = (j) => 7.02 - Math.sin((j / 6) * Math.PI) * 0.7; b.bar("#3b2b2a", [x + (k / 6) * 32, y(k), z], [x + ((k + 1) / 6) * 32, y(k + 1), z], 0.016); }
  }
  b.box("#fff6e4", 0.5, 0.62, 0.2, 57, -0.05, 4.0).add(new THREE.CylinderGeometry(0.25, 0.25, 0.2, 14, 1, false, 0, Math.PI), "#ffc21f", [57, 0.57, 4.0], [Math.PI / 2, Math.PI / 2, 0]);
  b.at(50, -0.42, -25.4, 0.25);
  smallHouse(b, 0.86, "#fff0cf", true);
  b.end();
  group.add(b.build(mats));
  return { group, update: water.update };
}

/** A rain tree by the road, with its crown over the lane. */
function old(b, r, x, side, s) {
  const z = side * 7.4, y = level(x, z), WOOD = "#5a4438", to = -side;
  b.at(x, y - 0.3, z, 0, s);
  b.bar(WOOD, [0, 0, 0], [0.2, 3.2, to * 0.5], 0.42).bar(WOOD, [0.2, 3, to * 0.5], [-0.5, 6.4, to * 2.6], 0.26).bar(WOOD, [0.2, 3, to * 0.5], [1.4, 6, -to * 1.2], 0.24).bar(WOOD, [-0.5, 6.2, to * 2.5], [0.4, 7.4, to * 5.2], 0.15);
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * 6.3, d = 1.2 + (i % 3) * 1.3;
    b.ball(["#2b7350", "#3f8f58", "#24664a", "#4a9a55"][i % 4], [2 + r() * 0.9, 0.95 + r() * 0.4, 2 + r() * 0.9], Math.cos(a) * d, 7.1 + r() * 1.5, to * 2.6 + Math.sin(a) * d * 1.45, { r: [r() * 0.4, r() * 6, r() * 0.4], jitter: 0.1 });
  }
  b.end();
}

/** Wet asphalt. It keeps still, and its puddles and patches come towards you. */
function asphalt() {
  const u = { uGone: { value: 0 }, uWet: { value: 1 }, uFog: { value: mood.fog }, uSky: { value: mood.low }, uHigh: { value: mood.mid }, uNear: { value: 1 }, uFar: { value: 2 }, uTime: U.uTime };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(150, HALF * 2, 1, 1).rotateX(-Math.PI / 2).translate(LANE + 53, 0.03, 0), new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: `varying vec3 vP; varying float vZ; void main(){ vP = position; vec4 m = modelViewMatrix*vec4(position,1.); vZ = -m.z; gl_Position = projectionMatrix*m; }`,
    fragmentShader: `
      uniform float uGone, uNear, uFar, uTime, uWet; uniform vec3 uFog, uSky, uHigh; varying vec3 vP; varying float vZ;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      // the pattern comes round after one stretch, like everything else
      float n(vec2 p, float per){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); float a = mod(i.x, per), b = mod(i.x + 1., per);
        return mix(mix(h(vec2(a,i.y)), h(vec2(b,i.y)), f.x), mix(h(vec2(a,i.y+1.)), h(vec2(b,i.y+1.)), f.x), f.y); }
      void main(){
        float x = mod(vP.x - ${LANE.toFixed(1)} + 40. + uGone, ${STRETCH.toFixed(1)}), z = vP.z;
        vec3 v = normalize(cameraPosition - vP);
        float up = pow(1. - clamp(v.y, 0., 1.), 3.);
        float grain = n(vec2(x*4., z*4.), ${(STRETCH * 4).toFixed(1)}), big = n(vec2(x*.5, z*.42 + 3.), ${(STRETCH / 2).toFixed(1)});
        vec3 c = mix(vec3(.052,.046,.058), vec3(.085,.077,.09), grain*.6 + big*.4);
        // a patched stretch, and red mud washed in from the sides
        float patchy = step(.74, n(vec2(x*.25, floor(z*.4 + .5)*1.7), ${(STRETCH / 4).toFixed(1)}));
        c = mix(c, c*.62, patchy*.8);
        float side = smoothstep(1.9, ${HALF.toFixed(2)}, abs(z) + (n(vec2(x*.75, z), ${(STRETCH * 0.75).toFixed(1)}) - .5)*1.3);
        c = mix(c, vec3(.30,.075,.035), side*.85);
        // water stands in the hollows, and the rest shines
        float pool = uWet*smoothstep(.56, .66, n(vec2(x*.5 + 7., z*.7 + 1.3), ${(STRETCH / 2).toFixed(1)}) + (grain - .5)*.08);
        vec3 sky = mix(uHigh, uSky, up);
        c = mix(c, sky, (.10*uWet + pool*.42)*(.25 + .75*up));
        float ring = 0.;
        vec2 q = vec2(x, z)*2.5, id = floor(q); float t = fract(uTime*.9 + h(id)), d = length(fract(q) - .5 - (vec2(h(id+3.), h(id+9.)) - .5)*.4);
        ring = smoothstep(.07, .0, abs(d - t*.4))*(1.-t);
        c += ring*(.03 + pool*.13)*smoothstep(20., 6., vZ)*uWet;
        // the bus stands on its head in it, and its lamps reach a long way down
        float under = ${(LANE - 5.4).toFixed(1)} - vP.x;
        c = mix(c, vec3(.33,.022,.016), smoothstep(0., .4, under)*exp(-under*.42)*smoothstep(1.55, 1.1, abs(z + .15))*(.16 + pool*.4)*uWet);
        float back = ${(LANE - 5.6).toFixed(1)} - vP.x;
        if (back > 0.) for (int i = 0; i < 2; i++) { float s = i == 0 ? -1.17 : 1.17; c += vec3(1.,.07,.03)*exp(-pow((z - s)/(.16 + pool*.1), 2.))*exp(-back*.6)*smoothstep(0., .5, back)*(.3 + pool*.6); }
        c = mix(c, uFog, smoothstep(uNear, uFar, vZ));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  return { mesh: m, update(gone) { u.uGone.value = gone % STRETCH; u.uNear.value = mood.near; u.uFar.value = mood.far; u.uWet.value = 1 - 0.9 * mood.thick; } };
}

/** Three ridges, each paler than the one in front. They are too far away to move. */
function hills() {
  const group = new THREE.Group(), r = rng(12), layers = [];
  for (const [x, high, low, color, share] of [[330, 105, 50, "#4f8f80", 0.62], [250, 62, 22, "#3f8570", 0.42], [180, 27, 6, "#357a5f", 0.2]]) {
    const s = new THREE.Shape(), a = r() * 9;
    s.moveTo(-420, -20);
    for (let z = -420; z <= 420; z += 12) s.lineTo(z, low + (high - low) * clamp(0.5 + 0.36 * Math.sin(z * 0.012 + a) + 0.2 * Math.sin(z * 0.031 + a * 2) + 0.1 * Math.sin(z * 0.09 + a) + (r() - 0.5) * 0.1 - smooth(60, 0, Math.abs(z)) * 0.12));
    s.lineTo(420, -20);
    const mat = new THREE.MeshBasicMaterial({ color, fog: false }), m = new THREE.Mesh(new THREE.ShapeGeometry(s), mat);
    m.rotation.y = -Math.PI / 2;
    m.position.set(LANE + x, 0, 0);
    m.renderOrder = -9 + layers.length;
    layers.push({ mat, own: new THREE.Color(color), share });
    group.add(m);
  }
  return { group, update() { for (const { mat, own, share } of layers) mat.color.copy(own).lerp(mood.fog, mix(share, 1, mood.thick || 0)); } };
}
