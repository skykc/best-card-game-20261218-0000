// screens.js — title, draft, cloth-end breakdown, campaign win/lose, and the
// combo codex. Every screen keeps the scale footer promise in view: 48 kartu,
// 4 motif, 12 combo, 3 rival, 5 kain, draft antar ronde.

import { MOTIFS, MOTIF_ORDER, wheelSentence } from '../rules/motifs.js';
import { COMBOS } from '../rules/combos.js';
import { RIVALS, CLOTHS, scaleFooter } from '../rules/campaign.js';
import { cardFaceHTML, motifGlyph } from './card-view.js';
import { clothScoreBreakdown } from '../rules/engine.js';

const overlay = () => document.getElementById('overlay');

export function hideOverlay() {
  overlay().hidden = true;
  overlay().innerHTML = '';
}

function show(html) {
  const el = overlay();
  el.innerHTML = html;
  el.hidden = false;
  return el;
}

const SHOWCASE = [
  { uid: 'show-1', motif: 'parang', tier: 'pusaka', tierName: 'Pusaka', name: 'Parang Agung', value: 10, cost: 2, gift: 'Slash +2' },
  { uid: 'show-2', motif: 'kawung', tier: 'sulam', tierName: 'Sulam', name: 'Kawung Ratu', value: 7, cost: 1, gift: '' },
  { uid: 'show-3', motif: 'truntum', tier: 'pusaka', tierName: 'Pusaka', name: 'Truntum Agung', value: 9, cost: 2, gift: '+1 benang' },
  { uid: 'show-4', motif: 'mega', tier: 'sulam', tierName: 'Sulam', name: 'Mega Mendung', value: 8, cost: 1, gift: '' },
];

export function showTitle(onStart) {
  const el = show(`
    <div class="overlay-card">
      <div class="game-title">MEGA MENDUNG</div>
      <div class="game-subtitle">duel sulam batik — a stitching card duel on one shared cloth</div>
      <div class="title-motifs">
        ${SHOWCASE.map((card) => `<div class="title-motif-card">${cardFaceHTML(card, { glyphSize: 80 })}</div>`).join('')}
      </div>
      <p class="game-tagline">Each turn you stitch <b>one motif card</b> onto the shared <b>3×3 cloth</b> —
        finish your own named combo, or block the pattern your rival has already telegraphed.
        One card cannot do both. That is the whole game, and it bites every turn.</p>
      <div class="title-rules">
        <div class="title-rule"><h3>🌀 Counter wheel</h3>${wheelSentence()}.
          Counter a neighbour <b>+2</b>, be countered <b>−1</b>, harmony <b>+1</b>.</div>
        <div class="title-rule"><h3>🧵 Benang (thread)</h3>Strong Sulam &amp; Pusaka cards eat thread.
          The <b>12 named combos</b> stitch it back — run dry and only free Dasar cards remain.</div>
        <div class="title-rule"><h3>⚠ Read the rival</h3>3 rival weavers telegraph their next stitch.
          Block it, counter it, or outscore it. Hint + undo always at hand.</div>
      </div>
      <button class="big-button" id="btn-start" type="button">▶ Mulai — stitch cloth 1 of 5</button>
      <button class="big-button secondary" id="btn-title-codex" type="button">📖 12 combos</button>
      <div class="overlay-scale">${scaleFooter()}</div>
    </div>`);
  el.querySelector('#btn-start').addEventListener('click', onStart);
  el.querySelector('#btn-title-codex').addEventListener('click', () => showCodex(() => showTitle(onStart)));
}

export function showCodex(onClose) {
  const el = show(`
    <div class="overlay-card">
      <div class="game-title" style="font-size:42px">12 COMBO BERNAMA</div>
      <p class="game-tagline">Each named pattern changes what neighbours are worth and returns
        <b>benang</b>. A combo fires once per cloth per weaver — watch the ledger on the right.</p>
      <div class="codex-grid">
        ${COMBOS.map((combo) => `
          <div class="codex-entry" style="--motif:${combo.motif ? MOTIFS[combo.motif].colour : '#8b93b8'}">
            <b>${combo.name}</b> <span class="codex-points">+${combo.points} pts · 🧵+${combo.thread}</span><br>
            ${combo.rule}
          </div>`).join('')}
      </div>
      <p class="game-tagline">${wheelSentence()}.</p>
      <button class="big-button" id="btn-codex-close" type="button">Back to the cloth</button>
      <div class="overlay-scale">${scaleFooter()}</div>
    </div>`);
  el.querySelector('#btn-codex-close').addEventListener('click', onClose);
}

const DRAFT_ICONS = {
  thread: '🧵', combo: '✨', value: '🪡', hint: '👁️', hand: '🃏', card: '👑', shield: '☁️',
};

export function showDraft(state, choices, onPick) {
  const next = CLOTHS[state.clothIndex + 1];
  const el = show(`
    <div class="overlay-card">
      <div class="game-title" style="font-size:44px">DRAFT ANTAR RONDE</div>
      <p class="game-tagline">Cloth ${state.clothIndex + 1} is woven. Choose <b>one gift</b> to carry into
        <b>${next ? next.name : 'the next cloth'}</b>${next ? ` against ${RIVALS.find((r) => r.id === next.rivalId).name}` : ''}.
        Gifts stack for the whole campaign.</p>
      <div class="draft-row">
        ${choices.map((gift, i) => `
          <button class="draft-card" type="button" data-draft="${i}">
            <div class="draft-kind">${gift.kind} gift</div>
            <div class="draft-icon">${DRAFT_ICONS[gift.kind] || '🎁'}</div>
            <div class="draft-name">${gift.name}</div>
            <div class="draft-line">${gift.line}</div>
          </button>`).join('')}
      </div>
      <div class="overlay-scale">Campaign: ${state.clothResults.filter((r) => r === 'won').length} cloths won ·
        total ${state.totalYou} vs ${state.totalRival} · ${scaleFooter()}</div>
    </div>`);
  el.querySelectorAll('[data-draft]').forEach((button) => {
    button.addEventListener('click', () => onPick(choices[Number(button.dataset.draft)]));
  });
}

function breakdownHTML(state) {
  const bd = clothScoreBreakdown(state);
  const yourCombos = bd.yourCombos.length
    ? bd.yourCombos.map((e) => `${e.comboName} +${e.points}`).join(' · ')
    : 'no combo finished';
  const rivalCombos = bd.rivalCombos.length
    ? bd.rivalCombos.map((e) => `${e.comboName} +${e.points}`).join(' · ')
    : 'no combo finished';
  return `
    <div class="breakdown">
      <div class="bd-row"><span class="bd-you">Your combos</span><span>${yourCombos}</span></div>
      <div class="bd-row"><span class="bd-rival">${state.cloth.rival.name}’s combos</span><span>${rivalCombos}</span></div>
      <div class="bd-row"><span>Cells held</span><span>you ${bd.cellsYou} · rival ${bd.cellsRival} of 9</span></div>
      <div class="bd-row"><span>Cloth target</span><span>${bd.target} pts</span></div>
      <div class="bd-row bd-total"><span>Cloth score</span>
        <span><span class="bd-you">YOU ${bd.scoreYou}</span> — <span class="bd-rival">${bd.scoreRival} RIVAL</span></span></div>
      <div class="bd-row"><span>Campaign total</span><span>${state.totalYou} vs ${state.totalRival} ·
        cloths ${state.clothResults.filter((r) => r === 'won').length}W–${state.clothResults.filter((r) => r === 'lost').length}L</span></div>
    </div>`;
}

export function showClothEnd(state, onNext) {
  const cloth = state.cloth;
  const won = cloth.winner === 'you';
  const drawn = cloth.winner === 'draw';
  const el = show(`
    <div class="overlay-card">
      <div class="game-title verdict-title">${won ? '🏆 KAIN MENANG!' : drawn ? 'KAIN SERI' : 'KAIN KALAH'}</div>
      <div class="verdict-sub">${won
        ? `${cloth.rival.name}: “${cloth.rival.beatenLine}”`
        : drawn
          ? 'Thread for thread, stitch for stitch. The cloth belongs to neither of you.'
          : `${cloth.rival.name}: “${cloth.rival.taunt}” — read the telegraph and block the pattern next cloth.`}</div>
      ${breakdownHTML(state)}
      <button class="big-button" id="btn-next-cloth" type="button">${won || drawn ? '🎁 Draft a gift →' : 'Next cloth →'}</button>
      <div class="overlay-scale">${scaleFooter()}</div>
    </div>`);
  el.querySelector('#btn-next-cloth').addEventListener('click', onNext);
}

export function showCampaignEnd(state, onRestart) {
  const champion = state.phase === 'champion';
  const wins = state.clothResults.filter((r) => r === 'won').length;
  const losses = state.clothResults.filter((r) => r === 'lost').length;
  const ledger = state.comboLedger.filter((e) => e.side === 'you');
  const best = ledger.slice().sort((a, b) => b.points - a.points)[0];
  const el = show(`
    <div class="overlay-card">
      <div class="title-motifs" style="margin-bottom:2px">
        ${MOTIF_ORDER.map((id) => `<div>${motifGlyph(id, 58)}</div>`).join('')}
      </div>
      <div class="game-title verdict-title">${champion ? '👑 MASTER PENENUN!' : 'BENANG PUTUS…'}</div>
      <div class="verdict-sub">${champion
        ? `You out-wove Sari, Bimo, and Ratna Agung across ${wins} cloths. The Mega Agung cloth is yours — every cloud in its place.`
        : `The rival weavers take the campaign ${losses} cloths to ${wins}. Their patterns were telegraphed all along — block the cell, counter the motif, stitch again.`}</div>
      ${breakdownHTML(state)}
      <div class="breakdown">
        <div class="bd-row"><span>Combos you finished</span><span>${ledger.length} named patterns</span></div>
        <div class="bd-row"><span>Finest stitch</span><span>${best ? `${best.comboName} +${best.points}` : '—'}</span></div>
        <div class="bd-row"><span>Draft gifts carried</span><span>${state.gifts.map((g) => g.name).join(' · ') || 'none'}</span></div>
      </div>
      <button class="big-button" id="btn-restart" type="button">↻ Weave a new campaign</button>
      <div class="overlay-scale">${scaleFooter()}</div>
    </div>`);
  el.querySelector('#btn-restart').addEventListener('click', onRestart);
}

export function rivalIntroLine(state) {
  const cloth = state.cloth;
  return `${cloth.def.name} — ${cloth.def.place}. ${cloth.rival.name}, ${cloth.rival.title}: “${cloth.rival.taunt}” ${cloth.def.note}`;
}
