// tween.js — tiny easing engine every other fx file rides on. Cards slide,
// flip, and snap with the same clock, so motion feels like one hand.

const active = new Set();
let rafId = null;

export const EASINGS = {
  linear: (t) => t,
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outBack: (t) => {
    const c = 1.70158;
    return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
  },
  outBounceSoft: (t) => {
    if (t < 0.6) return 1.04 * (t / 0.6);
    return 1.04 - 0.04 * Math.sin(((t - 0.6) / 0.4) * Math.PI);
  },
};

function tick(now) {
  for (const tween of [...active]) {
    const elapsed = now - tween.start;
    const t = Math.min(1, elapsed / tween.duration);
    tween.onUpdate(tween.easing(t), t);
    if (t >= 1) {
      active.delete(tween);
      if (tween.onDone) tween.onDone();
    }
  }
  rafId = active.size ? requestAnimationFrame(tick) : null;
}

export function tween({ duration = 320, easing = 'outCubic', delay = 0, onUpdate, onDone }) {
  const start = performance.now() + delay;
  const entry = { duration, easing: EASINGS[easing] || EASINGS.outCubic, start, onUpdate, onDone };
  const begin = () => {
    active.add(entry);
    if (!rafId) rafId = requestAnimationFrame(tick);
  };
  if (delay > 0) setTimeout(begin, delay);
  else begin();
  return {
    cancel() { active.delete(entry); },
  };
}

export function tweenValue(from, to, options, apply) {
  return tween({
    ...options,
    onUpdate: (eased) => apply(from + (to - from) * eased),
  });
}

export function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function countUp(element, from, to, duration = 520) {
  if (!element) return;
  tweenValue(from, to, { duration, easing: 'outCubic' }, (value) => {
    element.textContent = String(Math.round(value));
  });
}
