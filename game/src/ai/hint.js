// hint.js — the live hint line. It searches every legal placement, weighs
// points, combos, counters, and blocking the telegraphed intent, then says
// one move and WHY, in words a first-time player can act on.

import { evaluateMoves, secondIntent } from './rival-brain.js';
import { MOTIFS } from '../rules/motifs.js';

const PLAYER_WEIGHTS = {
  points: 1.0, combo: 1.9, counter: 1.1, block: 1.5, centre: 0.7, corner: 0.5, thread: 0.8,
};

function hintValue(state, move) {
  const intent = state.cloth.intent;
  let value = move.points * PLAYER_WEIGHTS.points
    + move.comboPoints * PLAYER_WEIGHTS.combo
    + move.counterWins * 2.0 * PLAYER_WEIGHTS.counter
    + move.blockValue * PLAYER_WEIGHTS.block
    + (move.isCentre ? 1.4 : 0)
    + (move.isCorner ? 0.8 : 0)
    + move.threadGain * 1.2
    - move.threadCost * 0.6;
  // Sitting on the rival's telegraphed cell is worth the points it denies.
  if (intent && move.cell === intent.cell) {
    value += intent.points * 0.85 + (intent.comboName ? 7 : 0);
  }
  return value;
}

export function bestHint(state) {
  if (!state.cloth || state.cloth.finished || state.cloth.turn !== 'you') return null;
  const moves = evaluateMoves(state, 'you')
    .map((move) => ({ ...move, value: hintValue(state, move) }))
    .sort((a, b) => b.value - a.value);
  if (!moves.length) return null;
  const move = moves[0];
  const intent = state.cloth.intent;
  const motif = MOTIFS[move.card.motif];

  let reason;
  if (move.comboHits.length && intent && move.cell === intent.cell) {
    reason = `completes your ${move.comboHits[0].combo.name} AND blocks ${intent.comboName || 'the rival plan'}`;
  } else if (move.comboHits.length) {
    reason = `completes ${move.comboHits.map((h) => h.combo.name).join(' + ')} for ${move.points} pts`;
  } else if (intent && move.cell === intent.cell && intent.comboName) {
    reason = `blocks ${state.cloth.rival.name}’s ${intent.comboName} before it lands`;
  } else if (intent && move.cell === intent.cell) {
    reason = `sits on the telegraphed cell and denies ~${intent.points} pts`;
  } else if (move.blockedCombo) {
    reason = `denies the rival’s ${move.blockedCombo.combo.name} cell`;
  } else if (move.counterWins >= 2) {
    reason = `${motif.name} counters ${move.counterWins} neighbours on the wheel`;
  } else if (move.counterWins === 1) {
    reason = `${motif.name} counters its neighbour (+2)`;
  } else if (move.threadGain > 0) {
    reason = `scores ${move.points} and stitches back ${move.threadGain} benang`;
  } else {
    reason = `the strongest stitch available, ${move.points} pts`;
  }

  const hint = {
    cardUid: move.card.uid,
    card: move.card,
    cell: move.cell,
    cellName: move.cellName,
    points: move.points,
    text: `Hint: taruh ${move.card.name} (${motif.name}) di ${move.cellName} — ${reason}.`,
    reason,
    alternatives: moves.slice(1, 4).map((m) => ({
      cardName: m.card.name,
      cellName: m.cellName,
      points: m.points,
    })),
  };

  if (state.bonuses.deepHint && intent) {
    const second = secondIntent(state, intent.cell);
    if (second) {
      hint.text += ` If blocked, ${state.cloth.rival.name} pivots to ${second.cardName} at ${second.cellName}`
        + (second.comboName ? ` (${second.comboName})` : '') + '.';
      hint.secondPlan = second;
    }
  }
  return hint;
}

export function hintForSelected(state, cardUid) {
  const moves = evaluateMoves(state, 'you')
    .filter((move) => move.card.uid === cardUid)
    .map((move) => ({ ...move, value: hintValue(state, move) }))
    .sort((a, b) => b.value - a.value);
  if (!moves.length) return null;
  const move = moves[0];
  return {
    cell: move.cell,
    cellName: move.cellName,
    points: move.points,
    text: `${move.card.name} is happiest at ${move.cellName} (${move.points} pts`
      + (move.comboHits.length ? `, ${move.comboHits[0].combo.name}` : '') + ').',
  };
}
