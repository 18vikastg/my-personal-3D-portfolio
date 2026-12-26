/** Every sound is made in the browser: rain, an engine that follows the bus, and a horn. */
let ctx, master, rainGain, engineGain, osc, osc2, filter;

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
}

export function soundFrame({ speed = 0, rain = 0, now = 0 }) {
  if (!ctx || master.gain.value < 0.001) return;
  const v = Math.min(1, Math.abs(speed) / 22), t = ctx.currentTime;
  const indoors = now > 10.6 && now < 11.5;
  rainGain.gain.setTargetAtTime(rain * 0.13, t, 0.3);
  engineGain.gain.setTargetAtTime(indoors ? 0 : 0.05 + v * 0.13, t, 0.25);
  osc.frequency.setTargetAtTime(40 + v * 46, t, 0.2);
  osc2.frequency.setTargetAtTime(20 + v * 23, t, 0.2);
  filter.frequency.setTargetAtTime(150 + v * 260, t, 0.2);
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
