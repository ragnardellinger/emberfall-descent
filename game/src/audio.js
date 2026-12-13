// audio.js — tiny WebAudio synth for sound effects. No audio files: every
// sound is a few oscillators / filtered noise bursts shaped by envelopes.

let ctx = null;
let enabled = true;

export function soundOn() { return enabled; }
export function toggleSound() { enabled = !enabled; return enabled; }

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
  const a = ac(); if (!a) return;
  const t0 = a.currentTime + delay;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(a.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, vol = 0.14, freq = 900, delay = 0) {
  const a = ac(); if (!a) return;
  const t0 = a.currentTime + delay;
  const len = Math.max(1, Math.floor(a.sampleRate * dur));
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(); src.buffer = buf;
  const filter = a.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const gain = a.createGain(); gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(a.destination);
  src.start(t0);
}

const SOUNDS = {
  click: () => tone(660, 0.06, 'triangle', 0.08),
  draw: () => noise(0.12, 0.05, 2400),
  play: () => { noise(0.16, 0.1, 1400); tone(320, 0.14, 'triangle', 0.08, 520); },
  hit: () => { noise(0.14, 0.18, 500); tone(140, 0.16, 'square', 0.1, 60); },
  bigHit: () => { noise(0.3, 0.24, 320); tone(90, 0.34, 'square', 0.16, 38); },
  block: () => { tone(520, 0.12, 'triangle', 0.12, 380); tone(1040, 0.08, 'sine', 0.06); },
  hurt: () => tone(220, 0.2, 'sawtooth', 0.12, 110),
  burn: () => noise(0.35, 0.12, 700),
  venom: () => tone(480, 0.25, 'sine', 0.1, 240),
  coin: () => { tone(1180, 0.09, 'square', 0.06); tone(1560, 0.14, 'square', 0.06, null, 0.07); },
  heal: () => { tone(520, 0.2, 'sine', 0.1); tone(780, 0.26, 'sine', 0.1, null, 0.1); },
  power: () => { tone(392, 0.18, 'triangle', 0.12); tone(587, 0.22, 'triangle', 0.12, null, 0.09); tone(784, 0.3, 'triangle', 0.12, null, 0.18); },
  death: () => tone(300, 0.5, 'sawtooth', 0.12, 40),
  victory: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.13, null, i * 0.13)),
  defeat: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.12, null, i * 0.17)),
  turn: () => tone(440, 0.1, 'triangle', 0.09, 560),
};

export function sfx(name) {
  if (!enabled) return;
  try { (SOUNDS[name] || SOUNDS.click)(); } catch { /* audio is decoration */ }
}
