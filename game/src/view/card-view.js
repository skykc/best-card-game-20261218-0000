// card-view.js — how a batik card looks. Each motif is a big SVG glyph in
// its own colour and shape (slash / rings / star / cloud), the value and
// thread cost are huge, and the tier band says Dasar, Sulam, or Pusaka, so
// a card reads across the room and at thumbnail size.

import { MOTIFS } from '../rules/motifs.js';

export function motifGlyph(motifId, size = 64) {
  const motif = MOTIFS[motifId];
  const c = motif.colour;
  const deep = motif.deep;
  const glyphs = {
    // Parang: three slashing diagonal blades.
    slash: `
      <g fill="${c}">
        <path d="M14 78 L46 14 L60 14 L28 78 Z"/>
        <path d="M38 78 L70 14 L84 14 L52 78 Z" opacity="0.72"/>
        <path d="M62 78 L94 14 L104 14 L76 78 Z" opacity="0.45"/>
      </g>
      <circle cx="24" cy="24" r="5" fill="${deep}"/>
      <circle cx="88" cy="70" r="5" fill="${deep}"/>`,
    // Kawung: four overlapping circles around a seed.
    rings: `
      <g fill="none" stroke="${c}" stroke-width="9">
        <circle cx="36" cy="34" r="19"/>
        <circle cx="72" cy="34" r="19"/>
        <circle cx="36" cy="66" r="19"/>
        <circle cx="72" cy="66" r="19"/>
      </g>
      <circle cx="54" cy="50" r="9" fill="${deep}"/>`,
    // Truntum: an eight-point guiding star.
    star: `
      <path fill="${c}" d="M54 4 L63 34 L92 18 L72 42 L104 46 L74 56 L94 82 L64 66 L54 96 L44 66 L14 82 L34 56 L4 46 L36 42 L16 18 L45 34 Z"/>
      <circle cx="54" cy="50" r="10" fill="${deep}"/>
      <circle cx="54" cy="50" r="4.5" fill="#fff7dd"/>`,
    // Mega Mendung: three stacked rain-cloud bands.
    cloud: `
      <g fill="${c}">
        <path d="M18 34 a16 13 0 0 1 30-6 a18 14 0 0 1 34 2 a14 11 0 0 1 8 16 L20 46 a12 10 0 0 1-2-12Z"/>
        <path d="M12 60 a15 12 0 0 1 28-5 a17 13 0 0 1 32 2 a13 10 0 0 1 7 14 L14 71 a11 9 0 0 1-2-11Z" opacity="0.72"/>
        <path d="M24 84 a13 10 0 0 1 24-4 a15 11 0 0 1 28 2 a11 9 0 0 1 5 12 L26 94 a9 8 0 0 1-2-10Z" opacity="0.48"/>
      </g>`,
  };
  return `<svg class="motif-glyph" width="${size}" height="${Math.round(size * 0.92)}" viewBox="0 0 108 100" aria-hidden="true">${glyphs[motif.glyph]}</svg>`;
}

export function threadPips(cost) {
  if (cost === 0) return '<span class="cost-free">FREE</span>';
  return `<span class="cost-pips" title="costs ${cost} benang">${'●'.repeat(cost)}<b>${cost}</b></span>`;
}

export function cardFaceHTML(card, options = {}) {
  const motif = MOTIFS[card.motif];
  const unaffordable = options.unaffordable ? ' unaffordable' : '';
  const selected = options.selected ? ' selected' : '';
  const hinted = options.hinted ? ' hinted' : '';
  return `
    <div class="card-face tier-${card.tier}${unaffordable}${selected}${hinted}"
         style="--motif:${motif.colour};--motif-deep:${motif.deep};--motif-pale:${motif.pale}">
      <div class="card-top">
        <span class="card-value">${card.value}</span>
        <span class="card-cost">${threadPips(card.cost)}</span>
      </div>
      <div class="card-art">${motifGlyph(card.motif, options.glyphSize || 62)}</div>
      <div class="card-motif-name">${motif.name.toUpperCase()}</div>
      <div class="card-name">${card.name}</div>
      <div class="card-tier">${card.tierName}${card.gift ? ` · ${card.gift}` : ''}</div>
      ${options.badge ? `<div class="card-badge">${options.badge}</div>` : ''}
    </div>`;
}

export function cardBackHTML(label = 'MEGA MENDUNG') {
  return `
    <div class="card-back">
      <div class="card-back-clouds">${motifGlyph('mega', 62)}</div>
      <div class="card-back-label">${label}</div>
      <div class="card-back-sub">batik duel</div>
    </div>`;
}

export function placedCardHTML(entry, options = {}) {
  const { card, owner } = entry;
  const motif = MOTIFS[card.motif];
  const ownerClass = owner === 'you' ? 'owned-you' : 'owned-rival';
  const last = options.isLast ? ' last-placed' : '';
  const intent = options.isIntent ? ' intent-target' : '';
  return `
    <div class="placed-card ${ownerClass}${last}${intent}"
         style="--motif:${motif.colour};--motif-deep:${motif.deep};--motif-pale:${motif.pale}">
      <div class="placed-top">
        <span class="placed-value">${card.value}</span>
        <span class="placed-owner">${owner === 'you' ? 'YOU' : 'RIVAL'}</span>
      </div>
      <div class="placed-art">${motifGlyph(card.motif, 42)}</div>
      <div class="placed-motif">${motif.name.toUpperCase()}</div>
      <div class="placed-name">${card.name}</div>
    </div>`;
}

export function emptyCellHTML(cell, options = {}) {
  const classes = ['empty-cell'];
  if (options.playable) classes.push('playable');
  if (options.isIntent) classes.push('intent-target');
  if (options.isHint) classes.push('hint-target');
  const preview = options.previewPoints !== undefined && options.previewPoints !== null
    ? `<div class="cell-preview">+${options.previewPoints}${options.previewCombo ? `<span>${options.previewCombo}</span>` : ''}</div>`
    : '';
  const intentMark = options.isIntent
    ? `<div class="intent-mark">⚠ rival plan</div>`
    : '';
  return `<div class="${classes.join(' ')}" data-cell="${cell}">${intentMark}${preview}<div class="cell-stitch">✂</div></div>`;
}

export function wheelHTML(activeMotif = null) {
  const order = ['parang', 'kawung', 'truntum', 'mega'];
  const chips = order.map((id, i) => {
    const motif = MOTIFS[id];
    const active = activeMotif === id ? ' wheel-active' : '';
    return `<div class="wheel-chip${active}" style="--motif:${motif.colour};--motif-pale:${motif.pale}">
      ${motifGlyph(id, 27)}<span>${motif.name}</span></div>
      ${i < order.length ? '<div class="wheel-arrow">›</div>' : ''}`;
  }).join('');
  return `<div class="counter-wheel" title="Counter wheel: each motif beats the next, Mega Mendung beats Parang">
    <div class="wheel-title">COUNTER WHEEL · beats →</div>
    <div class="wheel-row">${chips}<div class="wheel-loop">↩ beats Parang</div></div>
  </div>`;
}
