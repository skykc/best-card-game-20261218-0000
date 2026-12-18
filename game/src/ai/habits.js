// habits.js — how each rival weaver thinks. A habit is a weighting over the
// same move evaluation, so the three rivals feel different without cheating:
// Sari finishes her own patterns, Bimo sits on your pattern cells, Ratna
// hunts named combos and counter chains along the wheel.

export const HABITS = {
  finisher: {
    id: 'finisher',
    label: 'Pattern Finisher',
    weights: { points: 1.0, combo: 2.2, counter: 0.6, block: 0.25, centre: 0.4, corner: 0.8, thread: 0.5 },
    tell: 'She leans toward her own unfinished row. The telegraphed cell is the one that completes it.',
    counterTip: 'Occupy her telegraphed cell, even with a cheap Dasar card — a broken pattern scores nothing.',
  },
  blocker: {
    id: 'blocker',
    label: 'Blocker',
    weights: { points: 0.85, combo: 1.0, counter: 0.8, block: 2.6, centre: 0.9, corner: 0.5, thread: 0.4 },
    tell: 'He watches your rows, not his. If you threaten a combo, his intent jumps to your cell.',
    counterTip: 'Threaten two patterns at once. Bimo can only sit on one cell.',
  },
  hunter: {
    id: 'hunter',
    label: 'Combo Hunter',
    weights: { points: 1.05, combo: 2.8, counter: 1.7, block: 0.9, centre: 1.1, corner: 0.6, thread: 0.7 },
    tell: 'She counts neighbours. Two of your cards beside an empty cell is an invitation she accepts.',
    counterTip: 'Keep your cards spread so no empty cell touches two of them, and counter her motif on the wheel.',
  },
};

export function habitFor(rival) {
  return HABITS[rival.habit] || HABITS.finisher;
}

export function habitWeights(rival, clothIndex) {
  const base = { ...habitFor(rival).weights };
  // Later cloths sharpen the same habit rather than changing it, so what the
  // player learned on cloth one still reads true on cloth five.
  const sharpen = 1 + clothIndex * 0.06;
  base.combo *= sharpen;
  base.block *= sharpen;
  return base;
}

export function describeHabit(rival) {
  const habit = habitFor(rival);
  return `${rival.name}, ${rival.title} — ${habit.tell} Counter: ${habit.counterTip}`;
}
