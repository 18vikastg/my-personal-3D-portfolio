import * as THREE from "three";
import { clamp, mix } from "./kit";

/**
 * The colour script. One entry per time of day; the ride blends between them.
 * top / mid / low are the sky, sun and shade light the world, fog is the far haze.
 */
const L = {
  monsoon: { top: "#6fa49b", mid: "#b9d3bd", low: "#e6ecca", fog: "#b7d1bb", near: 45, far: 270, sun: "#fff3cf", sunI: 2.1, amb: "#c6e3da", gnd: "#4b6b4b", ambI: 1.7, dir: [-0.45, 0.8, 0.55], rain: 1, night: 0, ink: "#0d3a35", disc: 0 },
  clearing: { top: "#4f9fa3", mid: "#f3dc92", low: "#ffd25e", fog: "#e9d596", near: 60, far: 330, sun: "#ffe6a6", sunI: 2.9, amb: "#cfe6d2", gnd: "#7a6a3c", ambI: 1.35, dir: [-0.6, 0.65, 0.6], rain: 0.12, night: 0, ink: "#173f37", disc: 0 },
  noon: { top: "#1f8fb0", mid: "#ffd05a", low: "#ffb02e", fog: "#fbc35a", near: 80, far: 420, sun: "#fff0c0", sunI: 3.1, amb: "#ffe2a8", gnd: "#a3662f", ambI: 1.25, dir: [-0.5, 0.75, 0.55], rain: 0, night: 0, ink: "#4a1f14", disc: 0.6 },
  morning: { top: "#4fa9c4", mid: "#c6e6de", low: "#fff0c2", fog: "#d5e6d0", near: 60, far: 330, sun: "#ffe9b0", sunI: 2.6, amb: "#cfe2ee", gnd: "#8c7a62", ambI: 1.5, dir: [-0.42, 0.3, 0.86], rain: 0, night: 0, ink: "#1d3a44", disc: 0 },
  day: { top: "#2590bd", mid: "#93d6dc", low: "#ffe6a8", fog: "#cfe3cc", near: 70, far: 360, sun: "#fff4d2", sunI: 2.6, amb: "#d3e6ec", gnd: "#8f7a5c", ambI: 1.5, dir: [-0.12, 0.36, 0.9], rain: 0, night: 0, ink: "#16343f", disc: 0 },
  gold: { top: "#3f7f9e", mid: "#ffc46b", low: "#ff9a4a", fog: "#ffb873", near: 60, far: 320, sun: "#ffd089", sunI: 2.7, amb: "#f0c3a8", gnd: "#8a5644", ambI: 1.45, dir: [0.3, 0.27, 0.9], rain: 0, night: 0.15, ink: "#3a1c22", disc: 0.8 },
  dusk: { top: "#4d3f8f", mid: "#f2688b", low: "#ffb35c", fog: "#ee8a80", near: 60, far: 300, sun: "#ffc27a", sunI: 2.6, amb: "#e9a6c4", gnd: "#5b3350", ambI: 1.5, dir: [-0.75, 0.42, 0.6], rain: 0, night: 0.35, ink: "#34153f", disc: 0.8 },
  blue: { top: "#0b1e4b", mid: "#1f4f93", low: "#64a5c4", fog: "#2b5b93", near: 50, far: 260, sun: "#a9cbff", sunI: 0.9, amb: "#6c97da", gnd: "#1c2a50", ambI: 1.35, dir: [0.4, 0.8, 0.5], rain: 0, night: 0.9, ink: "#050d28", disc: 0 },
  night: { top: "#0b0a22", mid: "#2a1a4a", low: "#7a2c55", fog: "#2b1a45", near: 45, far: 240, sun: "#b7a5ff", sunI: 0.75, amb: "#6b5aa8", gnd: "#2a1530", ambI: 1.15, dir: [0.3, 0.8, 0.6], rain: 0, night: 1, ink: "#08051a", disc: 0 },
  hall: { top: "#050103", mid: "#12030a", low: "#200509", fog: "#0c0205", near: 20, far: 130, sun: "#ff4a3c", sunI: 0.35, amb: "#7a1c22", gnd: "#1a0306", ambI: 0.7, dir: [0, 0.5, -0.9], rain: 0, night: 1, ink: "#050002", disc: 0 },
  dawn: { top: "#3b86a8", mid: "#ffc7a0", low: "#fff0b8", fog: "#ffd3a6", near: 60, far: 400, sun: "#ffdf9e", sunI: 2.7, amb: "#cfd8ee", gnd: "#7d6a62", ambI: 1.5, dir: [0.75, 0.42, 0.35], rain: 0, night: 0.05, ink: "#2b2140", disc: 1 },
};
const COLORS = ["top", "mid", "low", "fog", "sun", "amb", "gnd", "ink"];
const NUMS = ["near", "far", "sunI", "ambI", "rain", "night", "disc"];
for (const k of Object.keys(L)) {
  for (const c of COLORS) L[k][c] = new THREE.Color(L[k][c]);
  L[k].dir = new THREE.Vector3(...L[k].dir).normalize();
}

export const mood = { dir: new THREE.Vector3() };
for (const c of COLORS) mood[c] = new THREE.Color();
for (const n of NUMS) mood[n] = 0;

export function setMood(a, b, t) {
  const A = L[a], B = L[b];
  for (const c of COLORS) mood[c].copy(A[c]).lerp(B[c], t);
  for (const n of NUMS) mood[n] = mix(A[n], B[n], t);
  mood.dir.copy(A.dir).lerp(B.dir, t).normalize();
}

/* The phone's screen: its size in dots, and four greens from ink to backlight */
export const LCD = { cols: 96, rows: 54 };
export const GREENS = { uTone0: { value: new THREE.Color("#17261a") }, uTone1: { value: new THREE.Color("#47662b") }, uTone2: { value: new THREE.Color("#8fb03a") }, uTone3: { value: new THREE.Color("#cbe66a") } };
export const TONES = `
  uniform vec3 uTone0, uTone1, uTone2, uTone3;
  float bayer(vec2 c){
    vec2 p = mod(c, 4.), q = mod(p, 2.), r = floor(p / 2.);
    float a = q.x * 2. + q.y * 3. - q.x * q.y * 4., b = r.x * 2. + r.y * 3. - r.x * r.y * 4.;
    return (a * 4. + b + .5) / 16.;
  }
  // How bright a colour looks on the phone. Red counts against it, so the bus is the darkest thing there.
  float luma(vec3 c){ vec3 s = pow(clamp(c, 0., 1.), vec3(.4545)); return clamp((dot(s, vec3(-.14,.95,.19)) - .05) * 1.27, 0., 1.); }
  // Dots only where two tones meet, so big shapes stay flat
  float step4(float l, float b){ return clamp(floor(l * 3. + .5 + (b - .5) * .62) / 3., 0., 1.); }
  vec3 greens(float t){ return t < .17 ? uTone0 : t < .5 ? uTone1 : t < .84 ? uTone2 : uTone3; }
`;

/* Shared shader values */
export const U = {
  uTime: { value: 0 },
  uNight: { value: 0 },
  uMist: { value: 0 },
  uMistColor: { value: new THREE.Color() },
};

/** Lit world paint: flat faces, haze that pools in low ground, and wind for leaves. */
export function materials() {
  const patch = (m, { wind = false, crop = false, glow = false, bright = 0, lamp = 0, screen = false } = {}) => {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uTime;\nvarying float vWy;")
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          ${wind ? `
          #ifdef USE_INSTANCING
            vec3 iw = instanceMatrix[3].xyz;
            float sway = max(position.y - 1.0, 0.0);
            float w = sin(uTime * 1.3 + iw.x * 0.21 + iw.z * 0.17) * 0.6 + sin(uTime * 2.9 + iw.x) * 0.25;
            transformed.x += w * sway * sway * 0.006;
            transformed.z += w * sway * 0.02;
          #endif` : ""}
          ${crop ? `
          // gusts that travel across the paddy
          #ifdef USE_INSTANCING
            vec3 cw = (instanceMatrix * vec4(position, 1.0)).xyz;
            float gust = sin(uTime * 1.7 - cw.x * 0.16 + cw.z * 0.22) + 0.5 * sin(uTime * 2.6 - cw.x * 0.31);
            transformed.x += gust * position.y * 0.22;
          #endif` : ""}`
        )
        .replace(
          "#include <fog_vertex>",
          `#include <fog_vertex>
          vec4 wp4 = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            wp4 = instanceMatrix * wp4;
          #endif
          vWy = (modelMatrix * wp4).y;`
        );
      // a film and the picture before it look the same to the shader, so nothing is built when one takes over from the other
      if (screen) s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", "diffuseColor.rgb = pow(texture2D(map, vMapUv).rgb, vec3(2.2)) * mix(0.8, 1.05, uNight);");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform float uNight; uniform float uMist; uniform vec3 uMistColor; varying float vWy;")
        .replace("#include <opaque_fragment>", glow ? "outgoingLight *= mix(0.55, 2.1, uNight);\n#include <opaque_fragment>" : bright || lamp ? `outgoingLight += diffuseColor.rgb * (${lamp.toFixed(2)} + uNight * ${bright.toFixed(2)});\n#include <opaque_fragment>` : "#include <opaque_fragment>")
        .replace(
          "#include <fog_fragment>",
          `float pool = uMist * smoothstep(9.0, -4.0, vWy) * smoothstep(20.0, 95.0, vFogDepth);
           gl_FragColor.rgb = mix(gl_FragColor.rgb, uMistColor, pool * 0.9);
           #include <fog_fragment>`
        );
    };
    m.customProgramCacheKey = () => `ride-${wind}-${crop}-${glow}-${bright}-${lamp}-${screen}-${m.type}`;
    return m;
  };
  const lit = patch(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  const leaf = patch(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }), { wind: true });
  const crop = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { crop: true });
  // lit from inside: the plant's hall and the picture house
  const hall = patch(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), { bright: 0.62 });
  const facade = patch(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), { bright: 0.3 });
  // a room with its lights on, day and night, and the boards on its walls
  const lights = { lamp: 0.42, bright: 0.12 };
  const room = patch(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), lights);
  const board = (tex) => patch(new THREE.MeshLambertMaterial({ map: tex }), lights);
  const glow = patch(new THREE.MeshBasicMaterial({ vertexColors: true }), { glow: true });
  const signMat = (tex, night = false) => patch(new (night ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial)({ map: tex, transparent: false }), {});
  const screen = (tex) => patch(new THREE.MeshBasicMaterial({ map: tex }), { screen: true });
  return { lit, leaf, crop, hall, facade, room, board, glow, signMat, screen, patch };
}

/** The sky: three poster colours, a low sun and drifting cloud bands. */
export function sky() {
  const uniforms = {
    uTop: { value: mood.top }, uMid: { value: mood.mid }, uLow: { value: mood.low },
    uDir: { value: new THREE.Vector3() }, uDisc: { value: 0 }, uSun: { value: mood.sun }, uTime: U.uTime, uNight: U.uNight,
  };
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(900, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms,
      vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `
        uniform vec3 uTop, uMid, uLow, uDir, uSun; uniform float uDisc, uTime, uNight; varying vec3 vD;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
        float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        void main(){
          vec3 d = normalize(vD);
          float y = d.y;
          vec3 c = mix(uLow, uMid, smoothstep(-0.02, 0.16, y));
          c = mix(c, uTop, smoothstep(0.12, 0.62, y));
          float a = atan(d.z, d.x);
          float cl = n(vec2(a*5. + uTime*.012, y*26.)) * .65 + n(vec2(a*13. - uTime*.01, y*60.)) * .35;
          float band = smoothstep(.52,.6,cl) * smoothstep(.02,.1,y) * (1.-smoothstep(.2,.5,y));
          c = mix(c, mix(uLow, vec3(1.), .25*(1.-uNight)), band * mix(.5,.18,uNight));
          float s = dot(d, normalize(uDir));
          c = mix(c, uSun, smoothstep(.9965,.9972,s) * uDisc);
          c += uSun * pow(max(s,0.), 18.) * .22 * uDisc;
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }`,
    })
  );
  m.frustumCulled = false;
  m.renderOrder = -10;
  return m;
}

/**
 * The print: draws the finished frame like a screen-printed poster, with an ink
 * line where depth jumps, halftone dots in the shadows and paper grain.
 */
export class Print {
  constructor(renderer, samples) {
    this.r = renderer;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples });
    this.rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.u = {
      tC: { value: this.rt.texture }, tD: { value: this.rt.depthTexture }, uPx: { value: new THREE.Vector2() },
      uInk: { value: mood.ink }, uNear: { value: 0.3 }, uFar: { value: 1000 },
      uScale: { value: 1 }, uTime: U.uTime, uSoft: { value: 0 }, uFocus: { value: 6 }, uGrain: { value: 0.032 },
    };
    this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const tri = new THREE.BufferGeometry();
    tri.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const quad = new THREE.Mesh(
      tri,
      new THREE.ShaderMaterial({
        uniforms: this.u, depthTest: false, depthWrite: false,
        vertexShader: `varying vec2 vUv; void main(){ vUv = position.xy*.5+.5; gl_Position = vec4(position.xy,0.,1.); }`,
        fragmentShader: `
          uniform sampler2D tC, tD; uniform vec2 uPx; uniform vec3 uInk; uniform float uNear, uFar, uScale, uTime, uSoft, uFocus, uGrain; varying vec2 vUv;
          float z(vec2 o){ float d = texture2D(tD, vUv + o*uPx).x; return uNear*uFar/(uFar - d*(uFar-uNear)); }
          float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
          vec3 srgb(vec3 c){ return mix(c*12.92, 1.055*pow(max(c,vec3(0.)), vec3(1./2.4))-.055, step(.0031308,c)); }
          void main(){
            vec3 c = clamp(texture2D(tC, vUv).rgb, 0., 1.);
            float w = 1.1*uScale;
            float c0 = z(vec2(0.));
            // soft background behind something held close to the eye
            float blur = uSoft * smoothstep(uFocus*1.4, uFocus*4., c0);
            if (blur > .01) {
              vec3 sum = c; float n = 1., turn = h(gl_FragCoord.xy)*6.28;
              for (int i = 1; i < 23; i++) {
                float a = float(i)*2.39996 + turn*.12, rad = sqrt(float(i)/22.) * 13. * uScale * blur;
                vec2 o = vec2(cos(a), sin(a))*rad;
                float k = smoothstep(uFocus*1.4, uFocus*2.2, z(o));
                vec3 q = clamp(texture2D(tC, vUv + o*uPx).rgb, 0., 1.);
                k *= 1. + 2.*smoothstep(.55, 1., max(q.r, q.g));
                sum += q*k; n += k;
              }
              c = sum/n;
            }
            float l = z(vec2(-w,0.)), r = z(vec2(w,0.)), u = z(vec2(0.,w)), d = z(vec2(0.,-w));
            float lap = abs(l + r - 2.*c0) + abs(u + d - 2.*c0);
            float edge = smoothstep(.02, .06, lap / c0) * (1. - smoothstep(50., 130., c0)) * (1. - min(1., blur*1.6));
            c = mix(c, uInk, edge * .62);
            vec3 s = srgb(c);
            float lum = dot(s, vec3(.3,.59,.11));
            vec2 q = mat2(.7071,.7071,-.7071,.7071) * gl_FragCoord.xy / (3.4*uScale);
            float dotp = length(fract(q)-.5);
            float shade = smoothstep(.46,.08,lum);
            s = mix(s, s*.8, smoothstep(.06,-.06, dotp - shade*.42) * .5 * (1.-smoothstep(150.,300.,c0)));
            s += (h(floor(gl_FragCoord.xy/uScale)) - .5) * uGrain;
            vec2 v = vUv - .5; s *= 1. - dot(v,v)*.22;
            gl_FragColor = vec4(s, 1.);
          }`,
      })
    );
    quad.frustumCulled = false;
    this.scene.add(quad);
  }
  size(w, h, dpr) {
    this.rt.setSize(w, h);
    this.u.uPx.value.set(1 / w, 1 / h);
    this.u.uScale.value = clamp(dpr, 1, 2);
  }
  render(scene, camera) {
    this.u.uNear.value = camera.near;
    this.u.uFar.value = camera.far;
    this.r.setRenderTarget(this.rt);
    this.r.render(scene, camera);
    this.r.setRenderTarget(null);
    this.r.render(this.scene, this.cam);
  }
  dispose() {
    this.rt.dispose();
  }
}

/**
 * The village as a phone would show it: drawn very small, then blown up as dots.
 * tone 0 is the four greens, 1 is a few flat colours, 2 is everything.
 */
export class Dots {
  constructor(renderer) {
    this.r = renderer;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
    this.u = { tC: { value: this.rt.texture }, uCells: { value: new THREE.Vector2() }, uTone: { value: 0 }, uGrid: { value: 1 }, ...GREENS };
    this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const tri = new THREE.BufferGeometry();
    tri.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const quad = new THREE.Mesh(tri, new THREE.ShaderMaterial({
      uniforms: this.u, depthTest: false, depthWrite: false,
      vertexShader: `varying vec2 v; void main(){ v = position.xy*.5+.5; gl_Position = vec4(position.xy,0.,1.); }`,
      fragmentShader: `
        uniform sampler2D tC; uniform vec2 uCells; uniform float uTone, uGrid; varying vec2 v;
        ${TONES}
        vec3 srgb(vec3 c){ return mix(c*12.92, 1.055*pow(max(c,vec3(0.)), vec3(1./2.4))-.055, step(.0031308,c)); }
        void main(){
          vec2 cell = floor(v*uCells), f = fract(v*uCells);
          vec3 c = texture2D(tC, (cell+.5)/uCells).rgb;
          float b = bayer(cell);
          vec3 g = srgb(greens(step4(luma(c), b)));
          vec3 s = srgb(clamp(c, 0., 1.));
          float n = mix(5., 12., clamp(uTone - 1., 0., 1.));
          vec3 few = clamp(floor((s*1.1-.05)*n + .5 + (b-.5)*.7)/n, 0., 1.);
          vec3 o = mix(g, few, clamp(uTone, 0., 1.));
          float gap = smoothstep(0., .14, f.x) * smoothstep(0., .14, f.y);
          o *= 1. - .16 * (1.-gap) * uGrid;
          vec2 q = v - .5; o *= 1. - dot(q,q)*.22;
          gl_FragColor = vec4(o, 1.);
        }`,
    }));
    quad.frustumCulled = false;
    this.scene.add(quad);
  }
  /** Draws the scene `rows` dots high into the small picture. */
  shoot(scene, camera, rows, aspect) {
    const cols = Math.max(8, Math.round(rows * aspect));
    if (this.rt.width !== cols || this.rt.height !== rows) this.rt.setSize(cols, rows);
    this.u.uCells.value.set(cols, rows);
    this.r.setRenderTarget(this.rt);
    this.r.render(scene, camera);
    this.r.setRenderTarget(null);
  }
  show(tone, grid) {
    this.u.uTone.value = tone;
    this.u.uGrid.value = grid;
    this.r.setRenderTarget(null);
    this.r.render(this.scene, this.cam);
  }
  dispose() { this.rt.dispose(); }
}
