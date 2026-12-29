import * as THREE from "three";
import { Builder, MY_SHIRT, beside, clamp, fitText, road, sign, smooth } from "./kit";
import { person } from "./people";
import { BACK, hollowBody, makeBack, roofLoad, seatRiders, sideGlass } from "./back";
import { mood } from "./look";
import { me } from "../story";

const RED = "#d3261f", CREAM = "#fff1d2", YEL = "#ffb81c", DARK = "#221a1f", STEEL = "#8c98a0";

/** The destination board, the one sign on the bus that changes. */
function paintBoard(ctx, w, h, main, small) {
  ctx.fillStyle = "#120d08";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#ffb52e";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (small) {
    fitText(ctx, small, w * 0.9, h * 0.3, { weight: 600, family: "Anek Kannada", stretch: "normal" });
    ctx.fillText(small, w / 2, h * 0.24);
    fitText(ctx, main, w * 0.92, h * 0.56);
    ctx.fillText(main, w / 2, h * 0.66);
  } else {
    fitText(ctx, main, w * 0.92, h * 0.74);
    ctx.fillText(main, w / 2, h * 0.55);
  }
  // LED grid
  ctx.fillStyle = "rgba(18,13,8,.55)";
  for (let x = 0; x < w; x += 5) ctx.fillRect(x, 0, 1.4, h);
  for (let y = 0; y < h; y += 5) ctx.fillRect(0, y, w, 1.4);
}

export function makeBus(mats, seed = 7) {
  const g = new THREE.Group();
  const body = new Builder(seed);
  const L = 5.4;

  const prof = new THREE.Shape();
  // only the front is solid: behind it are the people, and the windows
  const hollow = 3.86;
  prof.moveTo(hollow, 0.55);
  prof.lineTo(L - 0.1, 0.55);
  prof.quadraticCurveTo(L + 0.05, 0.6, L + 0.05, 1.2);
  prof.lineTo(L - 0.12, 2.0);
  prof.quadraticCurveTo(L - 0.35, 3.25, L - 0.95, 3.3);
  prof.lineTo(hollow, 3.3);
  prof.closePath();
  const shell = new THREE.ExtrudeGeometry(prof, { depth: 2.36, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 6 });
  body.add(shell, RED, [0, 0, -1.18], [0, 0, 0], 1, { jitter: 0.015 });
  hollowBody(body, L, hollow);

  // Paint: yellow waistline, dark skirt
  for (const z of [-1, 1]) {
    body.box(YEL, 10.3, 0.13, 0.07, -0.1, 1.5, z * 1.31);
    for (const [a, b] of [[-5.25, -4.21], [-2.79, 2.64], [4.06, 5.05]]) body.box(YEL, b - a, 0.06, 0.07, (a + b) / 2, 0.82, z * 1.31);
    body.box(DARK, 10.4, 0.2, 0.06, -0.1, 0.42, z * 1.27);
    for (const wx of [-3.5, 3.35]) body.add(new THREE.CylinderGeometry(0.72, 0.72, 0.04, 28, 1, false, 0, Math.PI), "#17131a", [wx, 0.55, z * 1.3], [Math.PI / 2, z > 0 ? Math.PI / 2 : Math.PI / 2, 0], 1);
  }
  // Roof rack with luggage
  for (const z of [-1, 1]) body.bar(STEEL, [-4.6, 3.75, z], [3.1, 3.75, z], 0.035);
  for (let i = 0; i < 8; i++) {
    const x = -4.6 + i * 1.1;
    for (const z of [-1, 1]) body.bar(STEEL, [x, 3.38, z], [x, 3.75, z], 0.03);
    body.bar(STEEL, [x, 3.46, -1], [x, 3.46, 1], 0.03);
  }
  roofLoad(body, L);
  // Bumper, grille, mirrors
  body.box(STEEL, 0.25, 0.28, 2.5, L + 0.12, 0.5, 0);
  body.box(DARK, 0.06, 0.42, 1.5, L + 0.18, 0.95, 0);
  for (const z of [-0.5, -0.25, 0, 0.25, 0.5]) body.box(STEEL, 0.08, 0.36, 0.05, L + 0.2, 0.98, z);
  for (const z of [-1, 1]) {
    body.bar(DARK, [L - 0.35, 2.6, z * 1.3], [L + 0.25, 2.5, z * 1.68], 0.03);
    body.box(DARK, 0.08, 0.5, 0.26, L + 0.25, 2.05, z * 1.68);
    body.cyl(CREAM, 0.23, 0.08, L + 0.16, 1.02, z * 0.95, { r: [0, 0, Math.PI / 2], fine: true });
  }
  // A marigold garland across the front
  for (let i = 0; i <= 22; i++) {
    const t = i / 22 - 0.5;
    body.ball(i % 3 ? "#ff9a1f" : "#ffce2e", 0.085, L + 0.12 - (0.25 - t * t) * 0.02, 1.72 - (0.25 - t * t) * 1.15, t * 2.3);
  }
  g.add(body.build(mats));

  // Windows: glass by day, lamplight by night
  const winMat = new THREE.MeshBasicMaterial({ color: "#17434a" }), paneMat = new THREE.MeshBasicMaterial({ color: "#17434a", transparent: true, depthWrite: false });
  mats.patch(winMat); mats.patch(paneMat);
  const win = new Builder(3), panes = new Builder(3);
  for (const z of [-1, 1]) win.box("#fff", 0.8, 0.95, 0.03, 4.5, 1.85, z * 1.345, { jitter: 0 });
  win.add(new THREE.PlaneGeometry(2.3, 1.05), "#fff", [L + 0.0, 2.05, 0], [0, Math.PI / 2, 0], 1, { jitter: 0 });
  sideGlass(panes);
  g.add(new THREE.Mesh(win.geometry(), winMat), new THREE.Mesh(panes.geometry(), paneMat));
  seatRiders(new Builder(), g);

  // Lettering
  const name = sign(7.6, 0.52, (ctx, w, h) => {
    ctx.fillStyle = RED;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = CREAM;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    const name = me.name.toUpperCase();
    if (me.local) {
      fitText(ctx, me.local, w * 0.36, h * 0.8, { family: "Anek Kannada", stretch: "normal" });
      ctx.fillText(me.local, w * 0.02, h * 0.56);
    }
    ctx.textAlign = me.local ? "right" : "center";
    fitText(ctx, name, w * (me.local ? 0.5 : 0.8), h * 0.92);
    ctx.fillText(name, w * (me.local ? 0.98 : 0.5), h * 0.58);
  }, 1024);
  const nameMat = mats.signMat(name.tex);
  for (const z of [-1, 1]) {
    const m = new THREE.Mesh(name.geo, nameMat);
    m.position.set(-0.05, 1.17, z * 1.325);
    if (z < 0) m.rotation.y = Math.PI;
    m.scale.x = 0.72;
    g.add(m);
  }

  let board = { main: me.city.toUpperCase(), small: me.cityLocal };
  const dest = sign(2.1, 0.52, (ctx, w, h) => paintBoard(ctx, w, h, board.main, board.small), 512);
  const destMat = mats.signMat(dest.tex, true);
  const front = new THREE.Mesh(dest.geo, destMat);
  front.position.set(L - 0.12, 2.95, 0);
  front.rotation.y = Math.PI / 2;
  const back = new THREE.Mesh(dest.geo, destMat);
  back.position.set(-L - 0.15, 3.11, 0);
  back.rotation.y = -Math.PI / 2;
  back.scale.set(0.66, 0.56, 1);
  const side = new THREE.Mesh(dest.geo, destMat);
  side.position.set(2.75, 3.06, 1.36);
  side.scale.setScalar(0.8);
  g.add(front, back, side);

  const plate = sign(0.95, 0.2, (ctx, w, h) => {
    ctx.fillStyle = "#ffd21f";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#111";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    fitText(ctx, me.plate, w * 0.92, h * 0.86, { stretch: "normal", weight: 700 });
    ctx.fillText(me.plate, w / 2, h * 0.56);
  }, 256);
  for (const s of [1, -1]) {
    const m = new THREE.Mesh(plate.geo, mats.signMat(plate.tex));
    m.position.set(s > 0 ? L + 0.26 : -L - 0.2, s > 0 ? 0.66 : 0.3, 0);
    m.rotation.y = (s * Math.PI) / 2;
    g.add(m);
  }

  // Wheels
  const wb = new Builder(5);
  wb.cyl("#1b1719", 0.52, 0.34, 0, -0.17, 0, { fine: true });
  wb.cyl("#c9ccc6", 0.31, 0.36, 0, -0.18, 0, { fine: true, jitter: 0 }).cyl(STEEL, 0.25, 0.38, 0, -0.19, 0, { fine: true, jitter: 0 });
  for (let i = 0; i < 5; i++) wb.ball("#d9d3c4", 0.05, Math.cos(i * 1.257) * 0.17, 0.2, Math.sin(i * 1.257) * 0.17);
  const wheelGeo = wb.geometry();
  const wheels = [];
  for (const x of [-3.5, 3.35]) for (const z of [-1.17, 1.17]) {
    const w = new THREE.Group();
    const m = new THREE.Mesh(wheelGeo, mats.lit);
    m.rotation.x = z > 0 ? Math.PI / 2 : -Math.PI / 2;
    m.castShadow = true;
    w.add(m);
    w.position.set(x, 0.52, z);
    g.add(w);
    wheels.push(w);
  }

  // Headlamps
  const beamGeo = new THREE.ConeGeometry(2.6, 15, 16, 1, true);
  beamGeo.translate(0, -7.5, 0);
  beamGeo.rotateZ(Math.PI / 2);
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uA: { value: 0 } },
    vertexShader: `varying float vX; varying vec3 vN, vV; void main(){ vX = position.x; vN = normalMatrix*normal; vec4 m = modelViewMatrix * vec4(position,1.); vV = -m.xyz; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform float uA; varying float vX; varying vec3 vN, vV; void main(){ float f = 1. - clamp(vX/15., 0., 1.), e = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(vec3(1.,.82,.5) * f*f*e*e*uA*.6, 1.); }`,
  });
  for (const z of [-0.95, 0.95]) {
    const b = new THREE.Mesh(beamGeo, beamMat);
    b.position.set(L + 0.2, 1.02, z);
    b.rotation.z = -0.05;
    g.add(b);
  }

  // A soft shadow under the bus, for devices without real shadows
  const blob = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 5),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: `varying vec2 v; void main(){ v = uv*2.-1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `varying vec2 v; void main(){ vec2 a = abs(v); float d = (1.-smoothstep(.55,1.,a.x))*(1.-smoothstep(.25,1.,a.y)); gl_FragColor = vec4(.05,.02,.06, d*.5); }`,
    })
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.06;
  g.add(blob);

  // At the last stop he rides on the roof, the way you do when you want to see where you are going
  const rider = person(new Builder(), 0.9, 0.1, MY_SHIRT, { on: g, y: 3.42, r: Math.PI / 2, pose: "sit", seat: 0.42, close: true, eyes: 0 });

  const rear = makeBack(mats, g, L);

  const day = new THREE.Color("#1c4a50"), lamp = new THREE.Color("#ffc766");
  let last = null, roll = 0, sway = 0;
  return {
    group: g, rider, rear,
    setBoard(main, small) {
      board = { main: main.toUpperCase(), small };
      dest.paint();
    },
    /** `run` is how fast the country goes by where the bus itself stays in its place, and `aside` how far it has moved over. */
    update(s, t, dt, run = 0, aside = 0) {
      // from one country to another is no drive
      const way = last === null || Math.abs(s - last) > 400 ? 0 : s - last;
      const v = dt === 0 ? 0 : clamp(way / dt, -60, 60) + run;
      roll -= (way + run * dt) / 0.52;
      last = s;
      sway += (clamp(Math.abs(v) / 14) - sway) * 0.08;
      beside(s, road.lane(s) - aside, BACK.lift, g.position);
      g.rotation.set(Math.sin(t * 2.3) * 0.008 * sway, road.yaw(s), Math.atan(road.dy(s)) + Math.sin(t * 3.1) * 0.004 * sway);
      g.position.y += Math.abs(Math.sin(t * 9)) * 0.015 * (0.3 + sway);
      for (const w of wheels) w.rotation.z = roll;
      const late = smooth(0.25, 0.9, mood.night);
      winMat.color.copy(day).lerp(lamp, late);
      paneMat.color.copy(winMat.color);
      paneMat.opacity = 0.2 + 0.5 * late;
      beamMat.uniforms.uA.value = smooth(0.4, 0.95, mood.night);
      return v;
    },
  };
}
