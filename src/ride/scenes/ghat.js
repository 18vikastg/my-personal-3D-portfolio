import * as THREE from "three";
import { Builder, GHAT, MY_SHIRT, beside, clamp, fbm, fitText, ghat, nearGhat, noise, rng, road, sign, smooth } from "../kit";
import { U, mood } from "../look";
import { plants, scatter } from "../land";
import { person, stroll } from "../people";
import { STOP } from "../route";
import { signs } from "../../story";

const X = ghat.x, FALL = -36, GATE = 42;
const near = {};

/** Where the hill starts: right behind the road in the bends, and behind the college once the road is down. */
const foot = (x) => 16 - 38 * smooth(22, 32, x);
const wild = (x, z) => {
  const u = foot(x) - z;
  if (u < 0) return -0.12 - 0.09 * Math.max(0, -u - 6);
  const up = u < 52 ? u * 0.69 : 35.9 + Math.min(u - 52, 90) * 0.4 - Math.max(0, u - 142) * 0.2;
  return up + (fbm(x * 0.03 + 7, z * 0.035) - 0.42) * 26 * smooth(8, 70, u) + smooth(40, 110, Math.abs(x)) * 5 * smooth(10, 60, u);
};
/** Height of the ground in the valley, x and z counted from its middle. */
export function hill(x, z) {
  nearGhat(x, z, near);
  const free = smooth(3.9, 9.5, near.d);
  if (!free) return near.y - 0.12;
  return near.y - 0.12 + (wild(x, z) - near.y + 0.12) * free;
}

/** The ghat road to Hebri, in the rain, and the college at the foot of it. */
export function ghatScene(mats) {
  const g = new THREE.Group(), r = rng(301);
  g.add(slope(mats), tarmac(mats));
  const b = new Builder(302);

  // Painted stones on the side of the drop, and stone walls that hold the hill back
  const [, bend1, back, bend2, out] = ghat.starts;
  const kerb = (from, to, d) => { for (let s = from, i = 0; s < to; s += 1.7, i++) { b.roadside(GHAT + s, d); b.box(i % 2 ? "#fff4dc" : "#23222b", 1.05, 0.62, 0.42, 0, -0.1, 0, { jitter: 0.04 }); b.end(); } };
  kerb(2, bend1 - 3, 3.6); kerb(bend1 - 3, bend2 + 2, -3.6); kerb(bend2 + 2, out + 20, 3.6);
  const wall = (from, to, d, tall) => {
    for (let s = from, i = 0; s < to; s += 2.2, i++) {
      b.roadside(GHAT + s, d);
      const ends = smooth(from, from + 7, s) * (1 - smooth(to - 7, to, s)), h = (tall + noise(s * 0.2, d) * 1.2) * (0.35 + 0.65 * ends);
      for (let y = 0; y < h; y += 0.8) b.box(["#77706a", "#8b8177", "#665f5e"][(i * 2 + Math.round(y * 5)) % 3], 2.24, Math.min(0.82, h - y), 0.7, (Math.round(y / 0.8) % 2) * 0.5 - 0.25, y - 0.1, 0, { jitter: 0.08 });
      b.box("#4f7f45", 2.2, 0.16, 0.8, 0, h - 0.12, 0, { jitter: 0.12 });
      b.end();
    }
  };
  wall(4, bend1 - 1, -4.25, 2.6); wall(back + 1, bend2 - 1, 4.25, 3.2); wall(out + 2, out + 36, -4.25, 2.4);

  boards(g, b, mats);
  waterfall(g, b);
  monkeys(b);
  g.add(college(b, mats, r));
  g.add(b.build(mats));

  // The forest: tall and close behind the road, low between the bends so the road stays in sight
  const big = [], far = [], low = [], palm = [], bush = [];
  const free = (x, z, room) => { nearGhat(x, z, near); return near.d > room && Math.abs(x - FALL) > (z < -14 ? 8 : 5) && !(x > 25 && x < 78 && z > -17 && z < 14); };
  const put = (list, x, z, sink, s) => list.push({ x: X + x, y: hill(x, z) - sink, z, s, r: r() * 6, w: 0.85 + r() * 0.3 });
  for (let i = 0; i < 640; i++) {
    const x = -125 + r() * 240, u = 3 + r() ** 1.3 * 122, z = foot(x) - u;
    if (!free(x, z, z > -17 && Math.abs(x) < 27 ? 99 : 7)) continue;
    const back = u > 50 || Math.abs(x) > 62;
    put(back ? far : big, x, z, 0.4, (back ? 1.15 : 0.95) + r() * 0.95);
  }
  // on the slopes between the bends, only what is lower than the road above it
  for (let i = 0; i < 620; i++) { const x = -34 + r() * 66, z = -19 + r() * 32; if (free(x, z, 5.1)) put(bush, x, z, 0.1, 0.7 + r() * 1.1); }
  for (let i = 0; i < 260; i++) { const x = -75 + r() * 160, z = 19 + r() * 24; if (free(x, z, 5.4) && r() < 0.6) put(bush, x, z, 0.2, 0.5 + r() * 0.8); }
  for (let i = 0; i < 460; i++) { const x = -60 + r() * 140, z = 38 - r() * 58; if (free(x, z, 4.4)) put(low, x, z, 0.05, 0.7 + r() * 1.3); }
  for (const [x, z, k] of [[25.6, -9, 1.1], [27.5, -4, 0.95], [26.4, 2.4, 0.8], [29.5, -15, 1.25], [-28, -4, 1.1], [-31, 5, 1], [76, -10, 1.3], [81, -2, 1.1]]) put(big, x, z, 0.3, k);
  for (const [x, z] of [[-27, 7], [-30, 2], [28.5, -13], [31, -17], [27, 1.5], [78, 2], [80, -8], [84, 6], [88, -3], [-46, 4], [-52, 10], [-41, 16], [94, 0], [24.6, 7.6]]) put(palm, x, z, 0.2, 0.75 + r() * 0.35);
  const shrub = new Builder(304);
  for (const [x, y, z, k, c] of [[0, 0.45, 0, 1, "#2c8a4e"], [0.8, 0.3, 0.3, 0.7, "#46a354"], [-0.6, 0.35, 0.4, 0.75, "#378f4a"], [0.1, 0.9, -0.1, 0.65, "#5bb25a"]]) shrub.ball(c, [k, k * 0.8, k], x, y, z, { rough: true, r: [x, y * 3, z] });
  g.add(
    scatter(plants.forest(31, "#1f6a4a", "#2f8352"), mats.lit, big, 0.2),
    scatter(plants.forest(32, "#23644d", "#2f7a55", 1), mats.lit, far, 0.18, false),
    scatter(shrub.geometry(), mats.lit, bush, 0.22),
    scatter(plants.tuft("#3f9a4c", "#7cc04e"), mats.leaf, low, 0.22, false),
    scatter(plants.areca(), mats.leaf, palm, 0.1),
    scatter(plants.banana(), mats.leaf, [[-22, 23], [-29, 20], [26, 9.2], [80, 4], [82, 10], [23.5, 7]].map(([x, z]) => ({ x: X + x, y: hill(x, z) - 0.1, z, s: 1.1 + r() * 0.4, r: r() * 6 })), 0.1)
  );
  g.add(ridges(mats));
  const clouds = cloudBank(g);

  // He gets off the bus with his bag, waits for it to pull away, and walks in
  const walk = [[X + 35.2, 9.7], [X + 38.5, 10.6], [X + GATE - 0.4, 10.4]].map(([x, z]) => new THREE.Vector2(x, z));
  const lane = new THREE.QuadraticBezierCurve(...walk), far2 = lane.getLength(), p0 = new THREE.Vector2(), p1 = new THREE.Vector2();
  const him = person(b, 0, 0, MY_SHIRT, {
    pose: "wave", legs: "#2d3f66", bag: true, extra: "#b4281c", close: true, eyes: 2,
    path(t, me) {
      const k = him.k, turn = smooth(0.9, 1, k);
      lane.getPoint(k, p0); lane.getTangent(Math.min(0.999, k), p1);
      me.dist = k * far2; me.going = k > 0 && k < 1 ? 1 - turn : 0;
      me.at(p0.x, 0.02, p0.y, Math.atan2(p1.x, p1.y) * (1 - turn) + -0.25 * turn);
    },
  });
  him.k = 0;
  return {
    group: g, from: GHAT - 50, to: GHAT + 500,
    update({ t, b: beat }) {
      const k = beat - STOP.pu;
      him.k = smooth(-0.2, -0.03, k);
      him.shown = k > -0.205; // behind the bus, once it has stopped
      him.do(k < -0.22 ? "stand" : "wave");
      clouds.update(t, 1 - smooth(-0.35, -0.02, k) * 0.55);
    },
  };
}

/** The hillside with the road cut into it. */
function slope(mats) {
  const xs = [], zs = [], pos = [], cols = [];
  for (let x = -230; x <= 230; x += Math.abs(x) < 72 ? 3 : 10) xs.push(x);
  for (let z = -200; z < -34; z += 7) zs.push(z);
  // a line of points along both edges of every straight, so the edges come out straight
  zs.push(-32, -28, -24, -20.5, -17.6, -16.2, -13, -9.8, -8.4, -6.5, -4.6, -3.2, 0, 3.2, 4.6, 6.5, 8.4, 9.8, 13, 16.2, 17.6, 20, 24, 29, 35, 42, 50, 58, 66);
  const G = { fern: new THREE.Color("#2f8450"), moss: new THREE.Color("#23694b"), deep: new THREE.Color("#1b5146"), moss2: new THREE.Color("#5f7238"), soil: new THREE.Color("#9c4a2e"), yard: new THREE.Color("#b2603c") }, c = new THREE.Color();
  const H = xs.map((x) => zs.map((z) => hill(x, z)));
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    const a = [xs[i], H[i][j], zs[j]], q = [xs[i + 1], H[i + 1][j], zs[j]], e = [xs[i], H[i][j + 1], zs[j + 1]], f = [xs[i + 1], H[i + 1][j + 1], zs[j + 1]];
    for (const tri of [[a, e, q], [q, e, f]]) {
      const mx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, mz = (tri[0][2] + tri[1][2] + tri[2][2]) / 3;
      const steep = Math.max(tri[0][1], tri[1][1], tri[2][1]) - Math.min(tri[0][1], tri[1][1], tri[2][1]);
      nearGhat(mx, mz, near);
      c.copy(G.fern).lerp(G.moss, noise(mx * 0.08, mz * 0.09)).lerp(G.deep, clamp(tri[0][1] / 60));
      // where the road was cut into the hill: moss on the steep parts, bare earth along the edge
      if (near.d < 12) c.lerp(G.moss2, clamp((steep - 1.7) / 2) * (1 - near.d / 12) * 0.9);
      if (near.d < 4.6) c.lerp(G.soil, 0.55);
      if (mx > 25 && mx < 74 && mz > -16 && mz < 12) c.lerp(G.yard, 0.85);
      const k = 0.93 + noise(mx * 3.1, mz * 2.7) * 0.14;
      for (const v of tri) { pos.push(v[0], v[1], v[2]); cols.push(c.r * k, c.g * k, c.b * k); }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mats.lit);
  m.receiveShadow = true;
  m.position.x = X;
  return m;
}

/** The road, wet and winding, with its dashed line. */
function tarmac(mats) {
  const pos = [], cols = [], c = new THREE.Color();
  const strip = (d0, d1, y, color, dash) => {
    c.set(color);
    for (let s = GHAT - 60; s < GHAT + 300; s += dash || 1.3) {
      const e = s + (dash ? dash * 0.45 : 1.3);
      const v = [beside(s, d0, y), beside(s, d1, y), beside(e, d0, y), beside(e, d1, y)], k = 0.95 + noise(s * 1.7, d0) * 0.1;
      for (const i of [0, 1, 2, 2, 1, 3]) { pos.push(v[i].x, v[i].y, v[i].z); cols.push(c.r * k, c.g * k, c.b * k); }
    }
  };
  strip(-3.15, 3.15, 0.04, "#4d4a56"); strip(-0.09, 0.09, 0.08, "#ffe9b8", 4.2);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mats.lit);
  m.receiveShadow = true;
  return m;
}

/** The yellow boards that count the bends. */
function boards(g, b, mats) {
  const [, bend1, , bend2] = ghat.starts;
  const post = (s, d, w, h, y, lines, turn = 0) => {
    b.roadside(GHAT + s, d, 0, turn);
    for (const x of [-w * 0.36, w * 0.36]) b.box("#e9e4da", 0.12, y + h, 0.12, x, -0.4, -0.08);
    b.box("#23222b", w + 0.14, h + 0.14, 0.08, 0, y - 0.07, 0);
    const p = sign(w, h, (c, cw, ch) => {
      c.fillStyle = "#ffc51c"; c.fillRect(0, 0, cw, ch);
      c.strokeStyle = "#23222b"; c.lineWidth = ch * 0.03; c.strokeRect(ch * 0.04, ch * 0.04, cw - ch * 0.08, ch * 0.92);
      c.fillStyle = "#23222b"; c.textAlign = "center"; c.textBaseline = "middle";
      const total = lines.reduce((n, l) => n + l[1], 0); let at = ch * 0.07;
      for (const [text, share, family] of lines) { const th = (ch * 0.86 * share) / total; fitText(c, text, cw * 0.84, th * 0.92, family ? { family, stretch: "normal" } : {}); c.fillText(text, cw / 2, at + th * 0.55); at += th; }
    }, 384);
    const m = new THREE.Mesh(p.geo, mats.signMat(p.tex)), M = b.stack[b.stack.length - 1];
    m.position.set(0, y + h / 2, 0.06).applyMatrix4(M); m.quaternion.setFromRotationMatrix(M);
    g.add(m);
    b.end();
  };
  const { local, name, bends } = signs.ghat;
  post(30, -4.9, 3.6, 2.3, 1.5, [...(local ? [[local, 1.1, "Anek Kannada"]] : []), [name, 1], [`${bends} bends`, 0.8]]);
  // on the outside of each bend, facing down the valley
  for (const [s, d, n] of [[bend1 + 10.2, -5.2, bends - 1], [bend2 + 10.2, 5.2, bends]]) post(s, d, 1.9, 1.3, 1.3, [[`${n}/${bends}`, 1]], -road.yaw(GHAT + s));
}

/** Water off the edge of the plateau: down the rock, under the road and on to the valley. */
function waterfall(g, b) {
  const rock = ["#4c5450", "#5d6660", "#3f4a49"], r = rng(303);
  b.at(X + FALL, 0, 0);
  for (let i = 0; i < 46; i++) {
    const y = 19 + r() * 38, side = r() < 0.5 ? -1 : 1, x = side * (2.6 + r() * 6.5);
    b.ball(rock[i % 3], [2 + r() * 2.2, 1.6 + r() * 2, 1.8], x, y, -19.5 - (y - 19) * 0.42 + r() * 1.5, { r: [r(), r() * 3, r()], rough: true, jitter: 0.1 });
  }
  for (let y = 19; y < 60; y += 3.2) b.box(rock[Math.round(y) % 3], 9, 3.4, 5, 0, y, -23.4 - (y - 19) * 0.42, { r: [-0.3, 0, 0], jitter: 0.1 });
  for (let i = 0; i < 14; i++) b.ball(rock[i % 3], [0.7 + r(), 0.5 + r() * 0.5, 0.8], (r() - 0.5) * 9, 17.7 - i * 1.18, -9 + i * 1.5 + r(), { rough: true });
  // the little bridge
  b.box("#8b8177", 8, 1.6, 0.6, 0, 16.6, -9.1).box("#23222b", 3.4, 1.2, 0.3, 0, 16.3, -8.9);
  b.end();
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uFogC: { value: mood.fog }, uFar: { value: 1 } },
    vertexShader: `varying vec2 v; varying float vD; void main(){ v = uv; vec4 m = modelViewMatrix * vec4(position,1.); vD = -m.z; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform float uTime, uFar; uniform vec3 uFogC; varying vec2 v; varying float vD;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3,289.1)))*4758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        float y = v.y + uTime * 5.5, s = n(vec2(v.x*11., y*.42)) * .6 + n(vec2(v.x*26., y*.9 + 7.)) * .4;
        float edge = abs(v.x - .5) * 2. + (n(vec2(v.y*.7, uTime*1.6)) - .5) * .3;
        if (edge > .96) discard;
        vec3 c = s > .62 ? vec3(1.) : s > .42 ? vec3(.80,.93,.92) : vec3(.50,.74,.77);
        gl_FragColor = vec4(mix(c, uFogC, smoothstep(40., 240., vD) * .75), 1.);
        #include <colorspace_fragment>
      }`,
  });
  const sheet = (points, w0, w1) => {
    const pos = [], uv = [], n = points.length;
    let run = 0;
    points.forEach(([y, z], i) => {
      if (i) run += Math.hypot(y - points[i - 1][0], z - points[i - 1][1]);
      const w = (w0 + ((w1 - w0) * i) / (n - 1)) / 2;
      points[i].run = -run; points[i].w = w;
    });
    for (let i = 0; i < n - 1; i++) {
      const p = points[i], q = points[i + 1];
      const V = [[-p.w, p[0], p[1], 0, p.run], [p.w, p[0], p[1], 1, p.run], [-q.w, q[0], q[1], 0, q.run], [q.w, q[0], q[1], 1, q.run]];
      for (const k of [0, 2, 1, 1, 2, 3]) { pos.push(X + FALL + V[k][0], V[k][1], V[k][2]); uv.push(V[k][3], V[k][4]); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.add(new THREE.Mesh(geo, mat));
  };
  sheet([[59, -38], [57.5, -36.6], [44, -30.6], [42.8, -28.8], [30, -23.6], [28.9, -21.9], [19, -17.6], [18.4, -16.4]], 3.4, 6);
  sheet([[17.3, -8.7], [16.9, -8.2], [9.5, -3.4], [8.8, -2.2], [2, 5], [1.2, 6.5], [-0.05, 16], [-0.4, 27], [-2.2, 62]], 3, 5.4);
}

/** Some of the forest's own people, watching the traffic from the wall. */
function monkeys(b) {
  for (const [s, d, turn, small] of [[ghat.starts[2] + 8, -3.6, Math.PI, 0], [ghat.starts[2] + 10.4, -3.6, Math.PI + 0.7, 0], [ghat.starts[2] + 11.3, -3.6, Math.PI + 0.3, 1], [ghat.starts[4] + 9, 3.6, 0.3, 0]]) {
    b.roadside(GHAT + s, d, 0.5, turn).at(0, 0, 0, 0, small ? 0.62 : 1);
    b.ball("#8a6a4c", [0.24, 0.33, 0.26], 0, 0.3, 0).ball("#8a6a4c", 0.19, 0, 0.72, 0.08).ball("#d9a389", [0.12, 0.13, 0.08], 0, 0.7, 0.2, { jitter: 0 });
    for (const x of [-0.17, 0.17]) b.ball("#d9a389", 0.06, x * 1.1, 0.78, 0.06).bar("#8a6a4c", [x, 0.42, 0.1], [x * 0.7, 0.12, 0.34], 0.05).ball("#8a6a4c", [0.1, 0.09, 0.2], x, 0.08, 0.2);
    for (const x of [-0.05, 0.05]) b.ball("#1b1215", 0.024, x, 0.74, 0.27, { rough: true, jitter: 0 });
    b.bar("#8a6a4c", [0, 0.1, -0.2], [0.12, -0.5, -0.34], 0.035).bar("#8a6a4c", [0.12, -0.5, -0.34], [0.28, -0.78, -0.22], 0.028);
    b.end().end();
  }
}

/** Two storeys, a tiled roof and a gate, at the foot of the hills. */
function college(b, mats, r) {
  const g = new THREE.Group(), WALL = "#f6e6c4", BAND = "#b4483a", W = 30, cx = GATE + 4;
  b.at(X + cx, 0, -6);
  b.box("#cfc0ae", W + 3, 0.5, 13, 0, 0, 0.6).box("#cfc0ae", 7, 0.25, 1, -4, 0, 7.6);
  b.box(WALL, W, 8.2, 7, 0, 0.5, -1.5, { jitter: 0.012 }).box(BAND, W + 0.06, 1, 7.06, 0, 0.5, -1.5).box("#d9c9a8", W + 2.4, 0.35, 11, 0, 4.4, 0.4);
  // corridors on both floors, with pillars and a rail
  for (let i = 0; i <= 8; i++) { const x = -W / 2 + 0.4 + i * ((W - 0.8) / 8); b.box("#fff6e2", 0.5, 8.1, 0.5, x, 0.5, 5.1); }
  b.box("#fff6e2", W, 0.14, 0.2, 0, 5.85, 5.1);
  for (let i = 0; i < 56; i++) b.box("#d9b98a", 0.1, 1.05, 0.08, -W / 2 + 0.6 + i * ((W - 1.2) / 55), 4.75, 5.1, { jitter: 0 });
  for (let f = 0; f < 2; f++) for (let i = 0; i < 8; i++) {
    const x = -W / 2 + 2.2 + i * ((W - 4.4) / 7), y = 0.5 + f * 4.2;
    if (i % 3 === 1) b.box("#7a3b28", 1.35, 2.6, 0.12, x, y, 2.05).box("#4a2320", 1.1, 2.4, 0.14, x, y, 2.06);
    else b.box("#fff6e2", 1.9, 1.75, 0.12, x, y + 1, 2.05).box("#ffe2a0", 1.6, 1.45, 0.14, x, y + 1.15, 2.06, { glow: true, jitter: 0 }).box("#7a3b28", 0.08, 1.45, 0.18, x, y + 1.15, 2.07).box("#7a3b28", 1.6, 0.08, 0.18, x, y + 1.85, 2.07);
  }
  // the roof, tile over tile
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) b.box(i % 2 ? "#cf4a2c" : "#dc5a36", W + 3 - i * 0.18, 0.22, 1.32, 0, 8.72 + i * 0.52, s * (6.6 - i * 1.02) + 0.4, { r: [s * 0.47, 0, 0], jitter: 0.05 });
  b.box("#b43c26", W + 1.6, 0.3, 0.7, 0, 12.35, 0.4).gable(WALL, W - 0.4, 3.4, 11, 0, 8.7, 0.4);
  // porch
  b.box("#fff6e2", 8, 0.4, 3.6, -4, 4.15, 6.4);
  for (const x of [-7.6, -0.4]) b.box("#fff6e2", 0.55, 3.7, 0.55, x, 0.5, 7.8);
  // two up on the corridor, leaning on the rail
  person(b, 6.4, 4.3, "#cfe3f1", { y: 4.75, r: 0.15, pose: "talk", legs: "#2b3a5e", light: 0.2 });
  person(b, 7.5, 4.4, "#cfe3f1", { y: 4.75, r: -0.5, pose: "stand", wear: "kurta", legs: "#f7f1df", hair: "plaits", extra: "#2b3a5e" });
  person(b, -11.2, 4.4, "#cfe3f1", { y: 4.75, r: 0.2, pose: "look", legs: "#2b3a5e" });
  b.end();

  const board = sign(13, 2.3, (c, w, h) => {
    c.fillStyle = "#1c4f8c"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "#ffcf5a"; c.lineWidth = h * 0.04; c.strokeRect(h * 0.07, h * 0.07, w - h * 0.14, h * 0.86);
    c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#ffe08a";
    const { local, name } = signs.pu;
    if (local) { fitText(c, local, w * 0.88, h * 0.44, { family: "Anek Kannada", stretch: "normal" }); c.fillText(local, w / 2, h * 0.33); }
    c.fillStyle = "#fff"; fitText(c, name, w * 0.88, h * 0.3); c.fillText(name, w / 2, h * (local ? 0.74 : 0.53));
  }, 1024);
  const m = new THREE.Mesh(board.geo, mats.signMat(board.tex));
  m.position.set(X + cx - 4, 6.95, 2.32);
  g.add(m);
  b.at(X + cx - 4, 0, 2.2).box("#16304f", 13.3, 2.6, 0.14, 0, 5.65, 0).end();

  // the wall along the road, open at the gate
  b.at(X, 0, 8.9);
  for (let x = 27; x < 74; x += 2.4) { if (Math.abs(x - GATE + 1) < 4.4) continue; b.box(WALL, 2.4, 1.1, 0.28, x, 0, 0).box(BAND, 2.42, 0.18, 0.36, x, 1.1, 0); }
  for (const x of [GATE - 5.4, GATE + 3.6]) b.box("#fff6e2", 0.8, 2.5, 0.8, x, 0, 0).box(BAND, 1, 0.24, 1, x, 2.5, 0).ball("#ffe6a3", 0.24, x, 2.95, 0, { glow: true });
  b.end();
  // cycles, and a red gulmohar in the yard
  for (let i = 0; i < 5; i++) {
    b.at(X + GATE + 9.5 + i * 1.05, 0, 4.4, 1.35);
    for (const x of [-0.5, 0.5]) b.add(new THREE.TorusGeometry(0.32, 0.03, 4, 12), "#23222b", [x, 0.33, 0]);
    const c = ["#d3261f", "#1c4f8c", "#23222b"][i % 3];
    b.bar(c, [-0.5, 0.33, 0], [0.1, 0.4, 0], 0.03).bar(c, [0.1, 0.4, 0], [0.38, 0.85, 0], 0.03).bar(c, [-0.15, 0.85, 0], [0.38, 0.85, 0], 0.03).bar(c, [-0.5, 0.33, 0], [-0.15, 0.85, 0], 0.03).box("#23222b", 0.26, 0.07, 0.14, -0.17, 0.9, 0);
    b.end();
  }
  b.at(X + GATE + 17, 0, 3.4);
  b.cyl("#6b4a3a", 0.34, 3.2, 0, 0, 0).bar("#6b4a3a", [0, 2.8, 0], [2, 4.6, 0.4], 0.16).bar("#6b4a3a", [0, 2.8, 0], [-1.9, 4.7, -0.4], 0.16);
  for (let i = 0; i < 12; i++) b.ball(["#e8452c", "#f2662e", "#3f9a4c"][i % 3], [1.6 + r() * 0.8, 0.7 + r() * 0.35, 1.5 + r() * 0.6], (r() - 0.5) * 6.4, 5 + r() * 1.4, (r() - 0.5) * 4.6, { r: [0, r() * 3, 0], jitter: 0.1 });
  b.end();

  // students in the yard
  b.at(X, 0.02, 0);
  const uniform = (i) => (i % 2 ? { wear: "kurta", legs: "#f7f1df", hair: "plaits", extra: "#2b3a5e" } : { legs: "#2b3a5e" });
  person(b, GATE + 7, 5.6, "#cfe3f1", { ...uniform(0), r: 1.2, pose: "talk", bag: true, extra: "#2c6e63" });
  person(b, GATE + 8.1, 5.9, "#cfe3f1", { ...uniform(1), r: -1.5, pose: "talk", bag: true });
  person(b, GATE + 7.8, 4.7, "#cfe3f1", { ...uniform(1), r: -0.5 });
  person(b, GATE - 3.4, 4.6, "#e9c9a0", { r: 0.7, pose: "talk", wear: "saree", legs: "#1f6f8a", hair: "bun" });
  const M = b.stack[b.stack.length - 1].clone();
  for (const [x0, x1, z, speed, look, start] of [[GATE + 3, GATE + 22, 6.9, 1.1, 0, 0.3], [GATE + 24, GATE - 10, 3.9, 1.0, 1, 0.55], [GATE - 12, GATE + 5, 5.8, 1.2, 0, 0.1]]) {
    person(b, 0, 0, "#cfe3f1", { ...uniform(look), bag: true, extra: ["#b4281c", "#2b3a5e"][look], path: stroll((k, out) => out.set(x0 + (x1 - x0) * k, 0, z).applyMatrix4(M), Math.abs(x1 - x0), { speed, rest: 4, start }) });
  }
  b.end();
  return g;
}

/** Hills behind hills, each paler than the one in front. */
function ridges(mats) {
  const g = new THREE.Group();
  for (const [z, base, tall, seed, color] of [[-235, 34, 66, 3, "#2c6b59"], [-330, 52, 96, 11, "#3c7a68"]]) {
    const pos = [], cols = [], c = new THREE.Color(color), top = (x) => base + fbm(x * 0.008 + seed, seed) * tall;
    for (let x = -420; x < 420; x += 14) {
      const a = [X + x, -20, z], b = [X + x + 14, -20, z], e = [X + x, top(x), z - 30], f = [X + x + 14, top(x + 14), z - 30];
      for (const v of [a, b, e, b, f, e]) { pos.push(...v); cols.push(c.r, c.g, c.b); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, mats.lit));
  }
  return g;
}

/** Cloud caught in the trees. It drifts across, and thins out as the rain stops. */
function cloudBank(g) {
  const mats = [];
  for (const [x, y, z, w, h, seed] of [[-30, 27, -28, 90, 13, 1], [48, 33, -34, 110, 16, 2], [4, 48, -60, 170, 20, 3], [-60, 12, -10, 60, 9, 4], [20, 62, -100, 240, 26, 5]]) {
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uTime: U.uTime, uA: { value: 1 }, uC: { value: mood.low }, uSeed: { value: seed } },
      vertexShader: `varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `uniform float uTime, uA, uSeed; uniform vec3 uC; varying vec2 v;
        float h(vec2 p){ return fract(sin(dot(p, vec2(41.3,289.1)))*4758.5453); }
        float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        void main(){
          vec2 p = vec2(v.x*7. - uTime*.05 + uSeed*9., v.y*1.6 + uSeed);
          float d = n(p)*.6 + n(p*2.3)*.4, e = abs(v.y*2.-1.), s = abs(v.x*2.-1.);
          gl_FragColor = vec4(mix(uC, vec3(1.), .35), smoothstep(.34,.66,d) * (1.-e*e) * (1.-smoothstep(.55,1.,s)) * .8 * uA);
          #include <colorspace_fragment>
        }`,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(X + x, y, z);
    m.renderOrder = 5;
    g.add(m); mats.push(mat);
  }
  return { update(t, a) { for (const m of mats) m.uniforms.uA.value = a; } };
}
