import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import sheet from "../../screens.json";

const W = 7.7, H = (W * 9) / 16, UP = 6.85, EDGE = 0.22;

/**
 * The big screens above the shops, with the real projects running on them. All
 * the films are on one sheet, made by `npm run screens`: every screen shows its
 * own part of it, so the seven together are one film and one thing to draw.
 */
export function screens(mats) {
  const parts = [];
  const blank = new THREE.DataTexture(new Uint8Array([14, 12, 20, 255]), 1, 1);
  blank.needsUpdate = true;
  const mat = mats.screen(blank);
  const show = (tex) => { mat.map = tex; };

  let asked = false, film = null, next = null, playing = false, last;
  return {
    /** Puts up the screen for a shop, and says which part of the wall it needs. Shops without a film keep their windows. */
    hang(b, id, x, d) {
      const i = sheet.ids.indexOf(id);
      if (i < 0) return null;
      const g = new THREE.PlaneGeometry(W, H), uv = g.attributes.uv, col = i % sheet.cols, row = Math.floor(i / sheet.cols);
      // a hair inside its part, or its neighbour shines through at the edge
      for (let k = 0; k < uv.count; k++) uv.setXY(k, (col + 0.004 + uv.getX(k) * 0.992) / sheet.cols, 1 - (row + 0.996 - uv.getY(k) * 0.992) / sheet.rows);
      b.roadside(x, d).pitch(0, UP, 0, 0.05);
      b.box("#17131c", W + EDGE * 2, H + EDGE * 2, 0.4, 0, UP - EDGE, 0.24, { jitter: 0 });
      for (const s of [-1, 1]) b.box("#2c2433", 0.22, H + 1.1, 0.22, s * W * 0.31, UP - 0.75, 0.08);
      parts.push(g.translate(0, UP + H / 2, 0.46).applyMatrix4(b.stack[b.stack.length - 1]));
      b.end().end();
      return [W / 2 + EDGE, UP - EDGE, UP + H + EDGE];
    },
    build() {
      const g = new THREE.Group();
      if (parts.length) g.add(new THREE.Mesh(mergeGeometries(parts), mat));
      return g;
    },
    /** `near`: time to get the picture. `on`: time to play. `cue`: when it changes, from the start. */
    update(dt, near, on, cue) {
      if (!dt || !parts.length) return;
      if (cue !== last) { last = cue; if (film) film.currentTime = 0; }
      if (near && !asked) {
        asked = true;
        new THREE.TextureLoader().load("/film/street.webp", (tex) => { if (!mat.map.isVideoTexture) show(tex); });
      }
      // the picture stays until there is something on the film
      if (next && (next.version || !film.requestVideoFrameCallback)) { show(next); next = null; }
      if (!mats.film || on === playing) return;
      playing = on;
      if (!film) {
        film = Object.assign(document.createElement("video"), { src: innerWidth * Math.min(devicePixelRatio, 1.5) > 1100 ? "/film/street.mp4" : "/film/street-small.mp4", muted: true, loop: true, playsInline: true });
        film.addEventListener("playing", () => { next = new THREE.VideoTexture(film); }, { once: true });
      }
      if (on) film.play().catch(() => {}); else film.pause();
    },
    /** Nobody is here any more. */
    stop() { if (playing) { playing = false; film.pause(); } },
  };
}
