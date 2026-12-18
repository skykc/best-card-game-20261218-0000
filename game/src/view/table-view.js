// table-view.js — renders the shared cloth, both hands, the rival intent
// panel, and the combo ledger. It reads state and paints; every decision
// (selection, placement, undo) lives in main.js and the rules engine.

import { MOTIFS } from '../rules/motifs.js';
import { COMBOS } from '../rules/combos.js';
import { CLOTHS } from '../rules/campaign.js';
import { cardFaceHTML, placedCardHTML, emptyCellHTML, wheelHTML, motifGlyph } from './card-view.js';
import { scorePlacement, THREAD_MAX } from '../rules/engine.js';

const $ = (id) => document.getElementById(id);

export function renderAll(state, ui) {
  renderHud(state);
  renderRival(state);
  renderBoard(state, ui);
  renderHand(state, ui);
  renderCombos(state);
  renderLog(state);
  renderHint(state, ui);
  renderTurnBanner(state, ui);
}

export function renderHud(state) {
  const cloth = state.cloth;
  $('score-you').textContent = cloth ? cloth.scoreYou : 0;
  $('score-rival').textContent = cloth ? cloth.scoreRival : 0;
  $('rival-score-label').textContent = cloth ? cloth.rival.name.split(' ')[0].toUpperCase() : 'RIVAL';
  $('cloth-name').textContent = cloth
    ? `${cloth.def.name} · target ${cloth.def.target}`
    : 'MEGA MENDUNG campaign';
  const thread = cloth ? cloth.thread : 3;
  $('thread-pips').innerHTML = Array.from({ length: THREAD_MAX }, (_, i) =>
    `<span class="${i < thread ? 'pip-on' : 'pip-off'}">●</span>`).join('');
  $('thread-count').textContent = `${thread}/${THREAD_MAX}`;
  $('deck-count').textContent = cloth ? cloth.deck.length + cloth.yourHand.length + cloth.rivalHand.length : 48;

  $('campaign-strip').innerHTML = CLOTHS.map((def, i) => {
    const result = state.clothResults[i];
    const cls = result === 'won' ? 'won'
      : result === 'lost' ? 'lost'
        : result === 'drawn' ? 'drawn'
          : i === state.clothIndex && state.phase !== 'title' ? 'current' : '';
    const mark = result === 'won' ? '✓' : result === 'lost' ? '✗' : result === 'drawn' ? '=' : `${i + 1}`;
    return `<div class="campaign-dot ${cls}" title="${def.name}">${mark} K${i + 1}</div>`;
  }).join('');

  const giftPanel = $('gift-panel');
  if (state.gifts.length) {
    giftPanel.innerHTML = `<div class="panel-title">DRAFT GIFTS</div>`
      + state.gifts.map((g) => `<span class="gift-chip" title="${g.line}">🎁 ${g.name}</span>`).join('');
  } else {
    giftPanel.innerHTML = `<div class="panel-title">DRAFT GIFTS</div>
      Win a cloth to draft a gift — thread, combo power, an extra card.`;
  }
}

export function renderRival(state) {
  const cloth = state.cloth;
  const head = $('rival-head');
  const hand = $('rival-hand');
  const intentPanel = $('intent-panel');
  if (!cloth) {
    head.innerHTML = '';
    hand.innerHTML = '';
    intentPanel.innerHTML = '';
    return;
  }
  const rival = cloth.rival;
  head.innerHTML = `
    <div class="rival-portrait" style="--motif:${rival.colour};--motif-pale:${MOTIFS[cloth.intent?.motif || 'mega'].pale}">
      ${motifGlyph(rival.glyph, 40)}
    </div>
    <div>
      <div class="rival-name">${rival.name}</div>
      <div class="rival-title">${rival.title} · benang ● ${cloth.rivalThread}</div>
      <div class="rival-habit">${rival.habitLine}</div>
    </div>`;

  hand.innerHTML = cloth.rivalHand.map(() => '<div class="rival-mini-card">☁</div>').join('')
    + `<span class="rival-hand-count">${cloth.rivalHand.length} cards<br>face down</span>`;

  const intent = cloth.intent;
  if (!intent || cloth.finished) {
    intentPanel.className = 'calm';
    intentPanel.innerHTML = `<div><div class="intent-headline">${cloth.finished ? 'Cloth finished' : 'Rival is thinking…'}</div>
      <div class="intent-detail">${cloth.finished ? 'Count the stitches.' : 'The next plan will be telegraphed here.'}</div></div>`;
    return;
  }
  intentPanel.className = '';
  intentPanel.innerHTML = `
    <div class="intent-card">${cardFaceHTML(intent.card, { glyphSize: 52 })}</div>
    <div>
      <div class="intent-headline">⚠ ${intent.headline}</div>
      <div class="intent-detail">${intent.detail}</div>
    </div>`;
}

export function renderWheel(state, ui) {
  const active = ui.selectedCard ? ui.selectedCard.motif : state.cloth?.intent?.motif || null;
  $('wheel-panel').innerHTML = wheelHTML(active)
    + `<div style="font-size:11px;color:var(--cream-dim);margin-top:4px;line-height:1.3;white-space:nowrap">
       Counter <b style="color:var(--gold)">+2</b> · countered <b style="color:#ff8a70">−1</b> ·
       harmony <b style="color:#8ef0b0">+1</b></div>`;
}

export function renderBoard(state, ui) {
  const board = $('cloth-board');
  const cloth = state.cloth;
  if (!cloth) {
    board.innerHTML = Array.from({ length: 9 }, (_, i) =>
      `<div class="board-cell">${emptyCellHTML(i)}</div>`).join('');
    return;
  }
  const selected = ui.selectedCard;
  board.innerHTML = cloth.board.map((entry, cell) => {
    if (entry) {
      return `<div class="board-cell" data-cell="${cell}">${placedCardHTML(entry, {
        isLast: cloth.lastPlacement && cloth.lastPlacement.cell === cell,
      })}</div>`;
    }
    let previewPoints = null;
    let previewCombo = '';
    if (selected && cloth.turn === 'you' && !cloth.finished) {
      const scored = scorePlacement(state, 'you', selected, cell);
      if (scored) {
        previewPoints = scored.points;
        previewCombo = scored.comboHits.length ? scored.comboHits[0].combo.name : '';
      }
    }
    return `<div class="board-cell" data-cell="${cell}">${emptyCellHTML(cell, {
      playable: Boolean(selected) && cloth.turn === 'you' && !cloth.finished,
      isIntent: cloth.intent && cloth.intent.cell === cell,
      isHint: ui.hint && ui.hint.cell === cell && ui.hintShown,
      previewPoints,
      previewCombo,
    })}</div>`;
  }).join('');
}

export function renderHand(state, ui) {
  const handEl = $('your-hand');
  const cloth = state.cloth;
  if (!cloth) {
    handEl.innerHTML = '';
    return;
  }
  handEl.innerHTML = cloth.yourHand.map((card, i) => {
    const unaffordable = card.cost > cloth.thread;
    return `<div class="hand-card${unaffordable ? ' unaffordable-wrap' : ''}" data-uid="${card.uid}"
        title="${card.name} — ${MOTIFS[card.motif].name} ${card.value}, costs ${card.cost} benang${unaffordable ? ' (not enough thread!)' : ''}">
      <div class="hand-key">${i + 1}</div>
      ${cardFaceHTML(card, {
        unaffordable,
        selected: ui.selectedUid === card.uid,
        hinted: ui.hintShown && ui.hint && ui.hint.cardUid === card.uid,
        badge: card.tier === 'pusaka' ? 'PUSAKA' : '',
      })}
    </div>`;
  }).join('');
}

export function renderCombos(state) {
  const cloth = state.cloth;
  $('combo-list').innerHTML = COMBOS.map((combo) => {
    const firedYou = cloth && cloth.firedCombos.has(`you:${combo.id}`);
    const firedRival = cloth && cloth.firedCombos.has(`rival:${combo.id}`);
    const cls = firedYou ? 'fired-you' : firedRival ? 'fired-rival' : '';
    const check = firedYou ? '<span class="combo-check" style="color:var(--you)">✓ YOU</span>'
      : firedRival ? '<span class="combo-check" style="color:var(--rival)">✓ RIVAL</span>' : '';
    const colour = combo.motif ? MOTIFS[combo.motif].colour : '#8b93b8';
    return `<div class="combo-row ${cls}" title="${combo.rule}">
      <span class="combo-dot" style="--motif:${colour}"></span>
      <span class="combo-name">${combo.name}</span>
      <span class="combo-rule">+${combo.points} · ●+${combo.thread}</span>
      ${check}
    </div>`;
  }).join('');
}

export function renderLog(state) {
  const cloth = state.cloth;
  const logEl = $('stitch-log');
  if (!cloth || !cloth.log.length) {
    logEl.innerHTML = '<li>The cloth is empty. First stitch is yours to choose.</li>';
    return;
  }
  logEl.innerHTML = cloth.log.slice(-5).map((line) => {
    const cls = line.startsWith('You') ? 'log-you' : 'log-rival';
    const combo = line.includes('—') && line.includes('!') ? ' log-combo' : '';
    return `<li class="${cls}${combo}">${line}</li>`;
  }).join('');
}

export function renderHint(state, ui) {
  const el = $('hint-line');
  if (ui.hint && state.cloth && state.cloth.turn === 'you' && !state.cloth.finished) {
    el.innerHTML = `💡 ${ui.hint.text}`;
  } else {
    el.innerHTML = '';
  }
}

export function renderTurnBanner(state, ui) {
  const el = $('turn-banner');
  const cloth = state.cloth;
  if (!cloth) {
    el.textContent = 'MEGA MENDUNG — duel sulam batik';
    return;
  }
  if (cloth.finished) {
    el.innerHTML = cloth.winner === 'you'
      ? '<span class="turn-you">🏆 Cloth won!</span>'
      : cloth.winner === 'rival'
        ? '<span class="turn-rival">Cloth lost</span>'
        : 'Cloth drawn';
    return;
  }
  if (ui.busy) {
    el.innerHTML = `<span class="turn-rival">${cloth.rival.name} is stitching…</span>`;
  } else if (cloth.turn === 'you') {
    el.innerHTML = ui.selectedCard
      ? `<span class="turn-you">Now pick a glowing cell for ${ui.selectedCard.name}</span>`
      : '<span class="turn-you">Your stitch — pick a card</span>';
  } else {
    el.innerHTML = `<span class="turn-rival">${cloth.rival.name} to stitch</span>`;
  }
}

export function boardCellElement(cell) {
  return document.querySelector(`.board-cell[data-cell="${cell}"]`);
}

export function handCardElement(uid) {
  return document.querySelector(`.hand-card[data-uid="${uid}"]`);
}

export function showToast(html, ms = 1900) {
  const toast = $('toast');
  toast.innerHTML = html;
  toast.hidden = false;
  toast.animate(
    [{ transform: 'translateX(-50%) translateY(-16px) scale(0.92)', opacity: 0 },
     { transform: 'translateX(-50%) translateY(0) scale(1)', opacity: 1 }],
    { duration: 240, easing: 'cubic-bezier(.2,1.6,.4,1)', fill: 'forwards' },
  );
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { toast.hidden = true; }, ms);
}
