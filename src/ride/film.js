import { VideoTexture } from "three";

/**
 * A film on a screen somewhere in the world. It has no sound, starts again at
 * its end, and is only fetched when somebody is on the way to it.
 */
export class Film {
  constructor(src) {
    // whoever is saving data gets the world, which is lighter than pictures of it, but no films in it
    this.src = navigator.connection?.saveData ? "" : src;
    this.video = this.tex = null;
    this.playing = false;
  }
  /** Its picture, as soon as there is something on it. */
  get picture() {
    return this.tex && (this.tex.version || !this.video.requestVideoFrameCallback) ? this.tex : null;
  }
  /** `near`: time to get it. `on`: time to play. It goes on where it stopped, unless it starts `over`. */
  run(near, on, over = false) {
    if (!this.src || !(near || on || this.video)) return;
    if (!this.video) {
      const video = (this.video = Object.assign(document.createElement("video"), { src: this.src, muted: true, loop: true, playsInline: true, preload: "auto" }));
      video.addEventListener("playing", () => { this.tex = new VideoTexture(video); }, { once: true });
    }
    if (on === this.playing) return;
    this.playing = on;
    if (on && over) this.rewind();
    if (on) this.video.play().catch(() => {}); else this.video.pause();
  }
  rewind() { if (this.video) this.video.currentTime = 0; }
  /** Nobody is here any more. */
  stop() { if (this.playing) this.run(true, false); }
}
