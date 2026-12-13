// Synthesized sound effects with WebAudio — no audio files, no network.
// Every effect is a short oscillator/envelope phrase; the game stays silent
// until the player first interacts (browser autoplay policy).
let ctx = null;
let muted = false;

function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  const ac = audioCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, vol, when = 0, lowpass = 1200) {
  const ac = audioCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + when;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.12); },
  move() { tone(420, 0.09, 'sine', 0.14, 0, 560); },
  hit() { noise(0.12, 0.25, 0, 900); tone(140, 0.14, 'square', 0.16, 0, 70); },
  crit() { noise(0.16, 0.3, 0, 1400); tone(220, 0.2, 'sawtooth', 0.18, 0, 60); tone(880, 0.12, 'triangle', 0.12, 0.05); },
  miss() { tone(300, 0.16, 'sine', 0.12, 0, 170); },
  heal() { tone(523, 0.14, 'sine', 0.14); tone(659, 0.14, 'sine', 0.14, 0.09); tone(784, 0.2, 'sine', 0.14, 0.18); },
  fire() { noise(0.3, 0.22, 0, 2200); tone(180, 0.3, 'sawtooth', 0.1, 0, 60); },
  die() { tone(320, 0.35, 'triangle', 0.16, 0, 60); },
  turn() { tone(392, 0.1, 'triangle', 0.12); tone(523, 0.14, 'triangle', 0.12, 0.08); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.14, i * 0.11)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.28, 'triangle', 0.13, i * 0.14)); },
  denied() { tone(180, 0.12, 'square', 0.1); },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }
