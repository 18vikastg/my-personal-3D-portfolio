import { STOP } from "./route";

/** Every sound is made in the browser: rain, an engine that follows the bus, the phone, and a horn. */
let ctx, master, rainGain, hissGain, engineGain, osc, osc2, filter, before = null;

function setup() {
  if (ctx) return;
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const noise = new AudioBufferSourceNode(ctx, { buffer: buf, loop: true });
  const hp = new BiquadFilterNode(ctx, { type: "highpass", frequency: 900 });
  const lp = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 5200 });
  rainGain = new GainNode(ctx, { gain: 0 });
  noise.connect(hp).connect(lp).connect(rainGain).connect(master);
  // the hiss of a phone without network
  const thin = new BiquadFilterNode(ctx, { type: "bandpass", frequency: 3400, Q: 1.4 });
  hissGain = new GainNode(ctx, { gain: 0 });
  noise.connect(thin).connect(hissGain).connect(master);
  noise.start();
  engineGain = new GainNode(ctx, { gain: 0 });
  filter = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 180 });
  osc = new OscillatorNode(ctx, { type: "sawtooth", frequency: 42 });
  osc2 = new OscillatorNode(ctx, { type: "square", frequency: 21 });
  osc.connect(filter); osc2.connect(filter);
  filter.connect(engineGain).connect(master);
  osc.start(); osc2.start();
}

export function soundOn(on) {
  setup();
  ctx.resume();
  master.gain.setTargetAtTime(on ? 0.6 : 0, ctx.currentTime, 0.2);
  before = null;
}

/** Follows the ride. Called many times a second while the sound is on. */
export function soundFrame({ speed = 0, rain = 0, now = 0, lost = 0, fix, signed, horns = 0 }) {
  const v = Math.min(1, Math.abs(speed) / 22), t = ctx.currentTime;
  const indoors = now > STOP.films + 0.6 && now < STOP.film + 0.44;
  rainGain.gain.setTargetAtTime(rain * 0.13, t, 0.3);
  hissGain.gain.setTargetAtTime(lost * 0.1, t, 0.05);
  engineGain.gain.setTargetAtTime(indoors ? 0 : 0.05 + v * 0.13, t, 0.25);
  osc.frequency.setTargetAtTime(40 + v * 46, t, 0.2);
  osc2.frequency.setTargetAtTime(20 + v * 23, t, 0.2);
  filter.frequency.setTargetAtTime(150 + v * 260, t, 0.2);

  const after = { found: lost < 0.5, step: fix?.step || 0, signed: Boolean(signed), horns };
  if (before) {
    if (after.found && !before.found) play(SIGNAL);
    if (after.step === 1 && before.step === 0) play(OPEN);
    if (after.step === 2 && before.step === 1) play(CLOSE);
    if (after.signed && !before.signed) play(STAMP);
    if (after.horns > before.horns) horn();
  }
  before = after;
}

// Small sounds for small moments. Each note: pitch at the start, pitch at the end, when, how long, how loud.
const SIGNAL = [[988, 988, 0, 0.07, 0.12], [1319, 1319, 0.09, 0.16, 0.12]];
const OPEN = [[1900, 240, 0, 0.03, 0.16], [900, 160, 0.14, 0.05, 0.14]];
// the battery clicks in, and the phone wakes up when its screen does
const CLOSE = [[900, 160, 0.4, 0.05, 0.14], [2100, 300, 0.7, 0.03, 0.18], [523, 523, 1.5, 0.1, 0.1], [659, 659, 1.61, 0.1, 0.1], [784, 784, 1.72, 0.1, 0.1], [1047, 1047, 1.83, 0.3, 0.1]];
const STAMP = [[190, 45, 0, 0.16, 0.7], [1500, 200, 0, 0.02, 0.12]];
function play(notes) {
  for (const [from, to, at, len, loud] of notes) {
    const t = ctx.currentTime + 0.02 + at;
    const o = new OscillatorNode(ctx, { type: from < 400 ? "sine" : "square" });
    const g = new GainNode(ctx, { gain: 0 });
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(loud, t + 0.004);
    g.gain.setValueAtTime(loud, t + len * 0.6);
    g.gain.linearRampToValueAtTime(0, t + len);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + len + 0.02);
  }
}

/** The musical horn long-distance buses love. */
export function horn() {
  setup();
  ctx.resume();
  const t0 = ctx.currentTime + 0.02;
  [[392, 0, 0.16], [523, 0.18, 0.16], [659, 0.36, 0.16], [523, 0.54, 0.42]].forEach(([f, at, len]) => {
    const g = new GainNode(ctx, { gain: 0 });
    const bp = new BiquadFilterNode(ctx, { type: "bandpass", frequency: 1300, Q: 0.6 });
    for (const m of [1, 1.26]) {
      const o = new OscillatorNode(ctx, { type: "sawtooth", frequency: f * m });
      o.connect(bp); o.start(t0 + at); o.stop(t0 + at + len + 0.05);
    }
    bp.connect(g).connect(ctx.destination);
    g.gain.setValueAtTime(0, t0 + at);
    g.gain.linearRampToValueAtTime(0.16, t0 + at + 0.02);
    g.gain.setValueAtTime(0.16, t0 + at + len - 0.03);
    g.gain.linearRampToValueAtTime(0, t0 + at + len);
  });
}
