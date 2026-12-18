// audio.js — stitched sound, all synthesized: a soft cloth thump when a card
// lands, a needle tick for selection, a gamelan-ish pluck for combos, and a
// small victory figure. No audio files, no network.

let context = null;
let muted = false;

function ensureContext() {
  if (context) return context;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  context = new AudioCtor();
  return context;
}

export function setMuted(value) {
  muted = Boolean(value);
  return muted;
}

export function isMuted() {
  return muted;
}

function tone({ freq = 440, type = 'sine', duration = 0.16, gain = 0.12, when = 0, slideTo = null }) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume();
  const start = ctx.currentTime + when;
  const oscillator = ctx.createOscillator();
  const amp = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(freq, start);
  if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(amp).connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.03);
}

function noiseBurst({ duration = 0.09, gain = 0.06, when = 0, lowpass = 900 }) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume();
  const start = ctx.currentTime + when;
  const buffer = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * duration)), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  source.connect(filter).connect(amp).connect(ctx.destination);
  source.start(start);
}

export const sounds = {
  select() { tone({ freq: 880, type: 'triangle', duration: 0.07, gain: 0.05 }); },
  deal() { noiseBurst({ duration: 0.07, gain: 0.045, lowpass: 1600 }); },
  place() {
    noiseBurst({ duration: 0.1, gain: 0.09, lowpass: 700 });
    tone({ freq: 196, type: 'sine', duration: 0.16, gain: 0.1, slideTo: 147 });
  },
  rivalPlace() {
    noiseBurst({ duration: 0.1, gain: 0.07, lowpass: 560 });
    tone({ freq: 165, type: 'sine', duration: 0.18, gain: 0.09, slideTo: 123 });
  },
  counter() {
    tone({ freq: 659, type: 'triangle', duration: 0.14, gain: 0.09 });
    tone({ freq: 988, type: 'triangle', duration: 0.18, gain: 0.08, when: 0.07 });
  },
  combo() {
    // A small pelog-flavoured pluck figure.
    [523, 587, 784, 880].forEach((freq, i) => {
      tone({ freq, type: 'triangle', duration: 0.34, gain: 0.1, when: i * 0.09 });
      tone({ freq: freq * 2, type: 'sine', duration: 0.2, gain: 0.03, when: i * 0.09 });
    });
  },
  blocked() {
    tone({ freq: 392, type: 'square', duration: 0.1, gain: 0.035 });
    tone({ freq: 330, type: 'square', duration: 0.14, gain: 0.035, when: 0.09 });
  },
  denied() { tone({ freq: 220, type: 'sawtooth', duration: 0.13, gain: 0.04, slideTo: 185 }); },
  draft() {
    [440, 554, 659].forEach((freq, i) => tone({ freq, type: 'sine', duration: 0.3, gain: 0.08, when: i * 0.1 }));
  },
  win() {
    [523, 659, 784, 1047, 1319].forEach((freq, i) => {
      tone({ freq, type: 'triangle', duration: 0.5, gain: 0.11, when: i * 0.13 });
    });
    noiseBurst({ duration: 0.4, gain: 0.03, lowpass: 3200, when: 0.2 });
  },
  lose() {
    [392, 349, 311, 262].forEach((freq, i) => {
      tone({ freq, type: 'sine', duration: 0.42, gain: 0.09, when: i * 0.16 });
    });
  },
};
