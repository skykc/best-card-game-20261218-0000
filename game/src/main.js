// main.js — MEGA MENDUNG controller. Owns the campaign state, the turn loop
// (your stitch → rival answers its telegraphed plan → new intent + hint),
// selection, undo, draft flow, keyboard play, and the seeded demo scenes the
// screenshots are taken from. Rules live in rules/, brains in ai/, paint in
// view/, feel in fx/ — this file only conducts.

import { newCampaign, startCloth, placeCard, snapshotCloth, restoreCloth } from './rules/engine.js';
import { CLOTHS, draftChoices, campaignVerdict } from './rules/campaign.js';
import { computeIntent, chooseRivalMove } from './ai/rival-brain.js';
import { bestHint } from './ai/hint.js';
import { renderAll, renderWheel, boardCellElement, handCardElement, showToast } from './view/table-view.js';
import { showTitle, showCodex, showDraft, showClothEnd, showCampaignEnd, hideOverlay, rivalIntroLine } from './view/screens.js';
import { dealHand } from './fx/deal.js';
import { flipIn } from './fx/flip.js';
import { snapInto, floatScore, shake, comboFlash } from './fx/snap.js';
import { burstAt, petalRain } from './fx/particles.js';
import { sounds, setMuted, isMuted } from './fx/audio.js';
import { MOTIFS } from './rules/motifs.js';
import { delay } from './fx/tween.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261218;

let state = newCampaign(seed);
const ui = {
  selectedUid: null,
  selectedCard: null,
  hint: null,
  hintShown: false,
  busy: false,
  undoSnapshot: null,
};

function refresh() {
  renderAll(state, ui);
  renderWheel(state, ui);
  document.getElementById('btn-undo').disabled = !ui.undoSnapshot || ui.busy;
}

function refreshIntentAndHint() {
  if (!state.cloth || state.cloth.finished) {
    ui.hint = null;
    return;
  }
  state.cloth.intent = computeIntent(state);
  ui.hint = state.cloth.turn === 'you' ? bestHint(state) : null;
}

function selectCard(uid) {
  if (ui.busy || !state.cloth || state.cloth.turn !== 'you' || state.cloth.finished) return;
  const card = state.cloth.yourHand.find((c) => c.uid === uid);
  if (!card) return;
  if (card.cost > state.cloth.thread) {
    sounds.denied();
    const el = handCardElement(uid);
    if (el) shake(el, 6);
    showToast(`🧵 Not enough benang!<span class="toast-sub">${card.name} costs ${card.cost}, you hold ${state.cloth.thread}. Finish a combo to stitch thread back.</span>`, 2100);
    return;
  }
  ui.selectedUid = ui.selectedUid === uid ? null : uid;
  ui.selectedCard = ui.selectedUid ? card : null;
  sounds.select();
  refresh();
}

async function animatePlacement(event) {
  refresh();
  const cellEl = boardCellElement(event.cell);
  const cardEl = cellEl ? cellEl.querySelector('.placed-card') : null;
  const colour = MOTIFS[event.card.motif].colour;
  if (cardEl) {
    if (event.side === 'rival') await flipIn(cardEl, { duration: 360 });
    snapInto(cardEl, colour);
  }
  if (cellEl) {
    floatScore(cellEl, `+${event.scored.points}`, event.side === 'you' ? '#ffd75e' : '#ffab94');
  }
  if (event.side === 'you') sounds.place();
  else sounds.rivalPlace();
  if (event.scored.counterWins > 0) setTimeout(() => sounds.counter(), 140);

  for (const comboEvent of event.comboEvents) {
    sounds.combo();
    const cells = comboEvent.cells.map((c) => boardCellElement(c)?.querySelector('.placed-card'));
    comboFlash(cells, colour);
    if (cellEl) burstAt(cellEl, colour, 34);
    showToast(`✨ ${comboEvent.comboName}! +${comboEvent.points}<span class="toast-sub">${event.side === 'you' ? 'Combo finished' : `${state.cloth.rival.name} finished it`} · 🧵 +${comboEvent.thread} benang stitched back</span>`, 2100);
    await delay(620);
  }
}

async function playerPlace(cell) {
  if (ui.busy || !ui.selectedCard || !state.cloth) return;
  if (state.cloth.turn !== 'you' || state.cloth.finished || state.cloth.board[cell]) return;
  const wasIntentCell = state.cloth.intent && state.cloth.intent.cell === cell;
  const blockedCombo = wasIntentCell ? state.cloth.intent.comboName : null;

  ui.undoSnapshot = snapshotCloth(state);
  ui.busy = true;
  const card = ui.selectedCard;
  ui.selectedUid = null;
  ui.selectedCard = null;
  ui.hintShown = false;
  const event = placeCard(state, 'you', card.uid, cell);
  if (!event) {
    ui.busy = false;
    refresh();
    return;
  }
  if (wasIntentCell) {
    sounds.blocked();
    state.cloth.log.push(blockedCombo
      ? `You block ${state.cloth.rival.name}’s ${blockedCombo}!`
      : `You sit on ${state.cloth.rival.name}’s telegraphed cell.`);
  }
  await animatePlacement(event);
  await afterMove();
}

async function rivalTurn() {
  const cloth = state.cloth;
  if (!cloth || cloth.finished) return;
  ui.busy = true;
  refresh();
  await delay(780);

  // The rival honours its telegraph unless the cell was blocked or the card
  // became unaffordable; then its habit replans in the open.
  let move = null;
  const intent = cloth.intent;
  if (intent && !cloth.board[intent.cell]) {
    const card = cloth.rivalHand.find((c) => c.uid === intent.cardUid);
    if (card && card.cost <= cloth.rivalThread) move = { card, cell: intent.cell };
  }
  if (!move) {
    const chosen = chooseRivalMove(state);
    if (chosen) move = { card: chosen.card, cell: chosen.cell };
  }
  if (!move) {
    cloth.turn = 'you';
    ui.busy = false;
    refreshIntentAndHint();
    refresh();
    return;
  }
  const event = placeCard(state, 'rival', move.card.uid, move.cell);
  if (event) await animatePlacement(event);
  await afterMove();
}

async function afterMove() {
  const cloth = state.cloth;
  if (cloth.finished) {
    ui.busy = false;
    ui.hint = null;
    refresh();
    await delay(950);
    onClothFinished();
    return;
  }
  refreshIntentAndHint();
  ui.busy = false;
  refresh();
  if (cloth.turn === 'rival') {
    await rivalTurn();
  }
}

function onClothFinished() {
  const verdict = campaignVerdict(state);
  if (verdict === 'champion') {
    sounds.win();
    petalRain(['#c1442e', '#0e7c74', '#d99a16', '#2b5ea7', '#f3d27a']);
    showCampaignEnd(state, restartCampaign);
  } else if (verdict === 'defeated') {
    sounds.lose();
    showCampaignEnd(state, restartCampaign);
  } else {
    if (state.cloth.winner === 'you') sounds.win();
    else if (state.cloth.winner === 'rival') sounds.lose();
    showClothEnd(state, advanceCampaign);
  }
}

function advanceCampaign() {
  hideOverlay();
  if (state.clothIndex + 1 >= CLOTHS.length) {
    state.phase = campaignVerdict(state) === 'champion' ? 'champion' : 'defeated';
    onClothFinished();
    return;
  }
  const choices = draftChoices(state, state.random);
  showDraft(state, choices, (gift) => {
    gift.apply(state);
    state.gifts.push(gift);
    sounds.draft();
    showToast(`🎁 ${gift.name}<span class="toast-sub">${gift.line}</span>`, 2000);
    beginCloth(state.clothIndex + 1);
  });
}

async function beginCloth(clothIndex) {
  hideOverlay();
  ui.selectedUid = null;
  ui.selectedCard = null;
  ui.hintShown = false;
  ui.undoSnapshot = null;
  ui.busy = true;
  startCloth(state, clothIndex);
  refreshIntentAndHint();
  refresh();
  showToast(`${state.cloth.def.name}<span class="toast-sub">${rivalIntroLine(state)}</span>`, 2600);

  const deckRect = document.getElementById('deck-pile').getBoundingClientRect();
  const handEls = [...document.querySelectorAll('#your-hand .hand-card')];
  handEls.forEach((el, i) => setTimeout(() => sounds.deal(), i * 90));
  dealHand(handEls, deckRect);
  const intentCard = document.querySelector('.intent-card .card-face');
  if (intentCard) flipIn(intentCard);
  await delay(620);
  ui.busy = false;
  refresh();
  if (state.cloth.turn === 'rival') await rivalTurn();
}

function restartCampaign() {
  state = newCampaign(seed + Math.floor(Math.random() * 100000));
  ui.undoSnapshot = null;
  beginCloth(0);
}

function undo() {
  if (!ui.undoSnapshot || ui.busy) return;
  restoreCloth(state, ui.undoSnapshot);
  ui.undoSnapshot = null;
  ui.selectedUid = null;
  ui.selectedCard = null;
  ui.hintShown = false;
  sounds.blocked();
  refreshIntentAndHint();
  refresh();
  showToast('↩ Stitch unpicked<span class="toast-sub">One step back. The rival plan is telegraphed again.</span>', 1600);
}

function toggleHint() {
  if (!state.cloth || state.cloth.turn !== 'you') return;
  ui.hint = bestHint(state);
  ui.hintShown = !ui.hintShown;
  if (ui.hintShown && ui.hint) {
    selectCardSilent(ui.hint.cardUid);
    sounds.select();
  }
  refresh();
}

function selectCardSilent(uid) {
  const card = state.cloth.yourHand.find((c) => c.uid === uid);
  if (card && card.cost <= state.cloth.thread) {
    ui.selectedUid = uid;
    ui.selectedCard = card;
  }
}

// ---------- input ----------

document.getElementById('your-hand').addEventListener('click', (event) => {
  const el = event.target.closest('.hand-card');
  if (el) selectCard(el.dataset.uid);
});

document.getElementById('cloth-board').addEventListener('click', (event) => {
  const el = event.target.closest('.board-cell');
  if (el) playerPlace(Number(el.dataset.cell));
});

document.getElementById('btn-hint').addEventListener('click', toggleHint);
document.getElementById('btn-undo').addEventListener('click', undo);
document.getElementById('btn-codex').addEventListener('click', () => {
  showCodex(() => hideOverlay());
});
document.getElementById('btn-sound').addEventListener('click', (event) => {
  const nowMuted = setMuted(!isMuted());
  event.currentTarget.textContent = nowMuted ? '🔇' : '🔊';
});

const CELL_KEYS = { q: 0, w: 1, e: 2, a: 3, s: 4, d: 5, z: 6, x: 7, c: 8 };
document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (!document.getElementById('overlay').hidden) {
    if (key === 'enter' || key === ' ') {
      const button = document.querySelector('#overlay .big-button, #overlay .draft-card');
      if (button) button.click();
    }
    return;
  }
  if (/^[1-6]$/.test(key)) {
    const card = state.cloth?.yourHand[Number(key) - 1];
    if (card) selectCard(card.uid);
  } else if (key in CELL_KEYS) {
    playerPlace(CELL_KEYS[key]);
  } else if (key === 'h') toggleHint();
  else if (key === 'u') undo();
  else if (key === 'c') showCodex(() => hideOverlay());
  else if (key === 'm') document.getElementById('btn-sound').click();
  else if (key === 'escape') {
    ui.selectedUid = null;
    ui.selectedCard = null;
    refresh();
  }
});

// ---------- seeded demo scenes (real renders for screenshots) ----------

function pickCard(motif, tier, value) {
  const pool = [...state.cloth.deck, ...state.cloth.yourHand, ...state.cloth.rivalHand];
  return pool.find((c) => c.motif === motif && c.tier === tier && (value === undefined || c.value === value))
    || pool.find((c) => c.motif === motif);
}

function demoCover() {
  // Mid-cloth against Bimo: combos on the ledger, a telegraphed block, the
  // hint card selected, thread and scores live — the whole loop in one frame.
  state.clothResults = ['won'];
  state.gifts = [{ id: 'jarum-emas', name: 'Jarum Emas', kind: 'combo', line: 'Every combo +2.' }];
  state.bonuses.comboPoints = 2;
  state.totalYou = 41;
  state.totalRival = 33;
  startCloth(state, 1);
  const cloth = state.cloth;
  const place = (motif, tier, value, owner, cell) => {
    const card = pickCard(motif, tier, value);
    cloth.board[cell] = { card, owner, placedAt: cloth.moveNumber++ };
    return card;
  };
  place('parang', 'sulam', 6, 'you', 0);
  place('kawung', 'dasar', 4, 'rival', 1);
  place('mega', 'sulam', 7, 'rival', 2);
  place('truntum', 'pusaka', 9, 'you', 4);
  place('kawung', 'sulam', 5, 'you', 6);
  place('mega', 'dasar', 4, 'rival', 5);
  cloth.yourHand = [
    pickCard('truntum', 'sulam', 6),
    pickCard('parang', 'pusaka', 10),
    pickCard('mega', 'sulam', 5),
    pickCard('kawung', 'dasar', 3),
    pickCard('parang', 'dasar', 4),
  ];
  cloth.rivalHand = [
    pickCard('mega', 'pusaka', 8),
    pickCard('kawung', 'sulam', 6),
    pickCard('parang', 'dasar', 3),
    pickCard('truntum', 'dasar', 4),
  ];
  cloth.scoreYou = 38;
  cloth.scoreRival = 31;
  cloth.thread = 4;
  cloth.rivalThread = 3;
  cloth.turn = 'you';
  cloth.firedCombos = new Set(['you:bintang-penjaga', 'rival:awan-bertumpuk']);
  state.comboLedger = [
    { side: 'you', comboId: 'bintang-penjaga', comboName: 'Bintang Penjaga', points: 9, thread: 1, cells: [4, 0], clothIndex: 1 },
    { side: 'rival', comboId: 'awan-bertumpuk', comboName: 'Awan Bertumpuk', points: 6, thread: 1, cells: [2, 5], clothIndex: 1 },
  ];
  cloth.log = [
    'You stitch Truntum Agung (Truntum 9) at the centre for 14 — Bintang Penjaga!',
    'Rival stitches Mega Senja (Mega Mendung 7) at top-right corner for 9',
    'You stitch Kawung Jagung (Kawung 5) at bottom-left corner for 7',
    'Rival stitches Mega Tipis (Mega Mendung 4) at right edge for 8 — Awan Bertumpuk!',
  ];
  refreshIntentAndHint();
  ui.hintShown = true;
  if (ui.hint) selectCardSilent(ui.hint.cardUid);
  refresh();
}

function demoDraft() {
  demoCover();
  state.clothResults = ['won', 'won'];
  state.clothIndex = 1;
  const choices = draftChoices(state, state.random);
  showDraft(state, choices, () => {});
}

function demoWin() {
  state.clothResults = ['won', 'won', 'lost', 'won'];
  state.gifts = [
    { id: 'jarum-emas', name: 'Jarum Emas', kind: 'combo', line: 'Every combo +2.' },
    { id: 'benang-panjang', name: 'Benang Panjang', kind: 'thread', line: '+1 thread.' },
    { id: 'tangan-cepat', name: 'Tangan Cepat', kind: 'hand', line: 'Hand of 6.' },
  ];
  state.totalYou = 214;
  state.totalRival = 176;
  startCloth(state, 4);
  const cloth = state.cloth;
  const owners = ['you', 'rival', 'you', 'rival', 'you', 'rival', 'you', 'you', 'rival'];
  const motifs = ['parang', 'kawung', 'mega', 'truntum', 'truntum', 'mega', 'kawung', 'parang', 'mega'];
  motifs.forEach((motif, cell) => {
    cloth.board[cell] = { card: pickCard(motif, cell % 3 === 0 ? 'pusaka' : 'sulam'), owner: owners[cell], placedAt: cell };
  });
  cloth.scoreYou = 63;
  cloth.scoreRival = 44;
  cloth.finished = true;
  cloth.winner = 'you';
  cloth.thread = 5;
  state.clothResults[4] = 'won';
  state.phase = 'champion';
  state.comboLedger = [
    { side: 'you', comboId: 'bintang-penjaga', comboName: 'Bintang Penjaga', points: 9, thread: 1, cells: [4, 0], clothIndex: 4 },
    { side: 'you', comboId: 'baris-parang', comboName: 'Baris Parang', points: 8, thread: 1, cells: [0, 7], clothIndex: 4 },
    { side: 'you', comboId: 'silang-motif', comboName: 'Silang Motif', points: 10, thread: 2, cells: [1, 3, 5, 7], clothIndex: 4 },
    { side: 'rival', comboId: 'awan-bertumpuk', comboName: 'Awan Bertumpuk', points: 6, thread: 1, cells: [2, 5, 8], clothIndex: 4 },
  ];
  refresh();
  showCampaignEnd(state, restartCampaign);
}

function demoLoss() {
  demoWin();
  state.phase = 'defeated';
  state.clothResults = ['lost', 'won', 'lost', 'lost'];
  state.cloth.winner = 'rival';
  state.cloth.scoreYou = 39;
  state.cloth.scoreRival = 52;
  refresh();
  showCampaignEnd(state, restartCampaign);
}

// ---------- boot ----------

const scene = params.get('scene');
if (scene === 'cover') demoCover();
else if (scene === 'draft') demoDraft();
else if (scene === 'win') demoWin();
else if (scene === 'loss') demoLoss();
else if (scene === 'codex') { demoCover(); showCodex(() => hideOverlay()); }
else {
  startCloth(state, 0);
  refreshIntentAndHint();
  refresh();
  showTitle(() => beginCloth(0));
}

// Exposed for automated play-testing of the real game loop.
window.__megaMendung = {
  get state() { return state; },
  ui,
  selectCard,
  playerPlace,
  beginCloth,
  undo,
  toggleHint,
};
