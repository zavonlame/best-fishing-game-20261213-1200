// Synthesized harbour sounds: no audio files, everything is WebAudio.
// The context is created on the first user gesture, as browsers require.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (muted) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, { type = "sine", gain = 0.12, slideTo = null, delay = 0 } = {}) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, { gain = 0.1, from = 1200, to = 300, delay = 0 } = {}) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(60, to), t0 + dur);
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  cast()    { noise(0.45, { gain: 0.07, from: 2400, to: 500 }); },
  splash()  { noise(0.3, { gain: 0.14, from: 900, to: 240 }); tone(320, 0.18, { slideTo: 140, gain: 0.05 }); },
  plip()    { tone(720, 0.09, { slideTo: 380, gain: 0.06 }); },
  bite()    { tone(980, 0.1, { type: "triangle", gain: 0.14 }); tone(1318, 0.14, { type: "triangle", gain: 0.14, delay: 0.09 }); },
  hook()    { noise(0.2, { gain: 0.16, from: 1600, to: 400 }); tone(520, 0.16, { slideTo: 880, gain: 0.1 }); },
  reelTick(){ tone(1500, 0.03, { type: "square", gain: 0.018 }); },
  creak()   { tone(180, 0.22, { type: "sawtooth", slideTo: 120, gain: 0.035 }); },
  snap()    { noise(0.12, { gain: 0.2, from: 3200, to: 900 }); tone(1400, 0.2, { slideTo: 300, gain: 0.08 }); },
  caught(legend) {
    const notes = legend ? [523, 659, 784, 1046, 1318] : [523, 659, 784];
    notes.forEach((n, i) => tone(n, 0.24, { type: "triangle", gain: 0.13, delay: i * 0.11 }));
    noise(0.35, { gain: 0.08, from: 700, to: 200, delay: 0.05 });
  },
  coin()    { tone(1568, 0.09, { type: "square", gain: 0.05 }); tone(2093, 0.16, { type: "square", gain: 0.05, delay: 0.07 }); },
  buy()     { tone(880, 0.12, { type: "triangle", gain: 0.12 }); tone(1174, 0.2, { type: "triangle", gain: 0.12, delay: 0.09 }); },
  denied()  { tone(220, 0.16, { type: "square", gain: 0.06 }); },
  bell()    { tone(659, 0.9, { gain: 0.1 }); tone(988, 0.7, { gain: 0.045 }); },
  gull()    { tone(1150, 0.28, { slideTo: 820, gain: 0.035 }); tone(1080, 0.22, { slideTo: 760, gain: 0.028, delay: 0.32 }); },
};
