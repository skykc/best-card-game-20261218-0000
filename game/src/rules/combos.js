// combos.js — the twelve named cloth patterns. A combo is never just points:
// each one changes what neighbouring cards are worth, returns thread, or
// steals the rival's plan, so finishing a pattern and blocking the rival's
// pattern pull on the same single card every turn.

import { MOTIFS, motifBeats } from './motifs.js';

// Board cells are indexed row-major:
//   0 1 2
//   3 4 5
//   6 7 8
export const LINES = [
  { id: 'row-top', cells: [0, 1, 2], label: 'top row' },
  { id: 'row-mid', cells: [3, 4, 5], label: 'middle row' },
  { id: 'row-bot', cells: [6, 7, 8], label: 'bottom row' },
  { id: 'col-left', cells: [0, 3, 6], label: 'left column' },
  { id: 'col-mid', cells: [1, 4, 7], label: 'middle column' },
  { id: 'col-right', cells: [2, 5, 8], label: 'right column' },
  { id: 'diag-main', cells: [0, 4, 8], label: 'main diagonal' },
  { id: 'diag-anti', cells: [2, 4, 6], label: 'anti diagonal' },
];

export const CORNERS = [0, 2, 6, 8];
export const EDGES = [1, 3, 5, 7];
export const CENTRE = 4;

export const CELL_NAMES = [
  'top-left corner', 'top edge', 'top-right corner',
  'left edge', 'the centre', 'right edge',
  'bottom-left corner', 'bottom edge', 'bottom-right corner',
];

export function neighboursOf(cell) {
  const row = Math.floor(cell / 3);
  const col = cell % 3;
  const out = [];
  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const r = row + dr;
    const c = col + dc;
    if (r >= 0 && r < 3 && c >= 0 && c < 3) out.push(r * 3 + c);
  }
  return out;
}

export function diagonalNeighboursOf(cell) {
  const row = Math.floor(cell / 3);
  const col = cell % 3;
  const out = [];
  for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    const r = row + dr;
    const c = col + dc;
    if (r >= 0 && r < 3 && c >= 0 && c < 3) out.push(r * 3 + c);
  }
  return out;
}

// The twelve combos. `detect` receives the board (array of placed entries or
// null), the side that just placed ('you' | 'rival') and the cell placed, and
// returns a hit object or null. Points and thread are awarded by the engine;
// `neighbourBonus` is added to every friendly card touching the pattern.
export const COMBOS = [
  {
    id: 'baris-parang',
    name: 'Baris Parang',
    motif: 'parang',
    points: 6,
    thread: 1,
    neighbourBonus: 1,
    rule: 'Three Parang in one line. The slash runs unbroken: +6, +1 thread, neighbours +1.',
    detect(board, side) {
      return lineOfMotif(board, side, 'parang');
    },
  },
  {
    id: 'sudut-kawung',
    name: 'Sudut Kawung',
    motif: 'kawung',
    points: 5,
    thread: 2,
    neighbourBonus: 1,
    rule: 'Kawung on two opposite corners. The ring closes across the cloth: +5, +2 thread.',
    detect(board, side) {
      for (const [a, b] of [[0, 8], [2, 6]]) {
        if (isMotif(board, a, side, 'kawung') && isMotif(board, b, side, 'kawung')) {
          return { cells: [a, b] };
        }
      }
      return null;
    },
  },
  {
    id: 'awan-bertumpuk',
    name: 'Awan Bertumpuk',
    motif: 'mega',
    points: 6,
    thread: 1,
    neighbourBonus: 2,
    rule: 'Three Mega Mendung touching each other. Clouds stack and rain thread: +6, neighbours +2.',
    detect(board, side, cell) {
      return clusterOfMotif(board, side, 'mega', cell, 3);
    },
  },
  {
    id: 'bintang-penjaga',
    name: 'Bintang Penjaga',
    motif: 'truntum',
    points: 7,
    thread: 1,
    neighbourBonus: 1,
    rule: 'Truntum holds the centre with a friendly card beside it. The star guards: +7.',
    detect(board, side) {
      if (!isMotif(board, CENTRE, side, 'truntum')) return null;
      const guard = neighboursOf(CENTRE).find((c) => board[c] && board[c].owner === side);
      return guard === undefined ? null : { cells: [CENTRE, guard] };
    },
  },
  {
    id: 'silang-motif',
    name: 'Silang Motif',
    motif: null,
    points: 8,
    thread: 2,
    neighbourBonus: 0,
    rule: 'All four motifs in one cross around the centre. Every colour present: +8, +2 thread.',
    detect(board, side) {
      const cross = [1, 3, 5, 7];
      const motifs = cross.map((c) => (board[c] && board[c].owner === side ? board[c].card.motif : null));
      if (motifs.includes(null)) return null;
      return new Set(motifs).size === 4 ? { cells: cross } : null;
    },
  },
  {
    id: 'kain-penuh',
    name: 'Kain Penuh',
    motif: null,
    points: 5,
    thread: 2,
    neighbourBonus: 0,
    rule: 'Place the last card of the cloth. Whoever finishes the weaving: +5, +2 thread.',
    detect(board, side, cell) {
      return board.every(Boolean) ? { cells: [cell] } : null;
    },
  },
  {
    id: 'rantai-counter',
    name: 'Rantai Counter',
    motif: null,
    points: 6,
    thread: 1,
    neighbourBonus: 1,
    rule: 'Your card counters two neighbours at once along the wheel: +6, +1 thread.',
    detect(board, side, cell) {
      const placed = board[cell];
      if (!placed || placed.owner !== side) return null;
      const beaten = neighboursOf(cell).filter(
        (c) => board[c] && board[c].owner !== side && motifBeats(placed.card.motif, board[c].card.motif),
      );
      return beaten.length >= 2 ? { cells: [cell, ...beaten] } : null;
    },
  },
  {
    id: 'tiga-sekawan',
    name: 'Tiga Sekawan',
    motif: null,
    points: 5,
    thread: 1,
    neighbourBonus: 1,
    rule: 'Three of your cards in one line, any motifs. Companions in a row: +5.',
    detect(board, side) {
      for (const line of LINES) {
        if (line.cells.every((c) => board[c] && board[c].owner === side)) {
          return { cells: line.cells.slice(), line: line.label };
        }
      }
      return null;
    },
  },
  {
    id: 'pusat-kain',
    name: 'Pusat Kain',
    motif: null,
    points: 4,
    thread: 1,
    neighbourBonus: 1,
    rule: 'Take the centre while owning a corner. Heart and anchor together: +4.',
    detect(board, side, cell) {
      if (cell !== CENTRE) return null;
      const corner = CORNERS.find((c) => board[c] && board[c].owner === side);
      return corner === undefined ? null : { cells: [CENTRE, corner] };
    },
  },
  {
    id: 'empat-penjuru',
    name: 'Empat Penjuru',
    motif: null,
    points: 9,
    thread: 2,
    neighbourBonus: 1,
    rule: 'Own three corners of the cloth. The four directions bow: +9, +2 thread.',
    detect(board, side) {
      const owned = CORNERS.filter((c) => board[c] && board[c].owner === side);
      return owned.length >= 3 ? { cells: owned } : null;
    },
  },
  {
    id: 'benang-emas',
    name: 'Benang Emas',
    motif: 'truntum',
    points: 5,
    thread: 3,
    neighbourBonus: 0,
    rule: 'Two Truntum stars on the cloth. Golden thread flows back: +5, +3 thread.',
    detect(board, side) {
      const stars = board
        .map((entry, i) => (entry && entry.owner === side && entry.card.motif === 'truntum' ? i : -1))
        .filter((i) => i >= 0);
      return stars.length >= 2 ? { cells: stars.slice(0, 2) } : null;
    },
  },
  {
    id: 'hujan-rintik',
    name: 'Hujan Rintik',
    motif: 'mega',
    points: 5,
    thread: 1,
    neighbourBonus: 2,
    rule: 'Mega Mendung beside two friendly cards. Drizzle feeds the whole row: neighbours +2.',
    detect(board, side, cell) {
      const placed = board[cell];
      if (!placed || placed.owner !== side || placed.card.motif !== 'mega') return null;
      const friends = neighboursOf(cell).filter((c) => board[c] && board[c].owner === side);
      return friends.length >= 2 ? { cells: [cell, ...friends] } : null;
    },
  },
];

function isMotif(board, cell, side, motif) {
  const entry = board[cell];
  return Boolean(entry && entry.owner === side && entry.card.motif === motif);
}

function lineOfMotif(board, side, motif) {
  for (const line of LINES) {
    if (line.cells.every((c) => isMotif(board, c, side, motif))) {
      return { cells: line.cells.slice(), line: line.label };
    }
  }
  return null;
}

function clusterOfMotif(board, side, motif, start, size) {
  if (!isMotif(board, start, side, motif)) return null;
  const seen = new Set([start]);
  const queue = [start];
  while (queue.length) {
    const cell = queue.pop();
    for (const next of neighboursOf(cell)) {
      if (!seen.has(next) && isMotif(board, next, side, motif)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return seen.size >= size ? { cells: [...seen].slice(0, size) } : null;
}

// Which combos would fire if `side` placed `card` on `cell`? Used by the
// hint engine, the rival brain, and the live combo preview on hover.
export function previewCombos(board, side, card, cell, alreadyFired) {
  if (board[cell]) return [];
  const trial = board.slice();
  trial[cell] = { card, owner: side, placedAt: 0 };
  const hits = [];
  for (const combo of COMBOS) {
    if (alreadyFired && alreadyFired.has(`${side}:${combo.id}`)) continue;
    const hit = combo.detect(trial, side, cell);
    if (hit) hits.push({ combo, cells: hit.cells, line: hit.line || '' });
  }
  return hits;
}

export function comboById(id) {
  return COMBOS.find((c) => c.id === id) || null;
}

export function comboCodexLines() {
  return COMBOS.map((combo) => {
    const motif = combo.motif ? MOTIFS[combo.motif].name : 'any motif';
    return `${combo.name} (${motif}) — ${combo.rule}`;
  });
}
