// snap.js — the stitch landing. A placed card snaps into its cell with a
// squash, a ring pulse in its motif colour, and floating score text, so
// every placement lands with weight and the points are never ambiguous.

import { tween } from './tween.js';

export function snapInto(element, colour) {
  if (!element) return;
  element.classList.add('just-placed');
  tween({
    duration: 340,
    easing: 'outBack',
    onUpdate(eased) {
      const scale = 1.22 - 0.22 * eased;
      element.style.transform = `scale(${scale})`;
    },
    onDone() {
      element.style.transform = '';
      setTimeout(() => element.classList.remove('just-placed'), 650);
    },
  });
  ringPulse(element, colour);
}

export function ringPulse(element, colour) {
  const ring = document.createElement('div');
  ring.className = 'snap-ring';
  ring.style.borderColor = colour || '#f3d27a';
  element.appendChild(ring);
  tween({
    duration: 560,
    easing: 'outCubic',
    onUpdate(eased) {
      ring.style.transform = `scale(${0.86 + eased * 0.34})`;
      ring.style.opacity = String(0.95 * (1 - eased));
    },
    onDone() { ring.remove(); },
  });
}

export function floatScore(anchor, text, colour) {
  if (!anchor) return;
  const floater = document.createElement('div');
  floater.className = 'float-score';
  floater.textContent = text;
  floater.style.color = colour || '#ffe9a8';
  anchor.appendChild(floater);
  tween({
    duration: 1150,
    easing: 'outCubic',
    onUpdate(eased) {
      floater.style.transform = `translate(-50%, ${-8 - eased * 52}px) scale(${1 + Math.sin(eased * Math.PI) * 0.12})`;
      floater.style.opacity = String(eased < 0.72 ? 1 : 1 - (eased - 0.72) / 0.28);
    },
    onDone() { floater.remove(); },
  });
}

export function shake(element, strength = 5) {
  if (!element) return;
  tween({
    duration: 300,
    easing: 'linear',
    onUpdate(eased) {
      const decay = 1 - eased;
      const x = Math.sin(eased * Math.PI * 6) * strength * decay;
      element.style.transform = `translateX(${x}px)`;
    },
    onDone() { element.style.transform = ''; },
  });
}

export function comboFlash(cells, colour) {
  cells.forEach((element, i) => {
    if (!element) return;
    setTimeout(() => {
      element.classList.add('combo-lit');
      if (colour) element.style.setProperty('--combo-colour', colour);
      ringPulse(element, colour);
      setTimeout(() => element.classList.remove('combo-lit'), 1500);
    }, i * 110);
  });
}
