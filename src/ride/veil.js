import * as THREE from "three";
import { U, mood } from "./look";

/**
 * What hides a change of place: it covers the picture (k from 0 to 1), the place
 * changes behind it, and it uncovers the picture again (k from 1 to 2).
 *   mist   a bank of cloud rolls across the road
 *   lorry  a painted lorry drives past, right in front of the lens
 *   burn   the film in the projector goes red and burns through
 */
const KIND = { mist: 0, lorry: 1, burn: 2 };

export class Veil {
  constructor(renderer) {
    this.r = renderer;
    this.u = {
      uKind: { value: 0 }, uK: { value: 0 }, uAspect: { value: 1 }, uTime: U.uTime, uC: { value: mood.low }, uInk: { value: mood.ink },
      tL: { value: null }, uFit: { value: 1 },
    };
    this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const tri = new THREE.BufferGeometry();
    tri.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.quad = new THREE.Mesh(tri, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthTest: false, depthWrite: false,
      vertexShader: `varying vec2 v; void main(){ v = position.xy*.5; gl_Position = vec4(position.xy,0.,1.); }`,
      fragmentShader: `
        uniform int uKind; uniform float uK, uAspect, uTime, uFit; uniform vec3 uC, uInk; uniform sampler2D tL; varying vec2 v;
        float h(vec2 p){ return fract(sin(dot(p, vec2(41.3,289.1)))*4758.5453); }
        float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        // the round edge of a cloud cut out of paper
        float puff(float y, float s){ return .15*sqrt(abs(sin(y*4.2+s))) + .07*sqrt(abs(sin(y*9.7+s*2.3))); }
        void main(){
          vec2 p = vec2(v.x*uAspect, v.y);
          float side = uAspect*.5;
          if (uKind == 0) {
            vec4 o = vec4(0.);
            vec3 white = mix(uC, vec3(1.), .55);
            for (int j = 0; j < 4; j++) {
              float s = float(j), y = p.y + s*.37 + uTime*.02;
              float lead = mix(-side - .3, side + .95, min(uK, 1.)) - s*.16 + puff(y, s*1.7);
              float tail = mix(-side - .95, side + .3, max(uK - 1., 0.)) + s*.16 - puff(y + 3., s*2.9);
              float d = min(lead - p.x, p.x - tail);
              if (d < 0.) continue;
              vec3 c = mix(mix(uC, uInk, .30 - s*.09), white, s/3.);
              c = mix(uInk, c, smoothstep(.0, .006, d));
              if (j == 3) c = mix(c, mix(uC, white, .4), smoothstep(.5,.53, n(vec2(p.x*2.2 - uK*3., p.y*5.)))*.55);
              o = vec4(c, 1.);
            }
            gl_FragColor = o;
            #include <colorspace_fragment>
          } else if (uKind == 1) {
            float len = uFit*2., way = .625*len + side;
            vec2 q = vec2(.375 + (p.x - (uK - 1.)*way)/len, .53 + p.y/uFit + sin(uTime*31.)*.002);
            if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) discard;
            vec4 a = vec4(0.);
            for (int i = 0; i < 4; i++) a += texture2D(tL, q + vec2(float(i)*.0022, 0.))*.25;
            gl_FragColor = a;
            #include <colorspace_fragment>
          } else {
            vec3 red = vec3(.45,.006,.01);
            if (uK < 1.) gl_FragColor = vec4(red, smoothstep(.1, .95, uK));
            else {
              float d = n(p*3.2)*.55 + n(p*8.)*.3 + n(p*19.)*.15 + length(p - vec2(.05,.03))*.42;
              float e = d - (uK - 1.)*1.75 + .28;
              vec3 c = mix(vec3(1.,.86,.45), vec3(1.,.28,.02), smoothstep(.0,.06,e));
              c = mix(c, red, smoothstep(.05,.17,e));
              gl_FragColor = vec4(c, smoothstep(-.012,.0,e));
            }
            #include <colorspace_fragment>
          }
        }`,
    }));
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }
  draw(kind, k, aspect) {
    if (k <= 0 || k >= 2) return;
    if (kind === "lorry" && !this.u.tL.value) this.u.tL.value = lorrySide();
    this.u.uKind.value = KIND[kind];
    this.u.uK.value = k;
    this.u.uAspect.value = aspect;
    this.u.uFit.value = Math.max(1.3, aspect * 0.86);
    this.r.setRenderTarget(null);
    this.r.autoClear = false;
    this.r.render(this.scene, this.cam);
    this.r.autoClear = true;
  }
  /** Paints the lorry ahead of time, so that the first one is not late. */
  warm() { this.u.tL.value ||= lorrySide(); this.r.initTexture(this.u.tL.value); }
  dispose() { this.u.tL.value?.dispose(); this.quad.geometry.dispose(); this.quad.material.dispose(); }
}

/** The side of an Indian goods lorry, painted the way their owners have them painted. */
function lorrySide() {
  const c = document.createElement("canvas"), w = (c.width = 1536), h = (c.height = 768), x = c.getContext("2d");
  const rect = (color, a, b, cw, ch, r = 0) => { x.fillStyle = color; x.beginPath(); x.roundRect(a, b, cw, ch, r); x.fill(); };
  const flower = (cx, cy, r, petal, heart) => {
    x.fillStyle = petal;
    for (let i = 0; i < 8; i++) { x.save(); x.translate(cx, cy); x.rotate((i * Math.PI) / 4); x.beginPath(); x.ellipse(0, -r * 0.62, r * 0.27, r * 0.45, 0, 0, 7); x.fill(); x.restore(); }
    x.fillStyle = heart; x.beginPath(); x.arc(cx, cy, r * 0.28, 0, 7); x.fill();
  };
  // chassis and wheels
  rect("#241a1f", 30, 640, 1440, 50);
  for (const cx of [190, 330, 1330]) {
    x.fillStyle = "#17120f"; x.beginPath(); x.arc(cx, 690, 74, 0, 7); x.fill();
    x.fillStyle = "#c9402f"; x.beginPath(); x.arc(cx, 690, 36, 0, 7); x.fill();
    x.fillStyle = "#ffc51c"; x.beginPath(); x.arc(cx, 690, 14, 0, 7); x.fill();
  }
  // the load bed: five panels between painted posts
  rect("#12202b", 26, 20, 1100, 632, 6);
  const P = [[40, 196, "#1f7a86"], [244, 196, "#c9402f"], [448, 256, "#ffc51c"], [712, 196, "#c9402f"], [916, 196, "#1f7a86"]];
  P.forEach(([px, pw, color], i) => {
    rect(color, px, 92, pw, 470);
    x.strokeStyle = i === 2 ? "#a3231c" : "#ffd45c"; x.lineWidth = 7; x.strokeRect(px + 14, 106, pw - 28, 442);
    if (i === 2) return;
    flower(px + pw / 2, 327, 74, i % 2 ? "#ffd45c" : "#ff7fa8", i % 2 ? "#1f7a86" : "#ffd45c");
    for (const y of [176, 478]) flower(px + pw / 2, y, 30, "#fff3d6", "#c9402f");
    x.fillStyle = "#3f9a4c";
    for (const s of [-1, 1]) for (const y of [236, 418]) { x.beginPath(); x.ellipse(px + pw / 2 + s * 40, y, 24, 9, s * (y < 300 ? 0.8 : -0.8), 0, 7); x.fill(); }
  });
  x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#a3231c";
  x.fontStretch = "expanded";
  for (const [word, y, size] of [["HORN", 196, 74], ["OK", 322, 118], ["PLEASE", 446, 62]]) { x.font = `800 ${size}px "Anek", sans-serif`; x.fillText(word, 576, y, 214); }
  // the boards above and below, with a row of diamonds
  for (const [y, bh] of [[28, 56], [572, 68]]) {
    rect("#e8731f", 40, y, 1072, bh);
    for (let i = 0; i < 24; i++) { const cx = 62 + i * 44.6, cy = y + bh / 2, r = bh * 0.32; x.fillStyle = i % 2 ? "#ffd45c" : "#12202b"; x.beginPath(); x.moveTo(cx - r, cy); x.lineTo(cx, cy - r); x.lineTo(cx + r, cy); x.lineTo(cx, cy + r); x.fill(); }
  }
  // the cabin
  rect("#e8731f", 1140, 70, 330, 582, [40, 70, 20, 10]); rect("#ffc51c", 1140, 44, 316, 62, 24);
  rect("#cfe9e4", 1196, 150, 150, 176, 14); rect("#2b5560", 1206, 160, 130, 156, 10); rect("#cfe9e4", 1366, 156, 90, 176, 14); rect("#2b5560", 1376, 166, 74, 156, 10);
  x.strokeStyle = "#a3231c"; x.lineWidth = 8; x.strokeRect(1176, 132, 190, 440); flower(1270, 452, 58, "#fff3d6", "#c9402f");
  rect("#fff0a8", 1436, 520, 34, 62, 10); rect("#241a1f", 1128, 580, 350, 24);
  // a little road dust, and shade along the bottom
  const g = x.createLinearGradient(0, 300, 0, h); g.addColorStop(0, "rgba(30,14,24,0)"); g.addColorStop(1, "rgba(30,14,24,.5)");
  x.globalCompositeOperation = "source-atop"; x.fillStyle = g; x.fillRect(0, 0, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4;
  return t;
}
