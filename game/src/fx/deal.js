// deal.js — the dealt hand. Cards fly from the deck pile to the hand fan one
// by one with a stagger and a slight arc, so a new cloth feels dealt, not
// teleported. Rival cards deal face-down to their row the same way.

import { tween } from './tween.js';

export function dealHand(cardElements, fromRect, options = {}) {
  const stagger = options.stagger ?? 90;
  const duration = options.duration ?? 460;
  cardElements.forEach((element, i) => {
    if (!element) return;
    const rect = element.getBoundingClientRect();
    const dx = fromRect ? fromRect.left + fromRect.width / 2 - (rect.left + rect.width / 2) : 0;
    const dy = fromRect ? fromRect.top + fromRect.height / 2 - (rect.top + rect.height / 2) : -160;
    element.style.willChange = 'transform, opacity';
    tween({
      duration,
      delay: i * stagger,
      easing: 'outCubic',
      onUpdate(eased) {
        const arc = Math.sin(eased * Math.PI) * -26;
        const rotate = (1 - eased) * (i % 2 ? 14 : -14);
        element.style.transform = `translate(${dx * (1 - eased)}px, ${dy * (1 - eased) + arc}px) rotate(${rotate}deg) scale(${0.72 + 0.28 * eased})`;
        element.style.opacity = String(Math.min(1, eased * 2.2));
      },
      onDone() {
        element.style.transform = '';
        element.style.opacity = '';
        element.style.willChange = '';
      },
    });
  });
}

export function dealToCloth(element, fromRect) {
  if (!element || !fromRect) return Promise.resolve();
  const rect = element.getBoundingClientRect();
  const dx = fromRect.left - rect.left;
  const dy = fromRect.top - rect.top;
  return new Promise((resolve) => {
    tween({
      duration: 380,
      easing: 'inOutCubic',
      onUpdate(eased) {
        element.style.transform = `translate(${dx * (1 - eased)}px, ${dy * (1 - eased)}px) scale(${1.06 - 0.06 * eased})`;
        element.style.zIndex = '30';
      },
      onDone() {
        element.style.transform = '';
        element.style.zIndex = '';
        resolve();
      },
    });
  });
}
