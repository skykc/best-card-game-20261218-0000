// flip.js — card flips. The rival's intent card flips face-up when it is
// telegraphed, and a placed rival card flips as it lands on the cloth, so
// the player always sees the moment a hidden card becomes a known threat.

import { tween } from './tween.js';

export function flipIn(element, options = {}) {
  if (!element) return Promise.resolve();
  const duration = options.duration ?? 420;
  element.style.transformStyle = 'preserve-3d';
  element.style.willChange = 'transform';
  return new Promise((resolve) => {
    tween({
      duration,
      easing: 'outCubic',
      onUpdate(eased) {
        const angle = (1 - eased) * 88;
        const lift = Math.sin(eased * Math.PI) * 10;
        element.style.transform = `perspective(700px) rotateY(${angle}deg) translateY(${-lift}px)`;
      },
      onDone() {
        element.style.transform = '';
        element.style.willChange = '';
        resolve();
      },
    });
  });
}

export function flipSwap(element, swapFace, options = {}) {
  if (!element) return Promise.resolve();
  const half = (options.duration ?? 440) / 2;
  element.style.willChange = 'transform';
  return new Promise((resolve) => {
    tween({
      duration: half,
      easing: 'inOutCubic',
      onUpdate(eased) {
        element.style.transform = `perspective(700px) rotateY(${eased * 90}deg)`;
      },
      onDone() {
        swapFace();
        tween({
          duration: half,
          easing: 'outCubic',
          onUpdate(eased) {
            element.style.transform = `perspective(700px) rotateY(${(1 - eased) * 90}deg)`;
          },
          onDone() {
            element.style.transform = '';
            element.style.willChange = '';
            resolve();
          },
        });
      },
    });
  });
}
