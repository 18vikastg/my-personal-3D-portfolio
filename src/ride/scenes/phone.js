import * as THREE from "three";
import { Builder, MY_SHIRT, mix, sign, smooth } from "../kit";
import { drawText, textWidth } from "../pixelfont";
import { me, start } from "../../story";

/** Its screen has 96 by 54 dots, and this is where it sits. */
const LCD = { cols: 96, rows: 54 }, GLASS = { w: 1.58, h: 1.58 * (LCD.rows / LCD.cols), y: 1.0, z: 0.415 };

/** A slab with round corners. The long sides curve in and the short ones out, the way phones did. */
function slab(w, h, r, depth, waist = 0) {
  const a = w / 2 - r, b = h / 2 - r, pts = [], N = 8;
  const corner = (k, i) => {
    const t = ((k + i / N) * Math.PI) / 2, sx = k === 0 || k === 3 ? 1 : -1, sy = k < 2 ? 1 : -1;
    return [sx * a + Math.cos(t) * r, sy * b + Math.sin(t) * r];
  };
  for (let k = 0; k < 4; k++) {
    for (let i = 0; i <= N; i++) pts.push(corner(k, i));
    const from = corner(k, N), to = corner((k + 1) % 4, 0);
    for (let i = 1; i < N; i++) pts.push([mix(from[0], to[0], i / N), mix(from[1], to[1], i / N)]);
  }
  const outline = pts.map(([x, y]) => new THREE.Vector2(x * (1 - waist * (1 - ((2 * y) / h) ** 2)), y * (1 + 0.03 * (1 - ((2 * x) / w) ** 2))));
  const bevel = Math.min(0.07, depth * 0.3);
  return new THREE.ExtrudeGeometry(new THREE.Shape(outline), { depth: depth - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 }).translate(0, 0, bevel - depth / 2);
}

/** What is on the screen: dark dots on green, which `paint` draws in black. */
function lcd() {
  const c = document.createElement("canvas");
  c.width = LCD.cols; c.height = LCD.rows;
  const ctx = c.getContext("2d"), tex = new THREE.CanvasTexture(c);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  const u = { tText: { value: tex }, uOn: { value: 1 }, uDark: { value: new THREE.Color("#17261a") }, uLight: { value: new THREE.Color("#cbe66a") } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: `varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `
      uniform sampler2D tText; uniform float uOn; uniform vec3 uDark, uLight; varying vec2 v;
      void main(){
        vec2 n = vec2(${LCD.cols}., ${LCD.rows}.), cell = floor(v*n), f = fract(v*n);
        vec3 col = mix(uLight, uDark, texture2D(tText, (cell+.5)/n).a);
        float w = fwidth(v.x)*n.x;
        float gap = smoothstep(0., .16, f.x) * smoothstep(0., .16, f.y);
        col *= 1. - .22 * (1.-gap) * smoothstep(.45, .12, w);
        col = mix(uDark*.55, col, uOn);
        col += vec3(.05,.07,.06) * smoothstep(.45,.5, fract(v.x*.9 - v.y*.35 + .12)) * (1.-uOn*.7);
        gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>
      }`,
  });
  return { u, mat, paint(draw) { ctx.clearRect(0, 0, c.width, c.height); draw(ctx, c.width); tex.needsUpdate = true; } };
}

/** A keypad phone. The back comes off, the way it did when that was how you fixed one. */
export function handset(mats) {
  const group = new THREE.Group(), screen = lcd();
  const b = new Builder(201);
  const BODY = "#1d3557", PLATE = "#2c4c78";
  b.add(slab(1.98, 4.4, 0.7, 0.5, 0.055), BODY, [0, 0, 0.06], [0, 0, 0], 1, { jitter: 0.012 });
  b.add(slab(1.78, 4.16, 0.62, 0.1, 0.055), PLATE, [0, 0, 0.31], [0, 0, 0], 1, { jitter: 0.012 });
  b.add(slab(1.78, 1.16, 0.2, 0.08), "#0b1512", [0, GLASS.y, 0.365], [0, 0, 0], 1, { jitter: 0 });
  for (let i = 0; i < 5; i++) b.box("#0d1a2c", 0.09, 0.05, 0.02, -0.26 + i * 0.13, 1.87, 0.36);
  // keys: a wide one in the middle, then twelve
  const key = new THREE.CylinderGeometry(1, 1.08, 1, 18);
  b.add(key, "#dfe8df", [0, 0.16, 0.38], [Math.PI / 2, 0, 0], [0.34, 0.12, 0.13]);
  for (const s of [-1, 1]) b.add(key, s < 0 ? "#53c06a" : "#e5483b", [s * 0.62, 0.14, 0.38], [Math.PI / 2, 0, s * 0.18], [0.19, 0.1, 0.11]);
  for (let row = 0; row < 4; row++) for (let k = 0; k < 3; k++) b.add(key, "#e9efe4", [KEYS.x(k), KEYS.y(row, k), 0.38], [Math.PI / 2, 0, 0], [0.235, 0.12, 0.15], { jitter: 0.02 });
  // the well the battery sits in
  b.add(slab(1.6, 3.1, 0.3, 0.06), "#0f1d31", [0, -0.35, -0.2]).box("#d8b45a", 0.34, 0.1, 0.04, 0.3, 0.86, -0.235);
  b.box("#e9efe4", 0.7, 0.42, 0.02, -0.3, -1.62, -0.235).box("#1b1719", 0.5, 0.04, 0.03, -0.3, -1.5, -0.235).box("#1b1719", 0.36, 0.04, 0.03, -0.36, -1.38, -0.235);
  group.add(b.build(mats));

  const labels = sign(1.62, 1.9, (c, w, h) => {
    c.textAlign = "center"; c.textBaseline = "middle";
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"].forEach((d, i) => {
      const k = i % 3, row = Math.floor(i / 3), x = w / 2 + (KEYS.x(k) / 1.62) * w, y = h / 2 - ((KEYS.y(row, k) + 0.95) / 1.9) * h;
      const kn = "೧೨೩೪೫೬೭೮೯ ೦ "[i];
      c.fillStyle = "#1d3557";
      c.font = `700 ${h * 0.098}px "Anek", sans-serif`;
      c.fillText(d, x - (me.local && kn !== " " ? w * 0.045 : 0), y + h * 0.008);
      if (me.local && kn !== " ") { c.fillStyle = "#c8431f"; c.font = `600 ${h * 0.066}px "Anek Kannada", sans-serif`; c.fillText(kn, x + w * 0.05, y + h * 0.006); }
    });
  }, 768);
  const lm = new THREE.Mesh(labels.geo, mats.patch(new THREE.MeshLambertMaterial({ map: labels.tex, transparent: true, depthWrite: false })));
  lm.position.set(0, -0.95, 0.447);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(GLASS.w, GLASS.h), screen.mat);
  glass.position.set(0, GLASS.y, GLASS.z);
  group.add(lm, glass);

  const bb = new Builder(202);
  bb.add(slab(1.36, 2.1, 0.16, 0.16), "#d9dfe2", [0, 0, 0]).box("#e8833a", 1.24, 0.62, 0.18, 0, -0.76, 0).box("#1b1719", 0.86, 0.12, 0.19, 0, 0.35, 0).box("#1b1719", 0.56, 0.12, 0.19, -0.15, 0.1, 0);
  const battery = bb.build(mats);
  const cb = new Builder(203), COVER = "#2fb1a4";
  cb.add(slab(1.88, 3.5, 0.62, 0.14, 0.04), COVER, [0, 0, 0], [0, 0, 0], 1, { jitter: 0.012 });
  for (let i = 0; i < 4; i++) cb.box("#1d7f77", 0.62, 0.055, 0.03, 0, -1.3 + i * 0.13, -0.075);
  const cover = cb.build(mats);
  // a sticker on the back, because every phone in a village had one
  const st = sign(0.86, 0.86, (c, w) => {
    c.fillStyle = "#fff6e4"; c.beginPath(); c.arc(w / 2, w / 2, w * 0.49, 0, 7); c.fill();
    c.fillStyle = MY_SHIRT; c.beginPath(); c.arc(w / 2, w / 2, w * 0.42, 0, 7); c.fill();
    c.fillStyle = "#1d3557"; c.textAlign = "center"; c.textBaseline = "middle";
    c.font = `800 ${w * 0.6}px "Anek", sans-serif`; c.fillText(me.name[0], w / 2, w * 0.54);
  }, 256);
  const sticker = new THREE.Mesh(st.geo, mats.patch(new THREE.MeshLambertMaterial({ map: st.tex, transparent: true, depthWrite: false })));
  sticker.position.set(0, 0.86, -0.08); sticker.rotation.set(0, Math.PI, 0.16);
  cover.add(sticker);
  group.add(battery, cover);
  const open = (k) => {
    const out = smooth(0, 0.6, k), pop = smooth(0.35, 1, k);
    cover.position.set(-out * 1.9, -0.4 - out * 1.1, -0.28 - out * 0.9);
    cover.rotation.set(0, out * 0.5, -out * 0.5);
    battery.position.set(pop * 1.7, -0.55 + pop * 0.5, -0.15 - pop * 1.5);
    battery.rotation.set(pop * 0.4, -pop * 0.5, pop * 0.5);
  };
  open(0);
  let was = null;
  return {
    group, open,
    /** For the repair table: dark, or awake and saying hello. */
    screen(lit, t) {
      screen.u.uOn.value += ((lit ? 1 : 0) - screen.u.uOn.value) * 0.18;
      const now = lit ? `on${Math.floor(t * 2) % 2}` : "off";
      if (now === was) return;
      was = now;
      screen.paint((c, w) => {
        if (!lit) return;
        drawText(c, "HELLO!", (w - textWidth("HELLO!", 2)) / 2, 12, 2);
        drawText(c, start.phone, (w - textWidth(start.phone)) / 2, 36);
        if (now === "on1") c.fillRect((w - 26) / 2, 47, 26, 1);
      });
    },
  };
}
const KEYS = { x: (k) => (k - 1) * 0.56, y: (row, k) => -0.36 - row * 0.4 - (k === 1 ? 0.03 : 0) };
