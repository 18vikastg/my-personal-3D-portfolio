import * as THREE from "three";
import { me } from "../story";
import { TIERS } from "./quality";
import { Print, U, materials, mood, setMood, sky } from "./look";
import { buildLand, makeRain } from "./land";
import { makeBus } from "./bus";
import { BACK } from "./back";
import { GHAT, clamp, mix, smooth } from "./kit";
import { Veil } from "./veil";
import { newShot, shotAt } from "./camera";
import { ROUTE, STOP } from "./route";
import { Cast, hire } from "./people";
import { PACE, laneScene } from "./scenes/lane";
import { schoolScene, villageScene } from "./scenes/village";
import { ghatScene } from "./scenes/ghat";
import { highway } from "./scenes/highway";
import { campus } from "./scenes/campus";
import { street } from "./scenes/street";
import { stall } from "./scenes/stall";
import { plant } from "./scenes/plant";
import { cinema, hoarding, morning } from "./scenes/night";

const idle = () => new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 120 }) : setTimeout(r, 16)));
const NOON = new THREE.Vector3(-0.35, 0.32, -0.88).normalize();
const SUNSET = new THREE.Vector3(0.55, 0.2, -0.8).normalize();
const SUNRISE = new THREE.Vector3(0.995, 0.155, 0).normalize();

/**
 * The ride. `state` is shared with the page:
 *   beat     where the page has scrolled to
 *   lean     how far the picture is moved aside to make room for words (0 to 1)
 *   back     where the first screen wants the back of the bus: { m: pixels for a metre, x: its middle, y: the road under it }
 *   glue     called with the four corners of the part of it that the page writes on, and how much of the mist is in front of it. Without it the bus has the name painted on
 *   company  the name on the last sign and the bus
 *   fix      set while the visitor repairs the phone on the table
 *   signed   set when the visitor signs the batch
 *   shop     which shop's film is on the board: the bus waits in front of that one. Without it the view is the whole street
 *   cue      a new value when that film starts, so that the screens in the street start with it
 *   horn     1 at the moment the horn sounds, fading to 0
 *   reel     no words to make room for, so everything comes closer
 *   pass     a lorry on its way past, to a stop far away: { beat, k: 0, behind(), over() }
 *   hold     no clock of its own: every frame is asked for with frame(dt)
 *   keep     stays at the quality it was asked for, however slow that is
 *   still    the picture after everything has settled, for tools/stills.mjs
 *   clean    without the grain of the paper, which costs a film a lot, for tools/loops.mjs
 * and, for the sound, the ride writes back `speed`, `rain` and `now` (the beat on
 * screen).
 */
export async function startRide(canvas, state, tierName, { onFail, onShop } = {}) {
  const tier = { ...TIERS[tierName] };
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !tier.print, powerPreference: "high-performance", preserveDrawingBuffer: Boolean(state.hold) });
  renderer.shadowMap.enabled = tier.shadow > 0;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.info.autoReset = false;

  await Promise.all([
    document.fonts.load('800 40px "Anek"'), document.fonts.load('600 40px "Anek"'),
    document.fonts.load('800 40px "Anek Kannada"', "ಅ"), document.fonts.load('600 40px "Anek Kannada"', "ಅ"),
  ]).catch(() => {});

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog("#fff", 50, 300);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.3, 1000);
  const mats = Object.assign(materials(), { fine: tier.fine, film: tier.film });
  const dome = sky();
  const hemi = new THREE.HemisphereLight("#fff", "#444", 1);
  const sun = new THREE.DirectionalLight("#fff", 2);
  if (tier.shadow) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(tier.shadow, tier.shadow);
    Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 220 });
    sun.shadow.bias = -0.0012;
    sun.shadow.normalBias = 0.06;
  }
  scene.add(dome, hemi, sun, sun.target);

  const land = buildLand(mats);
  await idle();
  const bus = makeBus(mats), riders = hire();
  const rain = makeRain(tier.rain);
  const cast = new Cast(mats, tier.shadow > 0);
  scene.add(land, bus.group, rain.mesh, cast.group);
  const world = {}, sets = [];
  for (const [name, make] of Object.entries({ laneScene, villageScene, schoolScene, ghatScene, highway, campus, street, stall, plant, hoarding, cinema, morning })) {
    await idle();
    if (state.dead) return null;
    const s = (world[name] = make(mats));
    s.people = hire();
    sets.push(s);
    scene.add(s.group);
  }
  const shops = world.street, last = world.morning, { view } = world.stall;

  const veil = new Veil(renderer);
  veil.warm();

  let print = tier.print ? new Print(renderer, tier.samples) : null;
  let w = 1, h = 1, dpr = 1;
  const resize = () => {
    w = canvas.clientWidth || innerWidth;
    h = canvas.clientHeight || innerHeight;
    dpr = Math.min(state.dpr || devicePixelRatio || 1, tier.dpr);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    print?.size(renderer.domElement.width, renderer.domElement.height, dpr);
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  const shot = newShot();
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  const onMove = (e) => {
    // a finger scrolls
    if (e.pointerType === "touch") return;
    mouse.x = (e.clientX / innerWidth) * 2 - 1;
    mouse.y = (e.clientY / innerHeight) * 2 - 1;
  };
  addEventListener("pointermove", onMove, { passive: true });

  // Tapping a signboard opens that shop
  const ray = new THREE.Raycaster(), pt = new THREE.Vector2();
  const pick = (x, y) => {
    if (Math.abs(beat - STOP.work) > 0.6) return null;
    pt.set((x / w) * 2 - 1, -(y / h) * 2 + 1);
    ray.setFromCamera(pt, camera);
    return ray.intersectObjects(shops.boards)[0]?.object.userData.shop || null;
  };
  let hover = null;

  let beat = state.beat, t = 0, raf = 0, prev = 0, count = 0, filming = false, along = 0, speeding = 0;
  const right = new THREE.Vector3(), dir = new THREE.Vector3(), aboard = new THREE.Vector3(), people = [], quad = [];

  /** Puts a camera where the shot wants it, with a little life from the pointer. */
  function pose(cam, tall) {
    cam.position.copy(shot.cam);
    dir.copy(shot.look).sub(shot.cam);
    right.set(-dir.z, 0, dir.x).normalize();
    const play = mix(Math.min(1.1, dir.length() * 0.035), 0.4, shot.own);
    cam.position.addScaledVector(right, mouse.sx * play);
    cam.position.y += -mouse.sy * play * 0.45 + (state.still ? 0 : Math.sin(t * 0.6) * 0.05);
    cam.lookAt(shot.look);
    return tall ? shot.fov * (shot.inside ? 1.1 : state.reel ? 1.14 : 1.32) : shot.fov;
  }
  /**
   * Points the camera, and makes room for the words: the picture moves aside on wide screens, and up on phones.
   * At the start it is the other way round. There the back of the bus has to be where the words are, to the pixel.
   */
  function frameUp(tall, lean) {
    let fov = pose(camera, tall), x = tall ? 0 : -w * shot.side * 0.2 * lean, y = tall ? h * 0.235 * lean : 0;
    // the reel's words are small and low on the left: Home has room for them as it is
    if (state.reel) { x = tall || beat < STOP.phones ? 0 : -w * Math.max(0, shot.side) * 0.16; y = 0; }
    if (shot.own) {
      const { m, x: middle, y: ground } = state.back || BACK.fit(w, h);
      fov = mix(fov, THREE.MathUtils.radToDeg(2 * Math.atan(h / 2 / m / BACK.near)), shot.own);
      x = mix(x, w / 2 - middle, shot.own);
      y = mix(y, h / 2 - ground + (BACK.eye - BACK.lift) * m, shot.own);
    }
    camera.fov = fov;
    camera.setViewOffset(w, h, x, y, w, h);
    camera.updateProjectionMatrix();
    return fov;
  }
  /** Where on the screen the page has to write, so that it is on the back of the bus. */
  function stick() {
    if (!state.glue) return;
    if (beat >= STOP.home) { state.glue(null); return; }
    const { w: wide, top, foot } = BACK.words;
    let front = true;
    [[top, -1], [top, 1], [foot, 1], [foot, -1]].forEach(([up, side], i) => {
      dir.set(BACK.x, up, (side * wide) / 2);
      bus.group.localToWorld(dir);
      front &&= right.copy(dir).applyMatrix4(camera.matrixWorldInverse).z < -camera.near;
      dir.project(camera);
      quad[i] = [((dir.x + 1) / 2) * w, ((1 - dir.y) / 2) * h];
    });
    dir.set(BACK.x, (top + foot) / 2, 0);
    const far = bus.group.localToWorld(dir).distanceTo(camera.position), facing = bus.group.worldToLocal(dir.copy(camera.position)).x < BACK.x - 0.15;
    state.glue(front && facing ? quad : null, 1 - smooth(mood.near, mood.far, far));
  }
  /** The sky and the rain go wherever the camera is; the sun lights what it looks at. */
  function surround(cam, focus) {
    dome.position.copy(cam.position);
    rain.mesh.position.set(cam.position.x, cam.position.y - 6, cam.position.z);
    sun.target.position.copy(focus);
    sun.position.copy(focus).addScaledVector(mood.dir, 110);
  }

  /** Films the world with another camera, for a screen that is in it. */
  function relay(target, cam) {
    const rains = rain.mesh.visible;
    rain.mesh.visible = false;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(target);
    renderer.render(scene, cam);
    renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = true;
    rain.mesh.visible = rains;
  }

  function frame(dt) {
    t += dt;
    count++;
    renderer.info.reset();
    const { pass } = state;
    if (pass) {
      const before = pass.k;
      pass.k = Math.min(2, before + dt / 0.62);
      // the picture is covered: everything behind it moves to the other stop
      if (before < 1 && pass.k >= 1) { pass.k = 1; pass.behind?.(); beat = state.beat = state.want = pass.beat; }
      if (pass.k === 2) { state.pass = null; pass.over?.(); }
    }
    const target = pass && pass.k < 1 ? beat : state.beat;
    beat = state.snap ? target : beat + (target - beat) * (1 - Math.exp(-dt * 5.5));
    if (Math.abs(target - beat) < 0.0004) beat = target;
    state.horn = Math.max(0, (state.horn || 0) - dt * 0.7);
    const aspect = w / h, tall = aspect < 1;
    // from shop to shop the bus pulls away softly and brakes softly
    const at = clamp(state.shop || 0, 0, shops.boards.length - 1);
    if (state.snap || Math.abs(beat - STOP.work) > 1) { along = at; speeding = 0; }
    else { speeding += (clamp(at - along, -2, 2) * 4.8 - speeding * 4.4) * dt; along += speeding * dt; }
    shotAt(beat, shot, tall, { shop: state.shop === undefined ? null : along, far: Boolean(state.reel) });
    setMood(shot.a, shot.b, shot.t, shot.thick);

    U.uTime.value = t;
    U.uNight.value = mood.night;
    U.uMist.value = mood.rain * 0.75;
    U.uMistColor.value.copy(mood.low);
    scene.fog.color.copy(mood.fog);
    scene.fog.near = mood.near;
    scene.fog.far = mood.far;
    hemi.color.copy(mood.amb); hemi.groundColor.copy(mood.gnd); hemi.intensity = mood.ambI;
    sun.color.copy(mood.sun); sun.intensity = mood.sunI;

    const run = shot.run * PACE, speed = bus.update(shot.s, state.still ? 0 : t, dt, run, shot.aside);
    state.speed = speed;
    state.rain = mood.rain;
    state.now = beat;
    const env = { t, dt, b: beat, still: state.still, reel: Boolean(state.reel), horn: state.horn, signed: state.signed, fix: state.fix, cue: state.cue, run, shot, tall, eye: shot.cam, bus: aboard.copy(bus.group.position) };
    aboard.y += 2;
    people.length = 0;
    // close to one thing, the rest of the world can rest
    const alone = sets.find((s) => s.alone?.(beat));
    land.visible = shot.s < GHAT && !alone;
    for (const s of sets) {
      const here = alone ? s === alone : shot.s > s.from && shot.s < s.to && !(beat > s.until);
      if (s.group.visible && !here) s.leave?.();
      s.group.visible = here;
      if (!here) continue;
      s.update(env);
      people.push(...s.people);
    }
    if (!shot.inside) people.push(...riders);
    bus.group.visible = !shot.inside;
    const behind = beat < STOP.home;
    bus.rear.update({ t, dt, run, horn: state.horn, give: shot.aside, seen: behind, words: !behind || !state.glue });
    bus.rider.shown = beat > STOP.film + 0.4;
    if (state.company !== last.shown) {
      last.shown = state.company;
      last.setName(state.company || "");
      bus.setBoard(state.company || me.city, state.company ? "" : me.cityLocal);
    }

    mouse.sx += (mouse.x - mouse.sx) * 0.05;
    mouse.sy += (mouse.y - mouse.sy) * 0.05;
    const lean = state.lean ?? 1;
    const fov = frameUp(tall, lean);
    camera.updateMatrixWorld();
    bus.group.updateMatrixWorld();
    stick();
    cast.update(people, env, camera, fov, aspect);

    dome.material.uniforms.uDir.value.copy(shot.a === "dawn" && shot.b === "dawn" ? SUNRISE : shot.a === "dusk" || shot.b === "dusk" ? SUNSET : NOON);
    dome.material.uniforms.uDisc.value = mood.disc;
    dome.material.uniforms.uSun.value = mood.sun;
    dome.material.uniforms.uThick.value = mood.thick;
    rain.set(mood.rain);

    dir.copy(shot.look).sub(shot.cam);
    const focus = shot.inside || !land.visible ? shot.look : dir.multiplyScalar(0.72).add(shot.cam).setY(shot.look.y * 0.3);
    surround(camera, focus);
    if (sun.castShadow && sun.shadow.camera.top !== shot.span) {
      Object.assign(sun.shadow.camera, { left: -shot.span, right: shot.span, top: shot.span, bottom: -shot.span });
      sun.shadow.camera.updateProjectionMatrix();
    }

    // the phone in the stall sees its own room, and who is in it
    const films = view.on && world.stall.group.visible;
    if (films && (!filming || count % (tier.lcd + 1) === 0 || dt === 0)) {
      const rest = scene.children.filter((o) => o.visible && !o.isLight && o !== world.stall.group && o !== cast.group);
      for (const o of rest) o.visible = false;
      relay(view.target, view.lens);
      for (const o of rest) o.visible = true;
    }
    filming = films;

    if (print) {
      // at the repair table the world behind it goes soft
      print.u.uSoft.value = 0.42 * (1 - smooth(0.2, 0.5, Math.abs(beat - STOP.phones)));
      print.u.uGrain.value = state.clean ? 0 : 0.032;
      print.u.uFocus.value = 2.3;
      print.render(scene, camera);
    } else {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    }
    if (state.pass) veil.draw("lorry", state.pass.k, aspect);
    else if (shot.veil) veil.draw(shot.veil, shot.wipe, aspect);
  }

  // If the ride stays slow, spend less: first fewer pixels, then no shadows, then no ink. Where that doesn't help, it ends, and films of the stops take over
  const fewer = (k) => { tier.dpr = Math.max(0.6, dpr * k); resize(); };
  const cheaper = [
    () => fewer(0.8), () => fewer(0.8),
    () => { sun.castShadow = false; },
    () => { print?.dispose(); print = null; fewer(1); },
    () => fewer(0.75),
  ];
  if (!tier.shadow) cheaper.splice(2, 2);
  let time = 0, frames = 0, late = 0, jerky = 0;
  const watch = (dt) => {
    if (state.reel || state.keep) return;
    time += dt;
    // whatever has just changed gets a moment to settle
    if (time < 0.5) return;
    frames++;
    // 30 frames a second is fine: that is all a phone gives when it saves battery
    if (dt > 0.037) late++;
    if (time < 1.8 || (frames < 12 && time < 3.5)) return;
    const slow = late > frames * 0.6, mean = (time - 0.5) / frames;
    time = frames = late = 0;
    if (slow && cheaper.length) {
      for (const step of cheaper.splice(0, mean > 0.15 ? 9 : mean > 0.08 ? 2 : 1)) step();
      return;
    }
    // jerky twice in a row, or hopeless
    jerky = slow && mean > 0.055 ? jerky + (mean > 0.15 ? 2 : 1) : 0;
    if (jerky > 1) { stop(); onFail?.(); }
  };

  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const dt = clamp((now - prev) / 1000, 0, 0.05), real = (now - prev) / 1000;
    prev = now;
    if (document.hidden) return;
    frame(dt);
    watch(Math.min(real, 0.5));
  };
  const onVisible = () => { prev = performance.now(); };
  document.addEventListener("visibilitychange", onVisible);
  const lost = (e) => { e.preventDefault(); stop(); onFail?.(); };
  canvas.addEventListener("webglcontextlost", lost);

  function stop() {
    cancelAnimationFrame(raf);
    removeEventListener("pointermove", onMove);
    document.removeEventListener("visibilitychange", onVisible);
    canvas.removeEventListener("webglcontextlost", lost);
    ro.disconnect();
    print?.dispose();
    veil.dispose();
    cast.dispose();
    scene.traverse((o) => { o.geometry?.dispose?.(); });
    renderer.dispose();
  }

  // Draw every stop once so that no shader has to be built mid-ride
  const real = beat;
  for (const b of state.hold ? [] : ROUTE.keys()) {
    state.beat = b; state.snap = true;
    frame(0);
    await idle();
    if (state.dead) { stop(); return null; }
  }
  /** Starts the clock at the beat the page is at. */
  function start() {
    t = 0; state.snap = true;
    frame(0);
    state.snap = false;
  }
  state.beat = state.want ?? real;
  start();
  if (!state.hold) { prev = performance.now(); raf = requestAnimationFrame(loop); }

  return {
    start, stop, frame,
    hover(x, y) {
      const p = pick(x, y);
      if (p !== hover) { hover = p; document.documentElement.classList.toggle("over-shop", Boolean(p)); }
    },
    tap(x, y) { const p = pick(x, y); if (p) onShop?.(p); },
    /** What the last frame cost, shadows included. */
    info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles }),
  };
}
