import * as THREE from "three";
import { Builder, MY_SHIRT, beside, clamp, mix, road, sign, smooth } from "../kit";
import { GREENS, LCD, TONES, U } from "../look";
import { drawText, textWidth } from "../pixelfont";
import { me, start } from "../../story";

const SKIN = "#91593a", SKIN2 = "#7d4a2f";
/** The size of the screen on the phone, and where it sits. */
export const GLASS = { w: 1.58, h: 1.58 * (LCD.rows / LCD.cols), y: 1.0, z: 0.415 };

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

/** The picture on a keypad phone: 96 by 54 dots in four greens. `view` is what its "network" brings in. */
export function lcd(view = null) {
  const c = document.createElement("canvas");
  c.width = LCD.cols; c.height = LCD.rows;
  const ctx = c.getContext("2d", { willReadFrequently: false });
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  const u = { tView: { value: view }, tText: { value: tex }, uView: { value: view ? 1 : 0 }, uOn: { value: 1 }, uSig: { value: 1 }, uTime: U.uTime, ...GREENS };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: `varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `
      uniform sampler2D tView, tText; uniform float uView, uOn, uSig, uTime; varying vec2 v;
      ${TONES}
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      void main(){
        vec2 n = vec2(${LCD.cols}., ${LCD.rows}.), cell = floor(v*n), f = fract(v*n);
        float weak = 1. - uSig, beat = floor(uTime*10.);
        // a weak signal slips lines sideways and drops dots
        float slip = (h(vec2(floor(cell.y/4.), beat)) - .5) * step(.55, h(vec2(floor(cell.y/6.), beat+3.))) * weak * weak * 26.;
        vec2 q = (vec2(mod(cell.x + floor(slip), n.x), cell.y) + .5) / n;
        float l = luma(texture2D(tView, q).rgb);
        float snow = h(cell + beat*1.7);
        l = mix(l, snow*.62, smoothstep(.2, .95, weak));
        vec4 t = texture2D(tText, (cell+.5)/n);
        float tone = uView > .5 ? step4(l, bayer(cell)) : 1.;
        tone = mix(tone, 1., t.g); tone = mix(tone, 0., t.r);
        vec3 col = greens(clamp(tone, 0., 1.));
        float w = fwidth(v.x)*n.x;
        float gap = smoothstep(0., .16, f.x) * smoothstep(0., .16, f.y);
        col *= 1. - .22 * (1.-gap) * smoothstep(.45, .12, w);
        col = mix(uTone0*.55, col, uOn);
        col += vec3(.05,.07,.06) * smoothstep(.45,.5, fract(v.x*.9 - v.y*.35 + .12)) * (1.-uOn*.7);
        gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>
      }`,
  });
  return { u, mat, ctx, paint(draw) { ctx.clearRect(0, 0, c.width, c.height); draw(ctx, c.width, c.height); tex.needsUpdate = true; } };
}
// In the text layer, red is a dark dot and green is a clear one behind it
const INK = "#ff0000", CLEAR = "#00ff00";

/** A keypad phone. The back comes off, the way it did when that was how you fixed one. */
export function handset(mats, scale = 1, screen = lcd()) {
  const group = new THREE.Group();
  group.scale.setScalar(scale);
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
    group, open, glass, lcd: screen,
    /** For the repair table: dark, or awake and saying hello. */
    screen(lit, t) {
      screen.u.uOn.value += ((lit ? 1 : 0) - screen.u.uOn.value) * 0.18;
      const now = lit ? `on${Math.floor(t * 2) % 2}` : "off";
      if (now === was) return;
      was = now;
      screen.paint((c, w) => {
        if (!lit) return;
        c.fillStyle = INK;
        drawText(c, "HELLO!", (w - textWidth("HELLO!", 2)) / 2, 12, 2);
        drawText(c, start.phone.name, (w - textWidth(start.phone.name)) / 2, 36);
        if (now === "on1") c.fillRect((w - 26) / 2, 47, 26, 1);
      });
    },
  };
}
const KEYS = { x: (k) => (k - 1) * 0.56, y: (row, k) => -0.36 - row * 0.4 - (k === 1 ? 0.03 : 0) };

const limb = (b, color, a, c, r0, r1, sides = 11) => {
  const va = new THREE.Vector3(...a), vc = new THREE.Vector3(...c), d = vc.clone().sub(va);
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  const m = va.add(vc).multiplyScalar(0.5);
  b.add(new THREE.CylinderGeometry(r1, r0, d.length(), sides), color, [m.x, m.y, m.z], [e.x, e.y, e.z], 1, { jitter: 0.018 });
};
const finger = (b, pts, radii, nail) => {
  for (let i = 0; i < pts.length; i++) {
    b.ball(SKIN, radii[i], ...pts[i], { fine: true, jitter: 0.018 });
    if (i) limb(b, SKIN, pts[i - 1], pts[i], radii[i - 1], radii[i]);
  }
  b.ball("#d9a184", nail[1], ...nail[0], { fine: true, jitter: 0.01 });
};

/** Your right hand, holding the phone up to the sky. */
function hand(mats) {
  const b = new Builder(204);
  b.ball(SKIN2, [0.98, 1.15, 0.36], 0.12, -1.45, -0.62, { fine: true });
  for (let i = 0; i < 4; i++) {
    const y = -0.42 - i * 0.44, s = [1, 1.04, 0.98, 0.86][i], x = [0, 0.02, 0, -0.05][i];
    finger(b, [[0.1, y - 0.28, -0.62], [-1.0, y - 0.1, -0.5], [-1.21, y, 0.02], [-0.98 + x, y + 0.05, 0.43]], [0.2 * s, 0.2 * s, 0.185 * s, 0.155 * s], [[-0.88 + x, y + 0.07, 0.545], [0.1 * s, 0.085 * s, 0.05]]);
  }
  finger(b, [[0.75, -2.0, -0.55], [1.2, -1.45, -0.2], [1.27, -0.85, 0.24], [1.0, -0.42, 0.47]], [0.34, 0.27, 0.225, 0.18], [[0.93, -0.33, 0.605], [0.115, 0.135, 0.05]]);
  limb(b, SKIN, [0.15, -1.45, -0.66], [1.25, -2.75, -0.55], 0.74, 0.5, 14);
  limb(b, SKIN, [1.2, -2.7, -0.55], [2.1, -3.75, -0.4], 0.5, 0.56, 14);
  // the yellow shirt
  limb(b, "#e3a512", [1.62, -3.12, -0.5], [1.82, -3.36, -0.47], 0.72, 0.75, 16);
  limb(b, MY_SHIRT, [1.78, -3.3, -0.47], [4.4, -6.3, 0.1], 0.71, 1.15, 16);
  return b.build(mats);
}

/** On an upright screen: how much of the width the phone's own screen takes, and how far down it sits. */
const onPhone = (aspect) => Math.min(0.52, 0.36 / aspect);
export const sink = (aspect) => 0.18 + (1.35 * aspect * onPhone(aspect)) / GLASS.w;

/** Where the first shot happens, and how it looks out over the fields. */
export const HERO = { x: 52, d: 15, y: 7.2 };

/**
 * The first shot. The phone follows the pointer while it looks for a signal, and
 * the picture on its screen is the village itself, drawn live at 96 by 54.
 */
export function heroPhone(mats, view) {
  const rig = new THREE.Group();
  beside(HERO.x, HERO.d, HERO.y, rig.position);
  rig.rotation.y = road.yaw(HERO.x);
  const held = new THREE.Group();
  const phone = handset(mats, 1, lcd(view));
  const fingers = hand(mats);
  held.add(phone.group, fingers);
  rig.add(held);
  let shown = "", sig = 0, x = 0, y = 0, since = 0;
  const glass = new THREE.Vector3();

  const draw = (label, bars, blink) => phone.lcd.paint((c, w) => {
    // the status line: aerial and bars on the left, battery on the right
    c.fillStyle = CLEAR; c.fillRect(0, 0, w, 9);
    c.fillStyle = INK;
    c.fillRect(2, 1, 5, 1); c.fillRect(3, 2, 3, 1); c.fillRect(4, 1, 1, 7);
    [3, 4, 6, 7].forEach((tall, i) => c.fillRect(9 + i * 3, i < bars ? 8 - tall : 7, 2, i < bars ? tall : 1));
    c.fillRect(w - 13, 2, 10, 5); c.fillRect(w - 3, 3, 1, 3);
    c.fillStyle = CLEAR; c.fillRect(w - 12, 3, 8, 3);
    c.fillStyle = INK; c.fillRect(w - 11, 3, 4, 3);
    if (!label || !blink) return;
    const tw = textWidth(label), lx = Math.round((w - tw) / 2), ly = bars ? 14 : 24;
    c.fillStyle = CLEAR; c.fillRect(lx - 3, ly - 2, tw + 5, 11);
    c.fillStyle = INK; drawText(c, label, lx, ly);
  });

  return {
    rig, phone,
    /** Puts the camera in front of the phone; k = 1 fills the whole window with its screen. */
    frame(camera, k, aspect, fov) {
      const a = THREE.MathUtils.degToRad(fov) / 2, tall = aspect < 1;
      const near = Math.min(GLASS.h / 2 / Math.tan(a), GLASS.w / 2 / (Math.tan(a) * aspect));
      const e = k * k * (3 - 2 * k), far = tall ? GLASS.z + GLASS.w / (2 * Math.tan(a) * aspect * onPhone(aspect)) : 6.5;
      // on an upright screen only the top of the phone shows, so hold it higher up
      fingers.position.y = tall ? 0.55 : 0;
      glass.set(0, GLASS.y, GLASS.z);
      const from = new THREE.Vector3(tall ? 0 : -0.5, tall ? -1.1 : -0.9, far), look = new THREE.Vector3(tall ? 0 : 0.12, tall ? -0.35 : -0.12, 0);
      // fly along a curve so the last part is straight at the glass
      const z = mix(far, GLASS.z + near, 1 - (1 - e) ** 1.6);
      camera.position.set(mix(from.x, 0, smooth(0, 0.8, k)), mix(from.y, GLASS.y, smooth(0, 0.85, k)), z);
      look.lerp(glass, smooth(0, 0.8, k));
      rig.updateMatrixWorld();
      camera.position.applyMatrix4(rig.matrixWorld);
      look.applyMatrix4(rig.matrixWorld);
      camera.lookAt(look);
    },
    /** The hand comes back, and has to look for network again. */
    reset() { sig = x = y = since = 0; },
    /** @returns how good the signal is, 0 to 1 */
    update(t, dt, { mx, my, moved, dive, found }) {
      // without a pointer the hand searches by itself, and finds the spot after a few seconds
      const wander = 1 - smooth(3.2, 4.6, t);
      const gx = moved ? mx : 0.34 - Math.sin(t * 1.3) * 0.8 * wander, gy = moved ? my : -0.42 + Math.cos(t * 1.7) * 0.5 * wander;
      const free = 1 - smooth(0.05, 0.5, dive);
      const k = 1 - Math.exp(-dt * 4);
      x += (gx * free - x) * k; y += (gy * free - y) * k;
      held.position.set(x * 0.42, -y * 0.3 + Math.sin(t * 1.4) * 0.035 * free, 0);
      held.rotation.set((-0.13 + y * 0.12) * free, (-0.2 + x * 0.22) * free, (-0.05 - x * 0.09 + Math.sin(t * 0.9) * 0.012) * free);
      const close = 1 - clamp(Math.hypot(x - 0.34, (y + 0.42) * 0.9) / 0.95);
      const goal = Math.max(smooth(0.35, 0.8, close), found ? 0.82 : 0, smooth(0.02, 0.18, dive));
      sig += (goal - sig) * (1 - Math.exp(-dt * 5));
      if (dt === 0) sig = goal;
      const bars = sig > 0.6 ? 1 : 0, blink = bars || Math.floor(t * 1.6) % 2 === 0;
      since = bars ? since + dt : 0;
      // once there is a signal, the phone says what to do with it
      const more = start.phone.then && since > 2.4 && (since - 2.4) % 4.4 < 2.8;
      const label = dive > 0.42 ? "" : !bars ? start.phone.none : more ? start.phone.then : start.phone.some;
      const key = `${label}${bars}${blink}`;
      if (key !== shown) { shown = key; draw(label, bars, blink); }
      phone.lcd.u.uSig.value = sig;
      return sig;
    },
  };
}
