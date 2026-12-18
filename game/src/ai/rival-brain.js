// rival-brain.js — move search for the rival weavers and the telegraphed
// intent panel. The intent is honest: it is the move the rival will play
// unless the player blocks that cell, in which case the rival replans and
// the panel redraws. Reading and countering the intent IS the game.

import { scorePlacement, emptyCells, affordableCards } from '../rules/engine.js';
import { previewCombos, CELL_NAMES, CENTRE, CORNERS } from '../rules/combos.js';
import { MOTIFS } from '../rules/motifs.js';
import { habitWeights } from './habits.js';

// Every legal move for a side, scored and annotated. Shared by the rival
// brain (which picks by habit) and the hint engine (which explains).
export function evaluateMoves(state, side) {
  const cloth = state.cloth;
  const hand = side === 'you' ? cloth.yourHand : cloth.rivalHand;
  const thread = side === 'you' ? cloth.thread : cloth.rivalThread;
  const other = side === 'you' ? 'rival' : 'you';
  const moves = [];

  for (const card of hand) {
    if (card.cost > thread) continue;
    for (const cell of emptyCells(cloth.board)) {
      const scored = scorePlacement(state, side, card, cell);
      if (!scored) continue;

      // What would the opponent gain by taking this same cell next? That is
      // the block value: occupying a cell denies the opponent's best use.
      let blockValue = 0;
      let blockedCombo = null;
      const otherHand = other === 'you' ? cloth.yourHand : cloth.rivalHand;
      const otherThread = other === 'you' ? cloth.thread : cloth.rivalThread;
      for (const otherCard of otherHand) {
        if (otherCard.cost > otherThread) continue;
        const otherScored = scorePlacement(state, other, otherCard, cell);
        if (!otherScored) continue;
        const threat = otherScored.comboPoints * 1.4 + otherScored.points * 0.35;
        if (threat > blockValue) {
          blockValue = threat;
          blockedCombo = otherScored.comboHits[0] || null;
        }
      }

      moves.push({
        side,
        card,
        cell,
        cellName: CELL_NAMES[cell],
        points: scored.points,
        comboPoints: scored.comboPoints,
        comboHits: scored.comboHits,
        counterWins: scored.counterWins,
        threadGain: scored.threadGain,
        threadCost: card.cost,
        blockValue,
        blockedCombo,
        isCentre: cell === CENTRE,
        isCorner: CORNERS.includes(cell),
        notes: scored.notes,
      });
    }
  }
  return moves;
}

export function moveValue(move, weights) {
  return (
    move.points * weights.points
    + move.comboPoints * weights.combo
    + move.counterWins * 2.2 * weights.counter
    + move.blockValue * weights.block
    + (move.isCentre ? 1.6 * weights.centre : 0)
    + (move.isCorner ? 1.1 * weights.corner : 0)
    + move.threadGain * 1.3 * weights.thread
    - move.threadCost * 0.55
  );
}

// Pick the rival's move. Skill is the chance the rival plays its true best
// move; otherwise it picks from the next few, so early cloths forgive.
export function chooseRivalMove(state) {
  const rival = state.cloth.rival;
  const weights = habitWeights(rival, state.clothIndex);
  const moves = evaluateMoves(state, 'rival')
    .map((move) => ({ ...move, value: moveValue(move, weights) }))
    .sort((a, b) => b.value - a.value);
  if (!moves.length) return null;
  const roll = state.random();
  if (roll < rival.skill || moves.length === 1) return moves[0];
  const pool = moves.slice(1, Math.min(4, moves.length));
  return pool[Math.floor(state.random() * pool.length)];
}

// The telegraphed intent shown to the player before their turn: motif, cell,
// the pattern it completes, and the score it threatens.
export function computeIntent(state) {
  if (!state.cloth || state.cloth.finished) return null;
  const move = chooseRivalMove(state);
  if (!move) return null;
  const comboName = move.comboHits.length ? move.comboHits[0].combo.name : null;
  const motif = MOTIFS[move.card.motif];
  let headline;
  if (comboName) {
    headline = `${state.cloth.rival.name} mengincar ${comboName}!`;
  } else if (move.blockedCombo) {
    headline = `${state.cloth.rival.name} will block your ${move.blockedCombo.combo.name}`;
  } else if (move.counterWins > 0) {
    headline = `${state.cloth.rival.name} counters with ${motif.name}`;
  } else {
    headline = `${state.cloth.rival.name} stitches ${motif.name} at ${move.cellName}`;
  }
  return {
    cardUid: move.card.uid,
    card: move.card,
    cell: move.cell,
    cellName: move.cellName,
    motif: move.card.motif,
    points: move.points,
    comboName,
    blockedComboName: move.blockedCombo ? move.blockedCombo.combo.name : null,
    headline,
    detail: `${move.card.name} (${motif.name} ${move.card.value}, cost ${move.card.cost} benang) → ${move.cellName} for ~${move.points} pts`
      + (comboName ? ` and completes ${comboName}` : '')
      + '. Block that cell or outscore it.',
    value: move.value,
  };
}

// When the player blocks the telegraphed cell, the rival replans from its
// remaining options; the second plan is what the deep-hint gift reveals.
export function secondIntent(state, blockedCell) {
  const rival = state.cloth.rival;
  const weights = habitWeights(rival, state.clothIndex);
  const moves = evaluateMoves(state, 'rival')
    .filter((move) => move.cell !== blockedCell)
    .map((move) => ({ ...move, value: moveValue(move, weights) }))
    .sort((a, b) => b.value - a.value);
  if (!moves.length) return null;
  const move = moves[0];
  return {
    cell: move.cell,
    cellName: move.cellName,
    motif: move.card.motif,
    cardName: move.card.name,
    points: move.points,
    comboName: move.comboHits.length ? move.comboHits[0].combo.name : null,
  };
}

export function rivalCanPlay(state) {
  return affordableCards(state, 'rival').length > 0 && emptyCells(state.cloth.board).length > 0;
}

export function threatSummary(state) {
  const intent = state.cloth.intent;
  if (!intent) return 'No rival plan yet.';
  if (intent.comboName) return `Threat: ${intent.comboName} for ~${intent.points}.`;
  return `Threat: ~${intent.points} pts at ${intent.cellName}.`;
}

export { previewCombos };
