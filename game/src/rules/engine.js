// engine.js — the cloth, the hands, the thread, and the score. Pure rules:
// no DOM here. The view renders state; the rival brain and hint engine read
// state and propose moves; this file alone decides what a placement scores.

import { buildDeck, shuffle, seededRandom, neighbourDelta, MOTIFS } from './motifs.js';
import { COMBOS, previewCombos, neighboursOf, CORNERS, CELL_NAMES } from './combos.js';
import { CLOTHS, rivalForCloth, emptyBonuses, campaignVerdict } from './campaign.js';

export const THREAD_MAX = 6;
export const HAND_SIZE = 5;

export function newCampaign(seed) {
  return {
    seed: seed || 20261218,
    random: seededRandom(seed || 20261218),
    clothIndex: 0,
    clothResults: [],
    totalYou: 0,
    totalRival: 0,
    gifts: [],
    bonuses: emptyBonuses(),
    comboLedger: [],
    phase: 'title',
    cloth: null,
  };
}

export function startCloth(state, clothIndex) {
  const clothDef = CLOTHS[clothIndex];
  const rival = rivalForCloth(clothIndex);
  const deck = shuffle(buildDeck(), state.random);
  const handSize = HAND_SIZE + state.bonuses.handSize;
  const yourHand = deck.splice(0, handSize);
  const rivalHand = deck.splice(0, HAND_SIZE);
  if (state.bonuses.pusakaGift) {
    const pusaka = deck.find((c) => c.tier === 'pusaka');
    if (pusaka) {
      deck.splice(deck.indexOf(pusaka), 1);
      yourHand.push(pusaka);
    }
  }
  state.clothIndex = clothIndex;
  state.cloth = {
    def: clothDef,
    rival,
    board: Array(9).fill(null),
    yourHand,
    rivalHand,
    deck,
    thread: Math.min(THREAD_MAX, clothDef.threadStart + state.bonuses.threadStart),
    rivalThread: 3,
    scoreYou: 0,
    scoreRival: 0,
    turn: clothDef.starter,
    moveNumber: 0,
    firedCombos: new Set(),
    log: [],
    intent: null,
    lastPlacement: null,
    finished: false,
    winner: null,
  };
  state.phase = 'playing';
  return state.cloth;
}

export function emptyCells(board) {
  const cells = [];
  board.forEach((entry, i) => {
    if (!entry) cells.push(i);
  });
  return cells;
}

export function affordableCards(state, side) {
  const cloth = state.cloth;
  const hand = side === 'you' ? cloth.yourHand : cloth.rivalHand;
  const thread = side === 'you' ? cloth.thread : cloth.rivalThread;
  return hand.filter((card) => card.cost <= thread);
}

// Score a hypothetical placement without mutating anything. This is the one
// scoring function the hint, the rival, and the hover preview all share, so
// the numbers a player is promised are the numbers they get.
export function scorePlacement(state, side, card, cell) {
  const cloth = state.cloth;
  const board = cloth.board;
  if (board[cell]) return null;
  const notes = [];
  let points = card.value;
  notes.push(`${card.name} base ${card.value}`);

  if (side === 'you' && card.tier === 'dasar' && state.bonuses.dasarValue) {
    points += state.bonuses.dasarValue;
    notes.push(`Kain Kuat +${state.bonuses.dasarValue}`);
  }
  if (side === 'you' && CORNERS.includes(cell) && state.bonuses.cornerValue) {
    points += state.bonuses.cornerValue;
    notes.push(`Sudut Aman +${state.bonuses.cornerValue}`);
  }

  let counterWins = 0;
  for (const n of neighboursOf(cell)) {
    const entry = board[n];
    if (!entry) continue;
    let delta = neighbourDelta(card.motif, entry.card.motif);
    if (entry.owner === side) {
      if (delta > 0) {
        points += delta;
        notes.push(`harmony beside ${entry.card.name} +${delta}`);
      }
    } else if (delta > 0) {
      points += delta;
      counterWins += 1;
      notes.push(`${MOTIFS[card.motif].name} counters ${entry.card.name} +${delta}`);
    } else if (delta < 0) {
      const loss = side === 'you' && state.bonuses.shield ? 0 : delta;
      points += loss;
      notes.push(loss === 0
        ? `Awan Pelindung shrugs off ${entry.card.name}`
        : `${entry.card.name} counters you ${delta}`);
    }
  }

  if (card.tier === 'pusaka' && card.motif === 'parang') {
    const rivalNeighbours = neighboursOf(cell).filter((n) => board[n] && board[n].owner !== side);
    if (rivalNeighbours.length) {
      points += 2;
      notes.push('Pusaka slash +2');
    }
  }

  // At most two patterns can fire on one stitch — the two finest. This keeps
  // a lucky placement from ending the cloth on the spot.
  const comboHits = previewCombos(board, side, card, cell, cloth.firedCombos)
    .sort((a, b) => b.combo.points - a.combo.points)
    .slice(0, 2);
  let comboPoints = 0;
  let comboThread = 0;
  for (const hit of comboHits) {
    comboPoints += hit.combo.points;
    comboThread += hit.combo.thread;
    if (side === 'you') {
      comboPoints += state.bonuses.comboPoints;
      comboThread += state.bonuses.comboThread;
    }
    // Neighbour bonus: friendly cards touching the pattern gain value.
    const touched = new Set();
    for (const c of hit.cells) {
      for (const n of neighboursOf(c)) {
        if (board[n] && board[n].owner === side && !hit.cells.includes(n)) touched.add(n);
      }
    }
    if (hit.combo.neighbourBonus && touched.size) {
      comboPoints += hit.combo.neighbourBonus * touched.size;
      notes.push(`${hit.combo.name} lifts ${touched.size} neighbour(s)`);
    }
    notes.push(`COMBO ${hit.combo.name} +${hit.combo.points}`);
  }

  const threadGain = comboThread + (card.tier === 'pusaka' && card.motif === 'truntum' ? 1 : 0);
  return {
    points: points + comboPoints,
    basePoints: points,
    comboPoints,
    comboHits,
    threadGain,
    threadCost: card.cost,
    counterWins,
    notes,
    cellName: CELL_NAMES[cell],
  };
}

// Apply a placement for real. Returns an event describing everything that
// happened, which the view turns into animation, sound, and log lines.
export function placeCard(state, side, cardUid, cell) {
  const cloth = state.cloth;
  const hand = side === 'you' ? cloth.yourHand : cloth.rivalHand;
  const index = hand.findIndex((c) => c.uid === cardUid);
  if (index < 0 || cloth.board[cell] || cloth.finished) return null;
  const card = hand[index];
  const thread = side === 'you' ? cloth.thread : cloth.rivalThread;
  if (card.cost > thread) return null;

  const scored = scorePlacement(state, side, card, cell);
  hand.splice(index, 1);
  cloth.board[cell] = { card, owner: side, placedAt: cloth.moveNumber };
  cloth.moveNumber += 1;
  cloth.lastPlacement = { side, cell, card };

  if (side === 'you') {
    cloth.thread = clampThread(cloth.thread - card.cost + scored.threadGain);
    cloth.scoreYou += scored.points;
  } else {
    cloth.rivalThread = clampThread(cloth.rivalThread - card.cost + scored.threadGain);
    cloth.scoreRival += scored.points;
  }

  const comboEvents = scored.comboHits.map((hit) => {
    cloth.firedCombos.add(`${side}:${hit.combo.id}`);
    const event = {
      side,
      comboId: hit.combo.id,
      comboName: hit.combo.name,
      points: hit.combo.points + (side === 'you' ? state.bonuses.comboPoints : 0),
      thread: hit.combo.thread + (side === 'you' ? state.bonuses.comboThread : 0),
      cells: hit.cells,
      clothIndex: state.clothIndex,
    };
    state.comboLedger.push(event);
    return event;
  });

  const logLine = describePlacement(side, card, cell, scored);
  cloth.log.push(logLine);

  // Draw back up while the deck lasts, so a hand is a choice, not a countdown.
  if (cloth.deck.length && hand.length < HAND_SIZE + (side === 'you' ? state.bonuses.handSize : 0)) {
    hand.push(cloth.deck.pop());
  }

  const event = {
    side,
    card,
    cell,
    scored,
    comboEvents,
    logLine,
    redrawIntent: card.tier === 'pusaka' && card.motif === 'mega',
  };

  if (emptyCells(cloth.board).length === 0) {
    finishCloth(state);
  } else {
    cloth.turn = side === 'you' ? 'rival' : 'you';
  }
  return event;
}

function clampThread(value) {
  return Math.max(0, Math.min(THREAD_MAX, value));
}

export function describePlacement(side, card, cell, scored) {
  const who = side === 'you' ? 'You stitch' : 'Rival stitches';
  const comboText = scored.comboHits.length
    ? ` — ${scored.comboHits.map((h) => h.combo.name).join(' + ')}!`
    : '';
  return `${who} ${card.name} (${MOTIFS[card.motif].name} ${card.value}) at ${CELL_NAMES[cell]} for ${scored.points}${comboText}`;
}

export function finishCloth(state) {
  const cloth = state.cloth;
  cloth.finished = true;
  cloth.winner = cloth.scoreYou > cloth.scoreRival
    ? 'you'
    : cloth.scoreRival > cloth.scoreYou
      ? 'rival'
      : 'draw';
  state.totalYou += cloth.scoreYou;
  state.totalRival += cloth.scoreRival;
  state.clothResults[state.clothIndex] = cloth.winner === 'you'
    ? 'won'
    : cloth.winner === 'rival'
      ? 'lost'
      : 'drawn';
  const verdict = campaignVerdict(state);
  state.phase = verdict === 'playing' ? 'cloth-end' : verdict;
  return cloth.winner;
}

// Snapshot/restore for the one-step undo. Hands and board are small, so a
// structured clone of the cloth is cheap and exact.
export function snapshotCloth(state) {
  const cloth = state.cloth;
  return JSON.stringify({
    board: cloth.board,
    yourHand: cloth.yourHand,
    rivalHand: cloth.rivalHand,
    deck: cloth.deck,
    thread: cloth.thread,
    rivalThread: cloth.rivalThread,
    scoreYou: cloth.scoreYou,
    scoreRival: cloth.scoreRival,
    turn: cloth.turn,
    moveNumber: cloth.moveNumber,
    firedCombos: [...cloth.firedCombos],
    log: cloth.log,
    intent: cloth.intent,
    lastPlacement: cloth.lastPlacement,
    finished: cloth.finished,
    winner: cloth.winner,
    totalYou: state.totalYou,
    totalRival: state.totalRival,
    clothResults: state.clothResults,
    comboLedgerLength: state.comboLedger.length,
    phase: state.phase,
  });
}

export function restoreCloth(state, snapshot) {
  const data = JSON.parse(snapshot);
  const cloth = state.cloth;
  cloth.board = data.board;
  cloth.yourHand = data.yourHand;
  cloth.rivalHand = data.rivalHand;
  cloth.deck = data.deck;
  cloth.thread = data.thread;
  cloth.rivalThread = data.rivalThread;
  cloth.scoreYou = data.scoreYou;
  cloth.scoreRival = data.scoreRival;
  cloth.turn = data.turn;
  cloth.moveNumber = data.moveNumber;
  cloth.firedCombos = new Set(data.firedCombos);
  cloth.log = data.log;
  cloth.intent = data.intent;
  cloth.lastPlacement = data.lastPlacement;
  cloth.finished = data.finished;
  cloth.winner = data.winner;
  state.totalYou = data.totalYou;
  state.totalRival = data.totalRival;
  state.clothResults = data.clothResults;
  state.comboLedger.length = data.comboLedgerLength;
  state.phase = data.phase;
}

export function clothScoreBreakdown(state) {
  const cloth = state.cloth;
  const yours = state.comboLedger.filter((e) => e.clothIndex === state.clothIndex && e.side === 'you');
  const theirs = state.comboLedger.filter((e) => e.clothIndex === state.clothIndex && e.side === 'rival');
  return {
    scoreYou: cloth.scoreYou,
    scoreRival: cloth.scoreRival,
    target: cloth.def.target,
    yourCombos: yours,
    rivalCombos: theirs,
    yourComboPoints: yours.reduce((n, e) => n + e.points, 0),
    rivalComboPoints: theirs.reduce((n, e) => n + e.points, 0),
    cellsYou: cloth.board.filter((e) => e && e.owner === 'you').length,
    cellsRival: cloth.board.filter((e) => e && e.owner === 'rival').length,
  };
}

export function allCombos() {
  return COMBOS;
}
